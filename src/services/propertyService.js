// Property Service for RentConnect
// -------------------------------------------------------------
// Centralized data access layer for property listings.
// Reads from Cloud Firestore when configured and falls back to mockProperties.
// Normalizes all legacy (v1) and new (v2) documents cleanly without modifying legacy records.

import {
  collection,
  getDocs,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, firebaseConfig } from './firebase.js';
import { mockProperties } from '../data/mockProperties.js';
import {
  CATEGORIES,
  TRANSACTION_TYPES,
  AVAILABILITY_STATUS,
  isCategoryAllowedForTransaction,
} from '../constants/propertyConstants.js';
import { normalizeProperty } from '../utils/propertyNormalizer.js';

export { CATEGORIES, mockProperties };

export function getFirebaseStatus() {
  return {
    isConfigured: isFirebaseConfigured,
    projectId: firebaseConfig.projectId || null,
    hasDbInstance: Boolean(db),
  };
}

/**
 * Fetch and normalize all public property listings.
 */
export async function getProperties() {
  if (!isFirebaseConfigured || !db) {
    const normalized = mockProperties.map((p) => normalizeProperty(p, p.id)).filter(Boolean);
    return {
      data: normalized,
      source: 'local',
      isLive: false,
      count: normalized.length,
      reason: 'Firebase not configured in .env.local; using local sample data.',
    };
  }

  try {
    const colRef = collection(db, 'properties');
    const snapshot = await getDocs(colRef);

    if (snapshot.empty) {
      const normalized = mockProperties.map((p) => normalizeProperty(p, p.id)).filter(Boolean);
      return {
        data: normalized,
        source: 'fallback',
        isLive: false,
        count: normalized.length,
        reason: 'Firestore "properties" collection is empty.',
      };
    }

    const properties = snapshot.docs
      .map((d) => normalizeProperty({ id: d.id, ...d.data() }, d.id))
      .filter(Boolean);

    // Sort newest v2 listings first while preserving legacy ordering smoothly
    properties.sort((a, b) => {
      const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (Date.parse(a.createdAt) || 0);
      const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (Date.parse(b.createdAt) || 0);
      return timeB - timeA;
    });

    return {
      data: properties,
      source: 'firestore',
      isLive: true,
      count: properties.length,
    };
  } catch (error) {
    console.error(
      `[RentConnect] Failed to read from Firestore (${error.message}). Falling back to local sample properties.`
    );
    const normalized = mockProperties.map((p) => normalizeProperty(p, p.id)).filter(Boolean);
    return {
      data: normalized,
      source: 'fallback',
      isLive: false,
      count: normalized.length,
      reason: error.message,
    };
  }
}

/**
 * Fetch and normalize a single property by ID.
 */
export async function getPropertyById(id) {
  if (!isFirebaseConfigured || !db) {
    const localRaw = mockProperties.find((p) => p.id === id) || null;
    return {
      data: normalizeProperty(localRaw, id),
      source: 'local',
      isLive: false,
      reason: 'Firebase not configured; using local data.',
    };
  }

  try {
    const docRef = doc(db, 'properties', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return {
        data: normalizeProperty({ id: docSnap.id, ...docSnap.data() }, docSnap.id),
        source: 'firestore',
        isLive: true,
      };
    }

    const localRaw = mockProperties.find((p) => p.id === id) || null;
    if (localRaw) {
      return {
        data: normalizeProperty(localRaw, id),
        source: 'fallback',
        isLive: false,
        reason: 'Not found in Firestore collection.',
      };
    }

    return {
      data: null,
      source: 'firestore',
      isLive: true,
    };
  } catch (error) {
    console.error(`[RentConnect] Error fetching property "${id}" from Firestore:`, error.message);
    const localRaw = mockProperties.find((p) => p.id === id) || null;
    return {
      data: normalizeProperty(localRaw, id),
      source: 'fallback',
      isLive: false,
      reason: error.message,
    };
  }
}

/**
 * Fetch listings owned by a specific authenticated user (v2 ownerId == uid).
 * Legacy listings without ownerId are intentionally excluded.
 */
