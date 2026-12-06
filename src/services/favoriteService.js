// Favorites Service for RentConnect (Phase 5)
// ------------------------------------------------------------------
// Stores user-specific favorites privately at users/{uid}/favorites/{propertyId}.

import {
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase.js';

/**
 * Fetch all favorite property IDs for the authenticated user.
 */
export async function getUserFavoriteIds(uid) {
  if (!isFirebaseConfigured || !db || !uid) {
    return new Set();
  }

  const colRef = collection(db, 'users', uid, 'favorites');
  const snap = await getDocs(colRef);
  const ids = new Set();
  snap.docs.forEach((d) => {
    ids.add(d.id);
  });
  return ids;
}

/**
 * Add a property to the current user's favorites.
 */
export async function addFavorite(uid, propertyId) {
  if (!isFirebaseConfigured || !db || !uid || !propertyId) {
    throw new Error('Authentication and Firestore configuration are required to save favorites.');
  }

  const favRef = doc(db, 'users', uid, 'favorites', propertyId);
  await setDoc(favRef, {
    propertyId,
    savedAt: serverTimestamp(),
  });
  return true;
}

/**
 * Remove a property from the current user's favorites.
 */
export async function removeFavorite(uid, propertyId) {
  if (!isFirebaseConfigured || !db || !uid || !propertyId) {
    throw new Error('Authentication and Firestore configuration are required to update favorites.');
  }

  const favRef = doc(db, 'users', uid, 'favorites', propertyId);
  await deleteDoc(favRef);
  return true;
}

/**
 * Toggle favorite status for a property.
 */
export async function toggleFavorite(uid, propertyId, isCurrentlyFavorite) {
  if (isCurrentlyFavorite) {
    await removeFavorite(uid, propertyId);
    return false;
  }
  await addFavorite(uid, propertyId);
  return true;
}
