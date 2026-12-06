// Visit Requests Service for RentConnect
// ------------------------------------------------------------------
// Stores and manages property visit requests in Firestore `visitRequests`.
// Enforces field validation, own-property booking prevention, local date checks,
// and strict status transitions matching firestore.rules.
// localStorage is used strictly for optional offline form draft recovery.

import {
  collection,
  addDoc,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  query,
  where,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase.js';
import { VISIT_STATUS, AVAILABILITY_STATUS } from '../constants/propertyConstants.js';

const DRAFT_STORAGE_PREFIX = 'rentconnect_visit_draft_';

/**
 * Compute YYYY-MM-DD in local calendar time (avoids UTC midnight date shift).
 */
export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function saveVisitDraft(propertyId, draft) {
  try {
    if (!propertyId) return;
    localStorage.setItem(`${DRAFT_STORAGE_PREFIX}${propertyId}`, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadVisitDraft(propertyId) {
  try {
    if (!propertyId) return null;
    const raw = localStorage.getItem(`${DRAFT_STORAGE_PREFIX}${propertyId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearVisitDraft(propertyId) {
  try {
    if (!propertyId) return;
    localStorage.removeItem(`${DRAFT_STORAGE_PREFIX}${propertyId}`);
  } catch {
    // Ignore
  }
}

function sortByNewest(items) {
  return [...items].sort((a, b) => {
    const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (Date.parse(a.createdAt) || 0);
    const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (Date.parse(b.createdAt) || 0);
    return timeB - timeA;
  });
}

export const PHONE_FORMAT_REGEX = /^[+]?[0-9(][0-9 +\-()]{8,23}[0-9]$/;

export function isValidPhoneNumber(phone) {
  if (typeof phone !== 'string') return false;
  const trimmed = phone.trim();
  if (trimmed.length < 10 || trimmed.length > 25) return false;
  const digitsOnly = trimmed.replace(/[^0-9]/g, '');
  if (digitsOnly.length < 10) return false;
  return PHONE_FORMAT_REGEX.test(trimmed);
}

export const VISIT_TIME_SLOTS = [
  { value: '10:00 AM - 12:00 PM', label: 'Morning (10:00 AM – 12:00 PM)' },
  { value: '12:00 PM - 02:00 PM', label: 'Afternoon (12:00 PM – 02:00 PM)' },
  { value: '02:00 PM - 04:00 PM', label: 'Late Afternoon (02:00 PM – 04:00 PM)' },
  { value: '04:00 PM - 06:00 PM', label: 'Evening (04:00 PM – 06:00 PM)' },
  { value: '06:00 PM - 08:00 PM', label: 'Late Evening (06:00 PM – 08:00 PM)' },
];

/**
 * Parse the start time from a visitTime slot (e.g. "02:00 PM - 04:00 PM",
 * "10:00 AM", or 24h "14:30") into { hours, minutes } in 24-hour clock.
 */
export function parseVisitTime(visitTime) {
  if (typeof visitTime !== 'string') return null;
  const trimmed = visitTime.trim();
  if (!trimmed) return null;

  const startToken = trimmed.split(/\s*[-–]\s*/)[0].trim();

  const match12h = startToken.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12h) {
    const rawHour = Number(match12h[1]);
    const minutes = Number(match12h[2]);
    const meridiem = match12h[3].toUpperCase();
    if (rawHour < 1 || rawHour > 12 || minutes < 0 || minutes > 59) {
      return null;
    }
    let hours = rawHour % 12;
    if (meridiem === 'PM') hours += 12;
    return { hours, minutes };
  }

  const match24h = startToken.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (match24h) {
    return {
      hours: Number(match24h[1]),
      minutes: Number(match24h[2]),
    };
  }

  return null;
}

/**
 * Construct a local-timezone Date combining YYYY-MM-DD and selected visitTime.
 * Rejects invalid/overflowing calendar dates and unparseable time strings.
 */
export function computeVisitDate(visitDate, visitTime) {
  if (typeof visitDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) {
    return null;
  }
  const [year, month, day] = visitDate.split('-').map(Number);
  const parsedTime = parseVisitTime(visitTime);
  if (!parsedTime) {
    return null;
  }

  const localDate = new Date(
    year,
    month - 1,
    day,
    parsedTime.hours,
    parsedTime.minutes,
    0,
    0
  );
  if (
    Number.isNaN(localDate.getTime()) ||
    localDate.getFullYear() !== year ||
    localDate.getMonth() !== month - 1 ||
    localDate.getDate() !== day
  ) {
    return null;
  }
  return localDate;
}

/**
 * Convert selected YYYY-MM-DD and visitTime slot into a Firestore Timestamp
 * in the runtime's local timezone so rules enforce visitAt >= request.time accurately.
 */
export function computeVisitAtTimestamp(visitDate, visitTime) {
  const localDate = computeVisitDate(visitDate, visitTime);
  if (!localDate) {
    return null;
  }
  return Timestamp.fromDate(localDate);
}

/**
 * Return true when the selected visitDate + visitTime starts earlier than now.
 */
export function isVisitSlotInPast(visitDate, visitTime, now = new Date()) {
  const visitObj = computeVisitDate(visitDate, visitTime);
  if (!visitObj || !(now instanceof Date) || Number.isNaN(now.getTime())) {
    return false;
  }
  return visitObj.getTime() < now.getTime();
}

/**
 * Validate visit request input before writing to Firestore.
 */
export function validateVisitRequestInput({
  property,
  requesterUid,
  requesterName,
  requesterPhone,
  visitDate,
  visitTime,
  message = '',
  todayStr = null,
  now = null,
}) {
  if (!requesterUid) {
    return { valid: false, error: 'You must be signed in to submit a visit request.' };
  }
  if (!property?.id) {
    return { valid: false, error: 'Invalid property selection.' };
  }
  if (property.ownerId && property.ownerId === requesterUid) {
    return { valid: false, error: 'You cannot book a visit on your own property listing.' };
  }
  if (property.availability === AVAILABILITY_STATUS.UNAVAILABLE) {
    return { valid: false, error: 'This property is currently marked unavailable for visits.' };
  }

  const trimmedName = (requesterName || '').trim();
  if (trimmedName.length < 2) {
    return { valid: false, error: 'Full Name must be at least 2 characters long.' };
  }

  const trimmedPhone = (requesterPhone || '').trim();
  if (!isValidPhoneNumber(trimmedPhone)) {
    return { valid: false, error: 'Please enter a valid phone number (at least 10 digits).' };
  }

  let effectiveNow = now instanceof Date && !Number.isNaN(now.getTime()) ? now : null;
  if (!effectiveNow) {
    if (typeof todayStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(todayStr)) {
      const [ty, tm, td] = todayStr.split('-').map(Number);
      effectiveNow = new Date(ty, tm - 1, td, 0, 0, 0, 0);
    } else {
      effectiveNow = new Date();
    }
  }
  const effectiveTodayStr = todayStr || getLocalDateString(effectiveNow);

  if (!visitDate || !/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) {
    return { valid: false, error: 'Preferred Visit Date is required.' };
  }
  if (visitDate < effectiveTodayStr) {
    return { valid: false, error: 'Visit date cannot be in the past.' };
  }

  if (!visitTime || !(visitTime || '').trim()) {
    return { valid: false, error: 'Preferred Visit Time is required.' };
  }

  const visitDateObj = computeVisitDate(visitDate, visitTime);
  if (!visitDateObj) {
    return { valid: false, error: 'Please select a valid visit date and time slot.' };
  }
  if (visitDateObj.getTime() < effectiveNow.getTime()) {
    return {
      valid: false,
      error: 'Selected visit time has already passed. Please choose a future time slot or date.',
    };
  }

  if (typeof message === 'string' && message.length > 1000) {
    return { valid: false, error: 'Additional message must be 1000 characters or less.' };
  }

  return { valid: true };
}

/**
 * Enforce strict visit request status state machine:
 * - pending -> accepted (owner only)
 * - pending -> declined (owner only)
 * - pending -> cancelled (requester only)
 * - accepted -> completed (owner only)
 */
export function canTransitionVisitStatus({
  currentStatus,
  nextStatus,
  isOwner,
  isRequester,
}) {
  if (
    nextStatus === VISIT_STATUS.ACCEPTED ||
    nextStatus === VISIT_STATUS.DECLINED
  ) {
    if (!isOwner) {
      return { allowed: false, reason: 'Only the property owner can accept or decline a visit request.' };
    }
    if (currentStatus !== VISIT_STATUS.PENDING) {
      return {
        allowed: false,
        reason: `Cannot mark a "${currentStatus}" visit request as "${nextStatus}". Only pending requests can be accepted or declined.`,
      };
    }
    return { allowed: true };
  }

  if (nextStatus === VISIT_STATUS.COMPLETED) {
    if (!isOwner) {
      return { allowed: false, reason: 'Only the property owner can mark a visit as completed.' };
    }
    if (currentStatus !== VISIT_STATUS.ACCEPTED) {
      return {
        allowed: false,
        reason: `Cannot mark a "${currentStatus}" visit request as completed. Only accepted visits can be completed.`,
      };
    }
    return { allowed: true };
  }

  if (nextStatus === VISIT_STATUS.CANCELLED) {
    if (!isRequester) {
      return { allowed: false, reason: 'Only the requester can cancel their own visit request.' };
    }
    if (currentStatus !== VISIT_STATUS.PENDING) {
      return {
        allowed: false,
        reason: 'Only pending visit requests can be cancelled.',
      };
    }
    return { allowed: true };
  }

  return { allowed: false, reason: 'Invalid visit request status transition.' };
}

/**
 * Submit a new visit request to Cloud Firestore.
 * Confirmation must ONLY be shown after Firestore resolves this promise.
 */
export async function createVisitRequest({
  property,
  requesterUid,
  requesterName,
  requesterPhone,
  visitDate,
  visitTime,
  message = '',
}) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Cloud Firestore is not configured. Visit requests cannot be saved.');
  }

  const check = validateVisitRequestInput({
    property,
    requesterUid,
    requesterName,
    requesterPhone,
    visitDate,
    visitTime,
    message,
  });
  if (!check.valid) {
    throw new Error(check.error);
  }

  const visitAt = computeVisitAtTimestamp(visitDate, visitTime);
  if (!visitAt) {
    throw new Error('Selected visit date or time slot is invalid.');
  }

  const payload = {
    propertyId: property.id,
    propertyTitle: property.title,
    propertyLocation: property.location,
    propertyCategory: property.category,
    transactionType: property.transactionType || 'rent',
    propertyPrice: Number(property.price ?? property.rent ?? 0),
    ownerId: property.ownerId || null,
    ownerName: property.publicOwnerName || property.ownerName || 'Property Owner',
    isLegacyProperty: Boolean(property.isLegacy || !property.ownerId),
    requesterUid,
    requesterName: requesterName.trim(),
    requesterPhone: requesterPhone.trim(),
    visitDate,
    visitTime: visitTime.trim(),
    visitAt,
    message: (message || '').trim(),
    status: VISIT_STATUS.PENDING,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, 'visitRequests'), payload);
  clearVisitDraft(property.id);

  return {
    id: docRef.id,
    ...payload,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Fetch visit requests submitted by a renter/buyer.
 */
export async function getRequesterVisitRequests(requesterUid) {
  if (!isFirebaseConfigured || !db || !requesterUid) return [];
  const q = query(
    collection(db, 'visitRequests'),
    where('requesterUid', '==', requesterUid)
  );
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return sortByNewest(rows);
}

/**
 * Fetch incoming visit requests for listings owned by ownerUid.
 */
export async function getOwnerVisitRequests(ownerUid) {
  if (!isFirebaseConfigured || !db || !ownerUid) return [];
  const q = query(
    collection(db, 'visitRequests'),
    where('ownerId', '==', ownerUid)
  );
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return sortByNewest(rows);
}

/**
 * Update visit request status cleanly with strict state machine authorization checks.
 */
export async function updateVisitRequestStatus({ requestId, nextStatus, actorUid }) {
  if (!isFirebaseConfigured || !db || !requestId || !actorUid) {
    throw new Error('Authentication and Firestore configuration are required.');
  }

  const reqRef = doc(db, 'visitRequests', requestId);
  const snap = await getDoc(reqRef);
  if (!snap.exists()) {
    throw new Error('Visit request not found.');
  }

  const existing = snap.data();
  const isOwner = Boolean(existing.ownerId && existing.ownerId === actorUid);
  const isRequester = existing.requesterUid === actorUid;

  const transition = canTransitionVisitStatus({
    currentStatus: existing.status,
    nextStatus,
    isOwner,
    isRequester,
  });
  if (!transition.allowed) {
    throw new Error(transition.reason);
  }

  await updateDoc(reqRef, {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  });

  return nextStatus;
}
