import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  THEME_STORAGE_KEY,
  THEMES,
  normalizeTheme,
  getSavedTheme,
  saveThemePreference,
  applyThemeToDocument,
  getNextTheme,
} from '../src/utils/themeUtils.js';

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    dump: () => Object.fromEntries(store.entries()),
  };
}

test('Theme constants use rentconnect_theme key and default strictly to light mode', () => {
  assert.equal(THEME_STORAGE_KEY, 'rentconnect_theme');
  assert.equal(THEMES.LIGHT, 'light');
  assert.equal(THEMES.DARK, 'dark');

  const emptyStorage = createMemoryStorage();
  assert.equal(getSavedTheme(emptyStorage), 'light');
  assert.equal(normalizeTheme(undefined), 'light');
  assert.equal(normalizeTheme('system'), 'light');
  assert.equal(normalizeTheme('dark'), 'dark');
});

test('getSavedTheme and saveThemePreference persist dark/light and handle corrupt or throwing storage safely', () => {
  const storage = createMemoryStorage();

  // Save dark
  const savedDark = saveThemePreference('dark', storage);
  assert.equal(savedDark, 'dark');
  assert.equal(storage.dump()[THEME_STORAGE_KEY], 'dark');
  assert.equal(getSavedTheme(storage), 'dark');

  // Toggle back to light
  const next = getNextTheme(getSavedTheme(storage));
  assert.equal(next, 'light');
  saveThemePreference(next, storage);
  assert.equal(getSavedTheme(storage), 'light');

  // Corrupt stored value safely falls back to light
  const corruptStorage = createMemoryStorage({ [THEME_STORAGE_KEY]: 'solarized-blue' });
  assert.equal(getSavedTheme(corruptStorage), 'light');

  // Throwing storage (e.g. restricted private mode) never crashes
  const throwingStorage = {
    getItem() {
      throw new Error('SecurityError: storage disabled');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };
  assert.equal(getSavedTheme(throwingStorage), 'light');
  assert.equal(saveThemePreference('dark', throwingStorage), 'dark');
});

test('applyThemeToDocument sets data-theme attribute and colorScheme on documentElement', () => {
  const attrs = {};
  const mockDoc = {
    documentElement: {
      style: {},
      setAttribute(name, val) {
        attrs[name] = val;
      },
    },
  };

  applyThemeToDocument('dark', mockDoc);
  assert.equal(attrs['data-theme'], 'dark');
  assert.equal(mockDoc.documentElement.style.colorScheme, 'dark');

  applyThemeToDocument('light', mockDoc);
  assert.equal(attrs['data-theme'], 'light');
  assert.equal(mockDoc.documentElement.style.colorScheme, 'light');
});

test('index.html includes anti-FOUC bootstrap script using rentconnect_theme without prefers-color-scheme', () => {
  const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  assert.match(html, /rentconnect_theme/);
  assert.match(html, /setAttribute\(['"]data-theme['"]/);
  assert.doesNotMatch(html, /prefers-color-scheme/);
});