export async function getOwnerProperties(uid) {
  if (!isFirebaseConfigured || !db || !uid) {
    return [];
  }

  const q = query(collection(db, 'properties'), where('ownerId', '==', uid));
  const snapshot = await getDocs(q);
  const items = snapshot.docs
    .map((d) => normalizeProperty({ id: d.id, ...d.data() }, d.id))
    .filter(Boolean);

  items.sort((a, b) => {
    const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (Date.parse(a.createdAt) || 0);
    const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (Date.parse(b.createdAt) || 0);
    return timeB - timeA;
  });

  return items;
}

/**
 * Build a validated v2 Firestore property payload from form data.
 * Always forces ownerId from authenticated UID and protects privacy.
 */
export function buildPropertyPayload(formInput, authenticatedUid, ownerDisplayName) {
  if (!authenticatedUid) {
    throw new Error('Authentication is required to publish a property.');
  }

  const category = formInput.category;
  const transactionType = formInput.transactionType;

  if (!isCategoryAllowedForTransaction(category, transactionType)) {
    throw new Error(`${category} listings can only be listed for rent, not for sale.`);
  }

  const price = Number(formInput.price);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('Property price must be a positive number.');
  }

  const city = (formInput.city || '').trim();
  const locality = (formInput.locality || '').trim();
  if (city.length < 2 || locality.length < 2) {
    throw new Error('Both City and Locality (at least 2 characters each) are required.');
  }
  const fullAddress = (formInput.fullAddress || '').trim();
  const pincode = (formInput.pincode || '').trim();
  const displayParts = [locality, city].filter(Boolean);
  const displayText = displayParts.join(', ') || fullAddress || 'Location not specified';

  const amenitiesArray = Array.isArray(formInput.amenities)
    ? formInput.amenities.map((a) => String(a).trim()).filter(Boolean)
    : typeof formInput.amenities === 'string'
      ? formInput.amenities.split(',').map((a) => a.trim()).filter(Boolean)
      : [];

  const images = Array.isArray(formInput.images)
    ? formInput.images.map((u) => String(u).trim()).filter(Boolean)
    : [];
  if (images.length > 8) {
    throw new Error('You can attach at most 8 property images.');
  }
  if (images.some((url) => !/^https:\/\/.+/i.test(url))) {
    throw new Error('Property image URLs must use https://.');
  }

  const imagePaths = Array.isArray(formInput.imagePaths) ? formInput.imagePaths.filter(Boolean) : [];

  const showDirectPhone = Boolean(formInput.showDirectPhone && formInput.publicOwnerPhone?.trim());
  const publicOwnerPhone = showDirectPhone ? formInput.publicOwnerPhone.trim() : '';
  if (showDirectPhone) {
    const digitsOnly = publicOwnerPhone.replace(/[^0-9]/g, '');
    if (
      digitsOnly.length < 10 ||
      publicOwnerPhone.length > 25 ||
      !/^[+]?[0-9(][0-9 +\-()]{8,23}[0-9]$/.test(publicOwnerPhone)
    ) {
      throw new Error('Please enter a valid contact phone number (at least 10 digits).');
    }
  }

  const payload = {
    schemaVersion: 2,
    ownerId: authenticatedUid, // Strictly forced from authenticated UID
    title: (formInput.title || '').trim(),
    category,
    transactionType,
    price,
    ...(transactionType === TRANSACTION_TYPES.RENT
      ? {
          rentPeriod: 'month',
          securityDeposit:
            formInput.securityDeposit !== '' && formInput.securityDeposit != null
              ? Number(formInput.securityDeposit)
              : null,
        }
      : {
          rentPeriod: null,
          securityDeposit: null,
        }),
    location: {
      city,
      locality,
      fullAddress,
      pincode,
      displayText,
      searchText: [city, locality, fullAddress, pincode, displayText]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    },
    description: (formInput.description || '').trim(),
    sizeSqFt:
      formInput.sizeSqFt !== '' && formInput.sizeSqFt != null
        ? Number(formInput.sizeSqFt)
        : null,
    bedrooms:
      formInput.bedrooms !== '' && formInput.bedrooms != null
        ? Number(formInput.bedrooms)
        : null,
    bathrooms:
      formInput.bathrooms !== '' && formInput.bathrooms != null
        ? Number(formInput.bathrooms)
        : null,
    furnishing: (formInput.furnishing || '').trim(),
    parking: (formInput.parking || '').trim(),
    floor: (formInput.floor || '').trim(),
    roomType: (formInput.roomType || '').trim(),
    suitableFor: (formInput.suitableFor || '').trim(),
    availableFor: (formInput.availableFor || '').trim(),
    amenities: amenitiesArray,
    images,
    imagePaths,
    availability:
      formInput.availability === AVAILABILITY_STATUS.UNAVAILABLE
        ? AVAILABILITY_STATUS.UNAVAILABLE
        : AVAILABILITY_STATUS.AVAILABLE,
    status: 'published',
    publicOwnerName: (ownerDisplayName || formInput.publicOwnerName || 'Property Owner').trim(),
    showDirectPhone,
    ...(showDirectPhone ? { publicOwnerPhone: formInput.publicOwnerPhone.trim() } : { publicOwnerPhone: '' }),
  };

  return payload;
}

