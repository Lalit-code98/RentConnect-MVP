import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import TRANSLATIONS from '../i18n/index.js';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  applyLanguageToDocument,
  createTranslator,
  getLanguageDirection,
  getLanguageMetadata,
  getSavedLanguage,
  isRtlLanguage,
  isValidLanguage,
  normalizeLanguage,
  saveLanguagePreference,
} from '../utils/languageUtils.js';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => getSavedLanguage());

  const t = useMemo(() => createTranslator(TRANSLATIONS, language, DEFAULT_LANGUAGE), [language]);
  const isRTL = useMemo(() => isRtlLanguage(language), [language]);
  const dir = useMemo(() => getLanguageDirection(language), [language]);
  const currentLanguage = useMemo(() => getLanguageMetadata(language), [language]);

  // Keep <html lang>, <html dir>, and localized document title synchronized
  useEffect(() => {
    const title = TRANSLATIONS[language]?.meta?.pageTitle || TRANSLATIONS.en.meta.pageTitle;
    applyLanguageToDocument(language, document, title);
  }, [language]);

  // Synchronize language preference across browser tabs cleanly
  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key !== LANGUAGE_STORAGE_KEY) return;
      const next = event.newValue;
      setLanguageState(isValidLanguage(next) ? next : DEFAULT_LANGUAGE);
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const setLanguage = useCallback((nextLanguage) => {
    const normalized = normalizeLanguage(nextLanguage);
    saveLanguagePreference(normalized);
    setLanguageState(normalized);
  }, []);

  const value = useMemo(
    () => ({
      language,
      currentLanguage,
      languages: SUPPORTED_LANGUAGES,
      isRTL,
      dir,
      setLanguage,
      t,
    }),
    [language, currentLanguage, isRTL, dir, setLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
