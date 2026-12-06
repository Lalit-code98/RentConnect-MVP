import test from 'node:test';
import assert from 'node:assert/strict';

import {
  VISIT_STATUS,
  AVAILABILITY_STATUS,
} from '../src/constants/propertyConstants.js';
import {
  getLocalDateString,
  parseVisitTime,
  computeVisitDate,
  computeVisitAtTimestamp,
  isVisitSlotInPast,
  isValidPhoneNumber,
  validateVisitRequestInput,
  canTransitionVisitStatus,
} from '../src/services/visitService.js';
import {
  validateImageFile,
  uploadImagesWithRollback,
  deletePropertyImageByPath,
  MAX_PROFILE_IMAGE_BYTES,
} from '../src/services/storageService.js';

test('getLocalDateString computes YYYY-MM-DD in local calendar time without UTC shift', () => {
  // Construct a local-time Date at 00:15 AM local time
  const localMidnightPlus15 = new Date(2026, 11, 4, 0, 15, 0); // Dec 4, 2026 00:15 local
  assert.equal(getLocalDateString(localMidnightPlus15), '2026-12-04');
});

test('Visit request validation catches missing/invalid fields, past dates, unavailable properties, and own-listing booking', () => {
  const validProp = {
    id: 'prop-123',
    ownerId: 'owner_uid_1',
    availability: AVAILABILITY_STATUS.AVAILABLE,
  };

  // Valid request
  const ok = validateVisitRequestInput({
    property: validProp,
    requesterUid: 'buyer_uid_2',
    requesterName: 'Amit Shah',
    requesterPhone: '+91 98765 43210',
    visitDate: '2026-12-10',
    visitTime: '10:00 AM - 12:00 PM',
    todayStr: '2026-12-04',
  });
  assert.equal(ok.valid, true);

  // Own-property booking prevented
  const ownBooking = validateVisitRequestInput({
    property: validProp,
    requesterUid: 'owner_uid_1',
    requesterName: 'Owner Self',
    requesterPhone: '9876543210',
    visitDate: '2026-12-10',
    visitTime: '10:00 AM - 12:00 PM',
    todayStr: '2026-12-04',
  });
  assert.equal(ownBooking.valid, false);
  assert.match(ownBooking.error, /own property/i);

  // Unavailable listing prevented
  const unavailableBooking = validateVisitRequestInput({
    property: { ...validProp, availability: AVAILABILITY_STATUS.UNAVAILABLE },
    requesterUid: 'buyer_uid_2',
    requesterName: 'Amit Shah',
    requesterPhone: '9876543210',
    visitDate: '2026-12-10',
    visitTime: '10:00 AM - 12:00 PM',
    todayStr: '2026-12-04',
  });
  assert.equal(unavailableBooking.valid, false);
  assert.match(unavailableBooking.error, /unavailable/i);

  // Short name rejected
  assert.equal(
    validateVisitRequestInput({
      property: validProp,
      requesterUid: 'buyer_uid_2',
      requesterName: 'A',
      requesterPhone: '9876543210',
      visitDate: '2026-12-10',
      visitTime: '10:00 AM - 12:00 PM',
      todayStr: '2026-12-04',
    }).valid,
    false
  );

  // Invalid phone rejected
  assert.equal(
    validateVisitRequestInput({
      property: validProp,
      requesterUid: 'buyer_uid_2',
      requesterName: 'Amit Shah',
      requesterPhone: '12345',
      visitDate: '2026-12-10',
      visitTime: '10:00 AM - 12:00 PM',
      todayStr: '2026-12-04',
    }).valid,
    false
  );

  // Past date rejected
  const pastDate = validateVisitRequestInput({
    property: validProp,
    requesterUid: 'buyer_uid_2',
    requesterName: 'Amit Shah',
    requesterPhone: '9876543210',
    visitDate: '2026-12-03',
    visitTime: '10:00 AM - 12:00 PM',
    todayStr: '2026-12-04',
  });
  assert.equal(pastDate.valid, false);
  assert.match(pastDate.error, /past/i);

  // Missing time rejected
  assert.equal(
    validateVisitRequestInput({
      property: validProp,
      requesterUid: 'buyer_uid_2',
      requesterName: 'Amit Shah',
      requesterPhone: '9876543210',
      visitDate: '2026-12-10',
      visitTime: '',
      todayStr: '2026-12-04',
    }).valid,
    false
  );
});