/**
 * Create a new v2 property listing in Firestore.
 */
export async function createProperty(formInput, authenticatedUid, ownerDisplayName) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore is not configured.');
  }

  const payload = buildPropertyPayload(formInput, authenticatedUid, ownerDisplayName);
  const docRef = await addDoc(collection(db, 'properties'), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return { id: docRef.id, ...payload };
}

/**
 * Update an existing v2 property listing owned by authenticatedUid.
 * Refuses to modify legacy docs or listings owned by another user.
 */
export async function updateProperty(propertyId, formInput, authenticatedUid, ownerDisplayName) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore is not configured.');
  }
  if (!authenticatedUid) {
    throw new Error('Authentication required.');
  }

  const docRef = doc(db, 'properties', propertyId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) {
    throw new Error('Property listing not found.');
  }
  const existing = snap.data();
  if (!existing.ownerId || existing.ownerId !== authenticatedUid) {
    throw new Error('You do not have permission to edit this property.');
  }

  const payload = buildPropertyPayload(formInput, authenticatedUid, ownerDisplayName);
  await updateDoc(docRef, {
    ...payload,
    updatedAt: serverTimestamp(),
  });

  return { id: propertyId, ...payload };
}

/**
 * Toggle property availability ('available' | 'unavailable') for an owned v2 listing.
 */
export async function togglePropertyAvailability(propertyId, nextAvailability, authenticatedUid) {
  if (!isFirebaseConfigured || !db || !authenticatedUid) {
    throw new Error('Authentication and Firestore configuration are required.');
  }

  const docRef = doc(db, 'properties', propertyId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) {
    throw new Error('Property listing not found.');
  }
  const existing = snap.data();
  if (!existing.ownerId || existing.ownerId !== authenticatedUid) {
    throw new Error('You do not have permission to modify this listing.');
  }

  const normalizedStatus =
    nextAvailability === AVAILABILITY_STATUS.UNAVAILABLE
      ? AVAILABILITY_STATUS.UNAVAILABLE
      : AVAILABILITY_STATUS.AVAILABLE;

  await updateDoc(docRef, {
    availability: normalizedStatus,
    updatedAt: serverTimestamp(),
  });

  return normalizedStatus;
}

/**
 * Delete an owned v2 property listing from Firestore.
 * Refuses to delete legacy listings without ownerId or other owners' listings.
 */
export async function deleteProperty(propertyId, authenticatedUid) {
  if (!isFirebaseConfigured || !db || !authenticatedUid) {
    throw new Error('Authentication and Firestore configuration are required.');
  }

  const docRef = doc(db, 'properties', propertyId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) {
    throw new Error('Property listing not found.');
  }
  const existing = snap.data();
  if (!existing.ownerId || existing.ownerId !== authenticatedUid) {
    throw new Error('You do not have permission to delete this listing.');
  }

  await deleteDoc(docRef);
  return true;
}
