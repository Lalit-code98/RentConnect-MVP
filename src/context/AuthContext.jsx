import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { isFirebaseConfigured } from '../services/firebase';
import {
  subscribeToAuthChanges,
  getUserProfile,
  signupWithEmail,
  loginWithEmail,
  logoutUser,
  resetPassword as sendResetEmail,
  updateUserProfile as saveUserProfile,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileError, setProfileError] = useState('');

  const loadProfile = useCallback(async (firebaseUser) => {
    if (!firebaseUser) {
      setProfile(null);
      setProfileError('');
      return null;
    }

    try {
      const data = await getUserProfile(firebaseUser.uid);
      if (data) {
        setProfile(data);
        setProfileError('');
        return data;
      }

      // Minimal client representation if profile document doesn't exist yet
      const fallback = {
        uid: firebaseUser.uid,
        fullName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
        email: firebaseUser.email || '',
        phoneNumber: '',
        role: 'renter',
      };
      setProfile(fallback);
      return fallback;
    } catch (err) {
      console.warn('[AuthContext] Could not fetch user profile:', err.message);
      setProfileError(err.message);
      return null;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = subscribeToAuthChanges(async (firebaseUser) => {
      if (!isMounted) return;
      setUser(firebaseUser);
      if (firebaseUser) {
        await loadProfile(firebaseUser);
      } else {
        setProfile(null);
        setProfileError('');
      }
      if (isMounted) {
        setAuthLoading(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [loadProfile]);

  const signup = async (payload) => {
    const result = await signupWithEmail(payload);
    setUser(result.user);
    setProfile(result.profile);
    return result;
  };

  const login = async (email, password) => {
    const result = await loginWithEmail(email, password);
    setUser(result.user);
    if (result.profile) {
      setProfile(result.profile);
    } else {
      await loadProfile(result.user);
    }
    return result;
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
    setProfile(null);
  };

  const resetPassword = async (email) => {
    await sendResetEmail(email);
  };

  const updateProfile = async (updates) => {
    if (!user) throw new Error('You must be signed in to update your profile.');
    const updated = await saveUserProfile(user.uid, updates);
    setProfile(updated);
    return updated;
  };

  const refreshProfile = async () => {
    if (!user) return null;
    return await loadProfile(user);
  };

  const value = {
    user,
    profile,
    authLoading,
    profileError,
    isAuthenticated: Boolean(user),
    isFirebaseConfigured,
    signup,
    login,
    logout,
    resetPassword,
    updateProfile,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