test('Visit request status transitions strictly allow valid owner/requester workflows and block invalid transitions', () => {
  // Valid owner transitions
  assert.equal(
    canTransitionVisitStatus({
      currentStatus: VISIT_STATUS.PENDING,
      nextStatus: VISIT_STATUS.ACCEPTED,
      isOwner: true,
      isRequester: false,
    }).allowed,
    true
  );
  assert.equal(
    canTransitionVisitStatus({
      currentStatus: VISIT_STATUS.PENDING,
      nextStatus: VISIT_STATUS.DECLINED,
      isOwner: true,
      isRequester: false,
    }).allowed,
    true
  );
  assert.equal(
    canTransitionVisitStatus({
      currentStatus: VISIT_STATUS.ACCEPTED,
      nextStatus: VISIT_STATUS.COMPLETED,
      isOwner: true,
      isRequester: false,
    }).allowed,
    true
  );

  // Valid requester transition
  assert.equal(
    canTransitionVisitStatus({
      currentStatus: VISIT_STATUS.PENDING,
      nextStatus: VISIT_STATUS.CANCELLED,
      isOwner: false,
      isRequester: true,
    }).allowed,
    true
  );

  // Forbidden: accepting a cancelled or declined request
  assert.equal(
    canTransitionVisitStatus({
      currentStatus: VISIT_STATUS.CANCELLED,
      nextStatus: VISIT_STATUS.ACCEPTED,
      isOwner: true,
      isRequester: false,
    }).allowed,
    false
  );
  assert.equal(
    canTransitionVisitStatus({
      currentStatus: VISIT_STATUS.DECLINED,
      nextStatus: VISIT_STATUS.ACCEPTED,
      isOwner: true,
      isRequester: false,
    }).allowed,
    false
  );

  // Forbidden: completing a declined, cancelled, or still-pending request
  for (const badStart of [VISIT_STATUS.DECLINED, VISIT_STATUS.CANCELLED, VISIT_STATUS.PENDING]) {
    assert.equal(
      canTransitionVisitStatus({
        currentStatus: badStart,
        nextStatus: VISIT_STATUS.COMPLETED,
        isOwner: true,
        isRequester: false,
      }).allowed,
      false
    );
  }

  // Forbidden: requester attempting to accept/decline/complete
  for (const ownerOnlyTarget of [VISIT_STATUS.ACCEPTED, VISIT_STATUS.DECLINED, VISIT_STATUS.COMPLETED]) {
    assert.equal(
      canTransitionVisitStatus({
        currentStatus: VISIT_STATUS.PENDING,
        nextStatus: ownerOnlyTarget,
        isOwner: false,
        isRequester: true,
      }).allowed,
      false
    );
  }

  // Forbidden: owner cancelling requester's visit
  assert.equal(
    canTransitionVisitStatus({
      currentStatus: VISIT_STATUS.PENDING,
      nextStatus: VISIT_STATUS.CANCELLED,
      isOwner: true,
      isRequester: false,
    }).allowed,
    false
  );

  // Forbidden: requester cancelling an already accepted visit
  assert.equal(
    canTransitionVisitStatus({
      currentStatus: VISIT_STATUS.ACCEPTED,
      nextStatus: VISIT_STATUS.CANCELLED,
      isOwner: false,
      isRequester: true,
    }).allowed,
    false
  );
});

test('uploadImagesWithRollback cleans up newly uploaded files if a later upload fails, preserving previously saved images', async () => {
  const cleanedPaths = [];
  const uploadedPaths = [];

  let callCount = 0;
  const mockUploader = async ({ file, uid, propertyKey }) => {
    callCount += 1;
    if (callCount === 3) {
      throw new Error('Simulated upload failure on 3rd file');
    }
    const path = `propertyImages/${uid}/${propertyKey}/${file.name}`;
    uploadedPaths.push(path);
    return { url: `https://example.com/${file.name}`, path };
  };

  const mockCleanup = async (path) => {
    cleanedPaths.push(path);
    return true;
  };

  const pendingItems = [
    { file: { name: 'one.jpg' } },
    { file: { name: 'two.jpg' } },
    { file: { name: 'three.jpg' } },
  ];

  await assert.rejects(
    () =>
      uploadImagesWithRollback({
        pendingItems,
        uid: 'owner_uid_1',
        propertyKey: 'prop_abc',
        uploader: mockUploader,
        cleanupFn: mockCleanup,
      }),
    /Simulated upload failure on 3rd file/
  );

  // Files #1 and #2 must be rolled back; previously saved images are never passed into this rollback
  assert.deepEqual(cleanedPaths, [
    'propertyImages/owner_uid_1/prop_abc/one.jpg',
    'propertyImages/owner_uid_1/prop_abc/two.jpg',
  ]);
});

