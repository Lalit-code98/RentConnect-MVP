import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getBytes, deleteObject } from 'firebase/storage';

const root = process.cwd();
const PROJECT_ID = 'demo-rentconnect-rules-test';

function parseHostPort(envValue, defaultHost, defaultPort) {
  if (!envValue) return { host: defaultHost, port: defaultPort };
  const [host, portStr] = envValue.split(':');
  return {
    host: host || defaultHost,
    port: Number(portStr) || defaultPort,
  };
}

function isTcpPortOpen(host, port, timeoutMs = 250) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

const firestoreEndpoint = parseHostPort(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1', 8080);
const storageEndpoint = parseHostPort(process.env.FIREBASE_STORAGE_EMULATOR_HOST, '127.0.0.1', 9199);

const [firestoreEmulatorUp, storageEmulatorUp] = await Promise.all([
  isTcpPortOpen(firestoreEndpoint.host, firestoreEndpoint.port),
  isTcpPortOpen(storageEndpoint.host, storageEndpoint.port),
]);

function makeValidPropertyData(ownerId, overrides = {}) {
  return {
    schemaVersion: 2,
    ownerId,
    title: 'Modern 2 BHK Flat in Vesu',
    category: 'Flat / Apartment',
    transactionType: 'rent',
    price: 22000,
    rentPeriod: 'month',
    securityDeposit: 44000,
    location: {
      city: 'Surat',
      locality: 'Vesu',
      fullAddress: 'VIP Road, Vesu, Surat',
      pincode: '395007',
      displayText: 'Vesu, Surat',
      searchText: 'surat vesu vip road, vesu, surat 395007',
    },
    description: 'Spacious 2 BHK apartment with covered parking and 24x7 security.',
    sizeSqFt: 1180,
    bedrooms: 2,
    bathrooms: 2,
    furnishing: 'Semi-Furnished',
    parking: 'Covered Car Parking',
    floor: '4th Floor',
    roomType: '',
    suitableFor: 'Family',
    availableFor: 'Immediate',
    amenities: ['Lift', 'Security', 'Parking'],
    images: ['https://example.com/flat-living.jpg'],
    imagePaths: [`propertyImages/${ownerId}/prop_1/flat-living.jpg`],
    availability: 'available',
    status: 'published',
    publicOwnerName: 'Ramesh Patel',
    showDirectPhone: true,
    publicOwnerPhone: '+91 98765 43210',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function makeFutureTimestamp(daysAhead = 2, hours = 10, minutes = 0) {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return {
    visitDate: `${yyyy}-${mm}-${dd}`,
    visitAt: Timestamp.fromDate(new Date(yyyy, date.getMonth(), date.getDate(), hours, minutes, 0, 0)),
  };
}

function makeValidVisitData({ propertyId, propertyTitle, ownerId, requesterUid, isLegacyProperty = false }, overrides = {}) {
  const { visitDate, visitAt } = makeFutureTimestamp(2, 10, 0);
  return {
    propertyId,
    propertyTitle,
    propertyLocation: 'Vesu, Surat',
    propertyCategory: 'Flat / Apartment',
    transactionType: 'rent',
    propertyPrice: 22000,
    ownerId,
    ownerName: 'Ramesh Patel',
    isLegacyProperty,
    requesterUid,
    requesterName: 'Amit Shah',
    requesterPhone: '+91 98765 43210',
    visitDate,
    visitTime: '10:00 AM - 12:00 PM',
    visitAt,
    message: 'Interested in visiting this week.',
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

test.describe(
  'Firestore Security Rules (Firebase Emulator)',
  {
    skip: !firestoreEmulatorUp
      ? `Firestore Emulator not reachable at ${firestoreEndpoint.host}:${firestoreEndpoint.port} (install Java & run firebase emulators:exec to execute)`
      : false,
  },
  () => {
    let testEnv;

    test.before(async () => {
      testEnv = await initializeTestEnvironment({
        projectId: PROJECT_ID,
        firestore: {
          host: firestoreEndpoint.host,
          port: firestoreEndpoint.port,
          rules: fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8'),
        },
      });
    });

    test.after(async () => {
      if (testEnv) await testEnv.cleanup();
    });

    test.beforeEach(async () => {
      await testEnv.clearFirestore();
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const adminDb = ctx.firestore();
        await setDoc(doc(adminDb, 'properties', 'prop_owner1'), makeValidPropertyData('owner_1', {
          createdAt: Timestamp.fromDate(new Date('2026-12-01T10:00:00Z')),
          updatedAt: Timestamp.fromDate(new Date('2026-12-01T10:00:00Z')),
        }));
        await setDoc(doc(adminDb, 'properties', 'prop_unavailable'), makeValidPropertyData('owner_1', {
          availability: 'unavailable',
          createdAt: Timestamp.fromDate(new Date('2026-12-01T10:00:00Z')),
          updatedAt: Timestamp.fromDate(new Date('2026-12-01T10:00:00Z')),
        }));
        await setDoc(doc(adminDb, 'properties', 'pg-adajan-01'), {
          title: 'Furnished PG Room in Adajan',
          category: 'Residential Room / PG',
          rent: 10000,
          location: 'Adajan, Surat',
          availability: 'available',
          ownerPhone: '+91 98250 11223',
        });
        await setDoc(doc(adminDb, 'users', 'alice_1'), {
          uid: 'alice_1',
          fullName: 'Alice Patel',
          email: 'alice@example.com',
          phoneNumber: '+91 98765 00001',
          role: 'renter',
          profileImage: '',
          profileImagePath: '',
          createdAt: Timestamp.fromDate(new Date('2026-12-01T10:00:00Z')),
          updatedAt: Timestamp.fromDate(new Date('2026-12-01T10:00:00Z')),
        });
      });
    });

    test('Properties: public reads allowed; owner-only v2 writes enforced; legacy & spoofed writes denied', async () => {
      const anonDb = testEnv.unauthenticatedContext().firestore();
      const ownerDb = testEnv.authenticatedContext('owner_2', { email: 'owner2@example.com' }).firestore();
      const attackerDb = testEnv.authenticatedContext('attacker_1', { email: 'atk@example.com' }).firestore();

      await assertSucceeds(getDoc(doc(anonDb, 'properties', 'prop_owner1')));
      await assertSucceeds(getDoc(doc(anonDb, 'properties', 'pg-adajan-01')));

      // Owner can create valid v2 listing
      await assertSucceeds(
        setDoc(doc(ownerDb, 'properties', 'prop_new'), makeValidPropertyData('owner_2'))
      );

      // Cannot spoof ownerId, list PG for sale, omit city/locality, use http:// image, or add extra fields
      await assertFails(
        setDoc(doc(attackerDb, 'properties', 'spoof'), makeValidPropertyData('owner_2'))
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'properties', 'pg_sale'),
          makeValidPropertyData('owner_2', {
            category: 'PG / Hostel',
            transactionType: 'sale',
            rentPeriod: null,
          })
        )
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'properties', 'bad_loc'),
          makeValidPropertyData('owner_2', {
            location: { city: '', locality: 'Vesu' },
          })
        )
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'properties', 'bad_img'),
          makeValidPropertyData('owner_2', {
            images: ['http://insecure.example.com/photo.jpg'],
          })
        )
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'properties', 'extra_field'),
          makeValidPropertyData('owner_2', { featuredBoost: true })
        )
      );

      // Attacker cannot update/delete owner_1 listing OR legacy pg-adajan-01
      await assertFails(
        updateDoc(doc(attackerDb, 'properties', 'prop_owner1'), { price: 1 })
      );
      await assertFails(
        deleteDoc(doc(attackerDb, 'properties', 'prop_owner1'))
      );
      await assertFails(
        updateDoc(doc(attackerDb, 'properties', 'pg-adajan-01'), { ownerId: 'attacker_1' })
      );
      await assertFails(
        deleteDoc(doc(attackerDb, 'properties', 'pg-adajan-01'))
      );
    });

    test('Users & Favorites: private self-only read/write, token email match, role & field allowlists', async () => {
      const anonDb = testEnv.unauthenticatedContext().firestore();
      const aliceDb = testEnv.authenticatedContext('alice_1', { email: 'alice@example.com' }).firestore();
      const bobDb = testEnv.authenticatedContext('bob_2', { email: 'bob@example.com' }).firestore();

      await assertFails(getDoc(doc(anonDb, 'users', 'alice_1')));
      await assertFails(getDoc(doc(bobDb, 'users', 'alice_1')));
      await assertSucceeds(getDoc(doc(aliceDb, 'users', 'alice_1')));

      // Bob can create his own profile with valid fields matching auth token
      await assertSucceeds(
        setDoc(doc(bobDb, 'users', 'bob_2'), {
          uid: 'bob_2',
          fullName: 'Bob Mehta',
          email: 'bob@example.com',
          phoneNumber: '',
          role: 'buyer',
          profileImage: '',
          profileImagePath: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Rejects invalid role, forged email, http avatar, extra fields, and delete
      await assertFails(
        updateDoc(doc(aliceDb, 'users', 'alice_1'), { role: 'admin', updatedAt: serverTimestamp() })
      );
      await assertFails(
        updateDoc(doc(aliceDb, 'users', 'alice_1'), { email: 'fake@example.com', updatedAt: serverTimestamp() })
      );
      await assertFails(
        updateDoc(doc(aliceDb, 'users', 'alice_1'), {
          profileImage: 'http://insecure.example.com/avatar.jpg',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(aliceDb, 'users', 'alice_1'), { isAdmin: true, updatedAt: serverTimestamp() })
      );
      await assertFails(deleteDoc(doc(aliceDb, 'users', 'alice_1')));

      // Favorites isolation
      await assertSucceeds(
        setDoc(doc(aliceDb, 'users', 'alice_1', 'favorites', 'prop_owner1'), {
          propertyId: 'prop_owner1',
          savedAt: serverTimestamp(),
        })
      );
      await assertFails(getDocs(collection(bobDb, 'users', 'alice_1', 'favorites')));
      await assertFails(
        setDoc(doc(bobDb, 'users', 'alice_1', 'favorites', 'prop_owner1'), {
          propertyId: 'prop_owner1',
          savedAt: serverTimestamp(),
        })
      );
    });

    test('Visit Requests (M1 & M3): existence check, target match, future visitAt, isolation, and status state machine', async () => {
      const anonDb = testEnv.unauthenticatedContext().firestore();
      const ownerDb = testEnv.authenticatedContext('owner_1', { email: 'owner1@example.com' }).firestore();
      const requesterDb = testEnv.authenticatedContext('req_1', { email: 'req1@example.com' }).firestore();
      const strangerDb = testEnv.authenticatedContext('stranger_9', { email: 'str@example.com' }).firestore();

      // Valid v2 booking
      const v2VisitRef = doc(requesterDb, 'visitRequests', 'visit_v2');
      await assertSucceeds(
        setDoc(
          v2VisitRef,
          makeValidVisitData({
            propertyId: 'prop_owner1',
            propertyTitle: 'Modern 2 BHK Flat in Vesu',
            ownerId: 'owner_1',
            requesterUid: 'req_1',
            isLegacyProperty: false,
          })
        )
      );

      // Valid legacy booking
      await assertSucceeds(
        setDoc(
          doc(requesterDb, 'visitRequests', 'visit_legacy'),
          makeValidVisitData({
            propertyId: 'pg-adajan-01',
            propertyTitle: 'Furnished PG Room in Adajan',
            ownerId: null,
            requesterUid: 'req_1',
            isLegacyProperty: true,
          })
        )
      );

      // M1: Non-existent target property rejected cleanly
      await assertFails(
        setDoc(
          doc(requesterDb, 'visitRequests', 'visit_missing'),
          makeValidVisitData({
            propertyId: 'does_not_exist',
            propertyTitle: 'Ghost Property',
            ownerId: 'owner_1',
            requesterUid: 'req_1',
          })
        )
      );

      // Self-booking, unavailable property, mismatched propertyTitle, past visitAt, bad phone rejected
      await assertFails(
        setDoc(
          doc(ownerDb, 'visitRequests', 'visit_self'),
          makeValidVisitData({
            propertyId: 'prop_owner1',
            propertyTitle: 'Modern 2 BHK Flat in Vesu',
            ownerId: 'owner_1',
            requesterUid: 'owner_1',
          })
        )
      );
      await assertFails(
        setDoc(
          doc(requesterDb, 'visitRequests', 'visit_unavail'),
          makeValidVisitData({
            propertyId: 'prop_unavailable',
            propertyTitle: 'Modern 2 BHK Flat in Vesu',
            ownerId: 'owner_1',
            requesterUid: 'req_1',
          })
        )
      );
      await assertFails(
        setDoc(
          doc(requesterDb, 'visitRequests', 'visit_bad_title'),
          makeValidVisitData({
            propertyId: 'prop_owner1',
            propertyTitle: 'Spoofed Title',
            ownerId: 'owner_1',
            requesterUid: 'req_1',
          })
        )
      );
      // Past date rejected AND past time today rejected (actual date+time timestamp < request.time)
      await assertFails(
        setDoc(
          doc(requesterDb, 'visitRequests', 'visit_past'),
          makeValidVisitData(
            {
              propertyId: 'prop_owner1',
              propertyTitle: 'Modern 2 BHK Flat in Vesu',
              ownerId: 'owner_1',
              requesterUid: 'req_1',
            },
            {
              visitDate: '2020-01-01',
              visitAt: Timestamp.fromDate(new Date('2020-01-01T10:00:00Z')),
            }
          )
        )
      );
      const todayNow = new Date();
      const todayIso = `${todayNow.getFullYear()}-${String(todayNow.getMonth() + 1).padStart(2, '0')}-${String(todayNow.getDate()).padStart(2, '0')}`;
      const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000);
      await assertFails(
        setDoc(
          doc(requesterDb, 'visitRequests', 'visit_past_time_today'),
          makeValidVisitData(
            {
              propertyId: 'prop_owner1',
              propertyTitle: 'Modern 2 BHK Flat in Vesu',
              ownerId: 'owner_1',
              requesterUid: 'req_1',
            },
            {
              visitDate: todayIso,
              visitTime: '10:00 AM - 12:00 PM',
              visitAt: Timestamp.fromDate(fiveMinsAgo),
            }
          )
        )
      );
      // Future time today accepted
      const inTwoHours = new Date(Date.now() + 2 * 60 * 60 * 1000);
      await assertSucceeds(
        setDoc(
          doc(requesterDb, 'visitRequests', 'visit_future_time_today'),
          makeValidVisitData(
            {
              propertyId: 'prop_owner1',
              propertyTitle: 'Modern 2 BHK Flat in Vesu',
              ownerId: 'owner_1',
              requesterUid: 'req_1',
            },
            {
              visitDate: todayIso,
              visitTime: '06:00 PM - 08:00 PM',
              visitAt: Timestamp.fromDate(inTwoHours),
            }
          )
        )
      );
      await assertFails(
        setDoc(
          doc(requesterDb, 'visitRequests', 'visit_bad_phone'),
          makeValidVisitData(
            {
              propertyId: 'prop_owner1',
              propertyTitle: 'Modern 2 BHK Flat in Vesu',
              ownerId: 'owner_1',
              requesterUid: 'req_1',
            },
            { requesterPhone: 'not-a-phone!' }
          )
        )
      );

      // Privacy: anonymous and strangers cannot read visitRequests; requester & owner can
      await assertFails(getDoc(doc(anonDb, 'visitRequests', 'visit_v2')));
      await assertFails(getDoc(doc(strangerDb, 'visitRequests', 'visit_v2')));
      await assertSucceeds(getDoc(doc(requesterDb, 'visitRequests', 'visit_v2')));
      await assertSucceeds(getDoc(doc(ownerDb, 'visitRequests', 'visit_v2')));

      // Transitions: requester cannot accept; owner cannot cancel; mutating message rejected
      await assertFails(
        updateDoc(doc(requesterDb, 'visitRequests', 'visit_v2'), {
          status: 'accepted',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'visitRequests', 'visit_v2'), {
          status: 'accepted',
          message: 'Tampered note',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'visitRequests', 'visit_v2'), {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
        })
      );

      // Valid transitions: pending -> accepted -> completed (owner)
      await assertSucceeds(
        updateDoc(doc(ownerDb, 'visitRequests', 'visit_v2'), {
          status: 'accepted',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(requesterDb, 'visitRequests', 'visit_v2'), {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        updateDoc(doc(ownerDb, 'visitRequests', 'visit_v2'), {
          status: 'completed',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(deleteDoc(doc(ownerDb, 'visitRequests', 'visit_v2')));
    });
  }
);

test.describe(
  'Firebase Storage Security Rules (Firebase Emulator)',
  {
    skip: !storageEmulatorUp
      ? `Storage Emulator not reachable at ${storageEndpoint.host}:${storageEndpoint.port} (install Java & run firebase emulators:exec to execute)`
      : false,
  },
  () => {
    let testEnv;

    test.before(async () => {
      testEnv = await initializeTestEnvironment({
        projectId: PROJECT_ID,
        storage: {
          host: storageEndpoint.host,
          port: storageEndpoint.port,
          rules: fs.readFileSync(path.join(root, 'storage.rules'), 'utf8'),
        },
      });
    });

    test.after(async () => {
      if (testEnv) await testEnv.cleanup();
    });

    test.beforeEach(async () => {
      await testEnv.clearStorage();
    });

    test('H2: enforces extension allowlist (case-insensitive jpg/jpeg/png/webp), size caps, owner paths, and profile privacy', async () => {
      const anonStorage = testEnv.unauthenticatedContext().storage();
      const owner1Storage = testEnv.authenticatedContext('owner_1').storage();
      const owner2Storage = testEnv.authenticatedContext('owner_2').storage();
      const smallPng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

      // Valid property image extensions (mixed case) allowed for owner
      await assertSucceeds(
        uploadBytes(ref(owner1Storage, 'propertyImages/owner_1/prop_1/photo.JPG'), smallPng, {
          contentType: 'image/jpeg',
        })
      );
      await assertSucceeds(
        uploadBytes(ref(owner1Storage, 'propertyImages/owner_1/prop_1/flat.webp'), smallPng, {
          contentType: 'image/webp',
        })
      );

      // Public read allowed on propertyImages; cross-owner write/delete denied
      await assertSucceeds(
        getBytes(ref(anonStorage, 'propertyImages/owner_1/prop_1/photo.JPG'))
      );
      await assertFails(
        uploadBytes(ref(owner2Storage, 'propertyImages/owner_1/prop_1/hijack.jpg'), smallPng, {
          contentType: 'image/jpeg',
        })
      );
      await assertFails(
        deleteObject(ref(owner2Storage, 'propertyImages/owner_1/prop_1/photo.JPG'))
      );

      // Disallowed filename extensions rejected even with spoofed image/png contentType
      for (const badName of ['payload.svg', 'script.html', 'shell.jpg.exe', 'doc.pdf']) {
        await assertFails(
          uploadBytes(ref(owner1Storage, `propertyImages/owner_1/prop_1/${badName}`), smallPng, {
            contentType: 'image/png',
          })
        );
      }

      // Disallowed MIME type rejected even with .jpg extension
      await assertFails(
        uploadBytes(ref(owner1Storage, 'propertyImages/owner_1/prop_1/fake.jpg'), smallPng, {
          contentType: 'image/svg+xml',
        })
      );

      // Profile image: 2 MB max, private owner-only read/write, disallowed extension rejected
      await assertSucceeds(
        uploadBytes(ref(owner1Storage, 'profileImages/owner_1/avatar.jpeg'), smallPng, {
          contentType: 'image/jpeg',
        })
      );
      await assertSucceeds(getBytes(ref(owner1Storage, 'profileImages/owner_1/avatar.jpeg')));
      await assertFails(getBytes(ref(anonStorage, 'profileImages/owner_1/avatar.jpeg')));
      await assertFails(getBytes(ref(owner2Storage, 'profileImages/owner_1/avatar.jpeg')));
      await assertFails(
        uploadBytes(ref(owner1Storage, 'profileImages/owner_1/bad.svg'), smallPng, {
          contentType: 'image/png',
        })
      );
      await assertFails(
        uploadBytes(
          ref(owner1Storage, 'profileImages/owner_1/toobig.jpg'),
          new Uint8Array(2 * 1024 * 1024 + 16),
          { contentType: 'image/jpeg' }
        )
      );
    });
  }
);
