// Firebase Initialization & Configuration Module for RentConnect
// -------------------------------------------------------------
// Uses Vite environment variables prefixed with VITE_.
// Credentials are loaded from .env.local (git-ignored).
// Reuses a single Firebase app instance across Firestore, Auth, and Storage.

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};

const rawConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

// Check if credentials are meaningfully present (not empty, undefined, or placeholder)
const isValidValue = (val) => {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (trimmed === '') return false;
  if (trimmed.startsWith('YOUR_') || trimmed.startsWith('<') || trimmed.includes('placeholder')) return false;
  return true;
};

export const isFirebaseConfigured = Boolean(
  isValidValue(rawConfig.apiKey) &&
  isValidValue(rawConfig.projectId)
);

export const isStorageConfigured = Boolean(
  isFirebaseConfigured && isValidValue(rawConfig.storageBucket)
);

let app = null;
let db = null;
let auth = null;
let storage = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(rawConfig) : getApp();
    db = getFirestore(app);
    auth = getAuth(app);

    if (isStorageConfigured) {
      try {
        storage = getStorage(app);
      } catch (storageErr) {
        console.warn('[RentConnect Firebase] Storage initialization warning:', storageErr.message);
        storage = null;
      }
    }

    console.info(`[RentConnect Firebase] Connected to project: "${rawConfig.projectId}"`);
  } catch (error) {
    console.error('[RentConnect Firebase] Initialization error:', error.message);
    app = null;
    db = null;
    auth = null;
    storage = null;
  }
} else {
  console.info('[RentConnect Firebase] Credentials not configured in .env.local. Using local sample data fallback.');
}

export const firebaseConfig = {
  projectId: rawConfig.projectId || '',
  storageBucket: rawConfig.storageBucket || '',
};

export { app, db, auth, storage };