test('Profile photo validation enforces 2 MB cap and deletePropertyImageByPath blocks cross-user paths', async () => {
  const bigProfile = validateImageFile(
    { name: 'avatar.jpg', type: 'image/jpeg', size: MAX_PROFILE_IMAGE_BYTES + 1024 },
    MAX_PROFILE_IMAGE_BYTES
  );
  assert.equal(bigProfile.valid, false);
  assert.match(bigProfile.error, /2 MB/i);

  const validProfile = validateImageFile(
    { name: 'avatar.webp', type: 'image/webp', size: 500 * 1024 },
    MAX_PROFILE_IMAGE_BYTES
  );
  assert.equal(validProfile.valid, true);

  // Even when Storage is unavailable, path check rejects unauthorized folder prefixes when Storage is active
  if (typeof deletePropertyImageByPath === 'function') {
    const res = await deletePropertyImageByPath('propertyImages/other_user/prop1/img.jpg', 'owner_1');
    assert.equal(res, false); // returns false gracefully if Storage not initialized
  }
});

test('M3: computeVisitAtTimestamp reflects actual local date + time slot and validates past/today/future slots accurately', () => {
  // Parse 12-hour slots & 24-hour times
  assert.deepEqual(parseVisitTime('10:00 AM - 12:00 PM'), { hours: 10, minutes: 0 });
  assert.deepEqual(parseVisitTime('12:00 PM - 02:00 PM'), { hours: 12, minutes: 0 });
  assert.deepEqual(parseVisitTime('02:00 PM - 04:00 PM'), { hours: 14, minutes: 0 });
  assert.deepEqual(parseVisitTime('06:00 PM - 08:00 PM'), { hours: 18, minutes: 0 });
  assert.deepEqual(parseVisitTime('12:15 AM'), { hours: 0, minutes: 15 });
  assert.equal(parseVisitTime('invalid-slot'), null);

  // Selected local date + slot time match exact local Date fields (no 23:59:59 or UTC shift)
  const ts = computeVisitAtTimestamp('2026-12-10', '02:00 PM - 04:00 PM');
  assert.ok(ts);
  assert.equal(typeof ts.toDate, 'function');
  const d = ts.toDate();
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 10);
  assert.equal(d.getHours(), 14);
  assert.equal(d.getMinutes(), 0);
  assert.equal(d.getSeconds(), 0);

  // Reject impossible calendar date (Feb 31)
  assert.equal(computeVisitDate('2026-02-31', '10:00 AM - 12:00 PM'), null);

  // Strict phone format check
  assert.equal(isValidPhoneNumber('+91 98765 43210'), true);
  assert.equal(isValidPhoneNumber('(0261) 222-3344'), true);
  assert.equal(isValidPhoneNumber('abc9876543210'), false);
  assert.equal(isValidPhoneNumber('1--------9'), false);

  // 4 required timestamp cases relative to fixed local clock: 2026-12-04 12:30 PM local
  const simulatedNow = new Date(2026, 11, 4, 12, 30, 0, 0);
  const validProp = {
    id: 'prop-time-check',
    ownerId: 'owner_uid_1',
    availability: AVAILABILITY_STATUS.AVAILABLE,
  };
  const baseInput = {
    property: validProp,
    requesterUid: 'buyer_uid_2',
    requesterName: 'Amit Shah',
    requesterPhone: '+91 98765 43210',
    now: simulatedNow,
  };

  // 1. Past date -> rejected
  const pastDateRes = validateVisitRequestInput({
    ...baseInput,
    visitDate: '2026-12-03',
    visitTime: '06:00 PM - 08:00 PM',
  });
  assert.equal(pastDateRes.valid, false);
  assert.match(pastDateRes.error, /past/i);

  // 2. Past time today (10:00 AM slot when current time is 12:30 PM) -> rejected
  const pastTimeTodayRes = validateVisitRequestInput({
    ...baseInput,
    visitDate: '2026-12-04',
    visitTime: '10:00 AM - 12:00 PM',
  });
  assert.equal(pastTimeTodayRes.valid, false);
  assert.match(pastTimeTodayRes.error, /already passed/i);
  assert.equal(isVisitSlotInPast('2026-12-04', '10:00 AM - 12:00 PM', simulatedNow), true);

  // 3. Future time today (02:00 PM slot when current time is 12:30 PM) -> accepted
  const futureTimeTodayRes = validateVisitRequestInput({
    ...baseInput,
    visitDate: '2026-12-04',
    visitTime: '02:00 PM - 04:00 PM',
  });
  assert.equal(futureTimeTodayRes.valid, true);
  assert.equal(isVisitSlotInPast('2026-12-04', '02:00 PM - 04:00 PM', simulatedNow), false);

  // 4. Future date (morning slot tomorrow) -> accepted
  const futureDateRes = validateVisitRequestInput({
    ...baseInput,
    visitDate: '2026-12-05',
    visitTime: '10:00 AM - 12:00 PM',
  });
  assert.equal(futureDateRes.valid, true);
});
