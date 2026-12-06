import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  THEMES,
  THEME_STORAGE_KEY,
  normalizeTheme,
  getSavedTheme,
  saveThemePreference,
  applyThemeToDocument,
  getNextTheme,
} from '../utils/themeUtils';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => getSavedTheme());

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  // Keep open tabs synchronized when preference changes manually
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === THEME_STORAGE_KEY) {
        setThemeState(normalizeTheme(event.newValue));
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setTheme = useCallback((nextTheme) => {
    const normalized = saveThemePreference(nextTheme);
    setThemeState(normalized);
    applyThemeToDocument(normalized);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = getNextTheme(prev);
      saveThemePreference(next);
      applyThemeToDocument(next);
      return next;
    });
  }, []);

  const value = {
    theme,
    isDark: theme === THEMES.DARK,
    setTheme,
    toggleTheme,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
