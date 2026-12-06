// Authentication & Private User Profile Service for RentConnect
// ------------------------------------------------------------------
// Handles Firebase Email/Password auth and Firestore users/{uid} profiles.
// One authenticated account can act as owner/seller, renter, and buyer.

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase.js';

/**
 * Translate Firebase Auth error codes into friendly user-facing messages.
 */
export function formatAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please log in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a few minutes before trying again.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to authentication service. Check your internet connection.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Console yet.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

/**
 * Read private user profile from users/{uid}.
 */
export async function getUserProfile(uid) {
  if (!isFirebaseConfigured || !db || !uid) return null;
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) return null;
  return { uid: snap.id, ...snap.data() };
}

/**
 * Create a new account and private Firestore user profile at users/{uid}.
 */
export async function signupWithEmail({ fullName, email, password, phoneNumber, role = 'renter' }) {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error('Firebase Authentication is not configured.');
  }

  const trimmedName = fullName.trim();
  const trimmedEmail = email.trim().toLowerCase();
  const trimmedPhone = (phoneNumber || '').trim();
  const validRole = ['owner', 'renter', 'buyer'].includes(role) ? role : 'renter';

  const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
  const user = credential.user;

  if (trimmedName) {
    await updateProfile(user, { displayName: trimmedName });
  }

  const profileData = {
    uid: user.uid,
    fullName: trimmedName,
    email: trimmedEmail,
    phoneNumber: trimmedPhone,
    role: validRole,
    profileImage: '',
    profileImagePath: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'users', user.uid), profileData);

  return {
    user,
    profile: {
      ...profileData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * Sign in with email and password, ensuring a private profile document exists.
 */
export async function loginWithEmail(email, password) {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase Authentication is not configured.');
  }

  const credential = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  const user = credential.user;

  let profile = null;
  try {
    profile = await getUserProfile(user.uid);
    if (!profile && db) {
      // Backfill missing profile safely if account existed in Auth only
      const fallbackProfile = {
        uid: user.uid,
        fullName: user.displayName || user.email?.split('@')[0] || 'RentConnect User',
        email: user.email || '',
        phoneNumber: '',
        role: 'renter',
        profileImage: '',
        profileImagePath: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'users', user.uid), fallbackProfile);
      profile = fallbackProfile;
    }
  } catch (profileErr) {
    console.warn('[RentConnect Auth] Unable to read/create Firestore user profile:', profileErr.message);
  }

  return { user, profile };
}

/**
 * Sign out current user.
 */
export async function logoutUser() {
  if (!auth) return;
  await signOut(auth);
}

/**
 * Send password reset email.
 */
export async function resetPassword(email) {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase Authentication is not configured.');
  }
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

/**
 * Update the current user's private profile in users/{uid}.
 * Protects uid and email from client tampering.
 */
export async function updateUserProfile(uid, updates) {
  if (!isFirebaseConfigured || !db || !uid) {
    throw new Error('Firestore is not configured.');
  }

  const allowedUpdates = {
    updatedAt: serverTimestamp(),
  };

  if (typeof updates.fullName === 'string') {
    allowedUpdates.fullName = updates.fullName.trim();
    if (auth?.currentUser && auth.currentUser.uid === uid) {
      await updateProfile(auth.currentUser, { displayName: allowedUpdates.fullName });
    }
  }
  if (typeof updates.phoneNumber === 'string') {
    allowedUpdates.phoneNumber = updates.phoneNumber.trim();
  }
  if (typeof updates.role === 'string' && ['owner', 'renter', 'buyer'].includes(updates.role)) {
    allowedUpdates.role = updates.role;
  }
  if (typeof updates.profileImage === 'string') {
    allowedUpdates.profileImage = updates.profileImage.trim();
  }
  if (typeof updates.profileImagePath === 'string') {
    allowedUpdates.profileImagePath = updates.profileImagePath.trim();
  }

  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    await updateDoc(userRef, allowedUpdates);
  } else {
    await setDoc(userRef, {
      uid,
      email: auth?.currentUser?.email || '',
      fullName: allowedUpdates.fullName || auth?.currentUser?.displayName || 'RentConnect User',
      phoneNumber: allowedUpdates.phoneNumber || '',
      role: allowedUpdates.role || 'renter',
      profileImage: allowedUpdates.profileImage || '',
      profileImagePath: allowedUpdates.profileImagePath || '',
      createdAt: serverTimestamp(),
      ...allowedUpdates,
    });
  }

  return await getUserProfile(uid);
}

/**
 * Subscribe to Firebase Auth state changes safely.
 */
export function subscribeToAuthChanges(callback) {
  if (!isFirebaseConfigured || !auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}
