// Theme Persistence & DOM Helpers for RentConnect
// ------------------------------------------------------------------
// Default theme is strictly Light Mode for new users. Never overrides
// an explicit saved user preference or follows OS prefers-color-scheme.

export const THEME_STORAGE_KEY = 'rentconnect_theme';

export const THEMES = {
  LIGHT: 'light',
  DARK: 'dark',
};

/**
 * Normalize an arbitrary value to a valid theme identifier ('light' | 'dark').
 */
export function normalizeTheme(value) {
  return value === THEMES.DARK ? THEMES.DARK : THEMES.LIGHT;
}

/**
 * Safely read the saved manual theme preference from storage.
 * Falls back to Light Mode when unavailable, unset, or invalid.
 */
export function getSavedTheme(storage) {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  if (!targetStorage || typeof targetStorage.getItem !== 'function') {
    return THEMES.LIGHT;
  }

  try {
    const raw = targetStorage.getItem(THEME_STORAGE_KEY);
    return normalizeTheme(raw);
  } catch {
    return THEMES.LIGHT;
  }
}

/**
 * Safely persist a manual theme preference to storage.
 */
export function saveThemePreference(theme, storage) {
  const normalized = normalizeTheme(theme);
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  if (!targetStorage || typeof targetStorage.setItem !== 'function') {
    return normalized;
  }

  try {
    targetStorage.setItem(THEME_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage quota or privacy-mode errors safely
  }
  return normalized;
}

/**
 * Apply active theme attribute and native color-scheme to root HTML element.
 */
export function applyThemeToDocument(theme, doc) {
  const normalized = normalizeTheme(theme);
  const targetDoc =
    doc !== undefined ? doc : typeof document !== 'undefined' ? document : null;

  if (!targetDoc?.documentElement) {
    return normalized;
  }

  targetDoc.documentElement.setAttribute('data-theme', normalized);
  if (targetDoc.documentElement.style) {
    targetDoc.documentElement.style.colorScheme = normalized;
  }
  return normalized;
}

/**
 * Return the opposite theme identifier.
 */
export function getNextTheme(currentTheme) {
  return normalizeTheme(currentTheme) === THEMES.DARK
    ? THEMES.LIGHT
    : THEMES.DARK;
}
