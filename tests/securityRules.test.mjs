import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const firestoreRules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
const storageRules = fs.readFileSync(path.join(root, 'storage.rules'), 'utf8');
const indexesJson = JSON.parse(fs.readFileSync(path.join(root, 'firestore.indexes.json'), 'utf8'));

test('Firestore rules protect properties ownership, immutable ownerId/createdAt, legacy records, and PG/Hostel rent-only', () => {
  assert.match(firestoreRules, /match \/properties\/\{propertyId\}/);
  assert.match(firestoreRules, /allow read: if true;/);
  assert.match(firestoreRules, /data\.ownerId == request\.auth\.uid/);
  assert.match(firestoreRules, /resource\.data\.ownerId is string\s+&& resource\.data\.ownerId == request\.auth\.uid/);
  assert.match(firestoreRules, /request\.resource\.data\.ownerId == resource\.data\.ownerId/);
  assert.match(firestoreRules, /request\.resource\.data\.createdAt == resource\.data\.createdAt/);
  assert.match(firestoreRules, /!\(cat == 'PG \/ Hostel' && tx == 'sale'\)/);
});

test('Firestore rules enforce private user profiles (immutable uid/email) and isolated favorites', () => {
  assert.match(firestoreRules, /match \/users\/\{uid\}/);
  assert.match(firestoreRules, /allow read: if isSelf\(uid\);/);
  assert.match(firestoreRules, /data\.uid == uid/);
  assert.match(firestoreRules, /isValidUserProfileWrite\(uid, request\.resource\.data\)/);
  assert.match(firestoreRules, /request\.resource\.data\.email == resource\.data\.email/);
  assert.match(firestoreRules, /match \/favorites\/\{propertyId\}[\s\S]*allow read, delete: if isSelf\(uid\);/);
  assert.match(firestoreRules, /request\.resource\.data\.propertyId == propertyId/);
});

test('Firestore rules enforce visitRequests field validation, property owner verification, self-booking ban, and state transitions', () => {
  assert.match(firestoreRules, /match \/visitRequests\/\{requestId\}/);
  assert.doesNotMatch(firestoreRules, /match \/visitRequests\/\{requestId\}[\s\S]*allow read: if true;/);

  // Strict create field validation
  assert.match(firestoreRules, /data\.requesterName is string[\s\S]*data\.requesterName\.trim\(\)\.size\(\) >= 2/);
  assert.match(firestoreRules, /function isValidPhoneString\(phone\)[\s\S]*isValidPhoneString\(data\.requesterPhone\)/);
  assert.match(firestoreRules, /data\.visitDate is string[\s\S]*data\.visitDate\.matches/);
  assert.match(firestoreRules, /data\.visitTime\.trim\(\)\.matches/);
  assert.match(firestoreRules, /data\.visitAt is timestamp[\s\S]*data\.visitAt >= request\.time/);
  assert.match(firestoreRules, /data\.status == 'pending'/);

  // M1: exists(propRef) checked before get(propRef).data; propertyTitle + legacy/owner consistency verified
  assert.match(firestoreRules, /return exists\(propRef\)\s*&& targetPropertyDataAllowsVisit\(data, get\(propRef\)\.data\)/);
  assert.match(firestoreRules, /data\.propertyTitle == prop\.title/);
  assert.match(firestoreRules, /prop\.ownerId != request\.auth\.uid/);
  assert.match(firestoreRules, /data\.ownerId == prop\.ownerId[\s\S]*data\.isLegacyProperty == false/);
  assert.match(firestoreRules, /data\.ownerId == null[\s\S]*data\.isLegacyProperty == true/);

  // Immutable requester/property fields via diff().affectedKeys()
  assert.match(firestoreRules, /incoming\.diff\(existing\)\.affectedKeys\(\)\.hasOnly\(\['status', 'updatedAt'\]\)/);

  // Exact status transitions only
  assert.match(firestoreRules, /isOwner && existing\.status == 'pending' && incoming\.status in \['accepted', 'declined'\]/);
  assert.match(firestoreRules, /isOwner && existing\.status == 'accepted' && incoming\.status == 'completed'/);
  assert.match(firestoreRules, /isRequester && existing\.status == 'pending' && incoming\.status == 'cancelled'/);
});

test('Firestore rules enforce M2 property schema allowlists, location/HTTPS image checks, and server timestamps', () => {
  assert.match(firestoreRules, /function isValidPropertyLocation\(loc\)[\s\S]*loc\.city\.trim\(\)\.size\(\) >= 2[\s\S]*loc\.locality\.trim\(\)\.size\(\) >= 2/);
  assert.match(firestoreRules, /function isValidImagesList\(images\)[\s\S]*images\.size\(\) <= 8/);
  assert.match(firestoreRules, /function isValidHttpsUrl\(url\)[\s\S]*url\.matches\('\^https:\/\/\.\+'\)/);
  assert.match(firestoreRules, /request\.resource\.data\.createdAt == request\.time[\s\S]*request\.resource\.data\.updatedAt == request\.time/);
  assert.match(firestoreRules, /data\.keys\(\)\.hasOnly\(/);
});

test('Firestore rules enforce M4 user profile allowlists, role validation, email token match, and server timestamps', () => {
  assert.match(firestoreRules, /function isValidUserProfileWrite\(uid, data\)/);
  assert.match(firestoreRules, /data\.role in \['owner', 'renter', 'buyer'\]/);
  assert.match(firestoreRules, /data\.email\.lower\(\) == request\.auth\.token\.email\.lower\(\)/);
  assert.match(firestoreRules, /isValidProfileImagePath\(data\.profileImagePath, uid\)/);
});

test('Firestore rules deny all unmatched collections by default', () => {
  assert.match(firestoreRules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('Storage rules enforce H2 filename extensions (.jpg/.jpeg/.png/.webp), owner paths, and size caps', () => {
  assert.match(storageRules, /function isAllowedImageFilename\(fileName\)/);
  assert.match(storageRules, /isAllowedImageFilename\(fileName\)/);
  assert.match(storageRules, /match \/propertyImages\/\{uid\}\/\{propertyId\}\/\{fileName\}/);
  assert.match(storageRules, /match \/profileImages\/\{uid\}\/\{fileName\}/);
  assert.match(storageRules, /request\.resource\.size <= 5 \* 1024 \* 1024/);
  assert.match(storageRules, /request\.resource\.size <= 2 \* 1024 \* 1024/);
  assert.match(storageRules, /request\.resource\.contentType\.matches\('image\/\(jpeg\|png\|webp\)'\)/);
  assert.match(storageRules, /match \/\{allPaths=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('Composite indexes cover owner properties and visit request queries', () => {
  const specs = indexesJson.indexes.map((i) => ({
    col: i.collectionGroup,
    fields: i.fields.map((f) => `${f.fieldPath}:${f.order}`).join(','),
  }));

  assert.ok(specs.some((s) => s.col === 'properties' && s.fields === 'ownerId:ASCENDING,createdAt:DESCENDING'));
  assert.ok(specs.some((s) => s.col === 'visitRequests' && s.fields === 'requesterUid:ASCENDING,createdAt:DESCENDING'));
  assert.ok(specs.some((s) => s.col === 'visitRequests' && s.fields === 'ownerId:ASCENDING,createdAt:DESCENDING'));
});
