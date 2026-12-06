import test from 'node:test';
import assert from 'node:assert/strict';

import TRANSLATIONS from '../src/i18n/index.js';
import {
  LANGUAGE_STORAGE_KEY,
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  SUPPORTED_LANGUAGE_CODES,
  RTL_LANGUAGE_CODES,
  isValidLanguage,
  normalizeLanguage,
  isRtlLanguage,
  getLanguageDirection,
  getSavedLanguage,
  saveLanguagePreference,
  applyLanguageToDocument,
  createTranslator,
  getCategoryLabel,
  getTransactionLabel,
  getAvailabilityLabel,
  getVisitStatusLabel,
  getUserRoleLabel,
  getFurnishingLabel,
  getVisitSlotLabel,
  formatLocalizedListingPrice,
} from '../src/utils/languageUtils.js';
import {
  THEME_STORAGE_KEY,
  getSavedTheme,
  saveThemePreference,
} from '../src/utils/themeUtils.js';
import {
  ALL_CATEGORIES,
  LEGACY_RESIDENTIAL_CATEGORY,
  TRANSACTION_TYPES,
  AVAILABILITY_STATUS,
  VISIT_STATUS,
  USER_ROLES,
  FURNISHING_OPTIONS,
} from '../src/constants/propertyConstants.js';
import { VISIT_TIME_SLOTS } from '../src/services/visitService.js';

function flattenKeys(obj, prefix = '') {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenKeys(value, fullKey));
    } else {
      result[fullKey] = value;
    }
  }
  return result;
}

function extractPlaceholders(str) {
  const matches = String(str).match(/\{([a-zA-Z0-9_]+)\}/g) || [];
  return [...new Set(matches)].sort();
}

test('Supports exact 10 Indian languages plus English with native names and RTL metadata', () => {
  const expectedCodes = ['en', 'hi', 'bn', 'te', 'mr', 'ta', 'gu', 'kn', 'ml', 'pa', 'ur'];
  assert.deepEqual(SUPPORTED_LANGUAGE_CODES, expectedCodes);
  assert.equal(SUPPORTED_LANGUAGES.length, 11);
  assert.deepEqual(RTL_LANGUAGE_CODES, ['ur']);
  assert.equal(DEFAULT_LANGUAGE, 'en');
  assert.equal(LANGUAGE_STORAGE_KEY, 'rentconnect_language');

  for (const meta of SUPPORTED_LANGUAGES) {
    assert.ok(meta.nativeName && meta.nativeName.trim().length > 0);
    assert.equal(Object.prototype.hasOwnProperty.call(TRANSLATIONS, meta.code), true);
  }
});

test('100% key parity and placeholder parity across all 11 languages', () => {
  const enFlat = flattenKeys(TRANSLATIONS.en);
  const enKeys = Object.keys(enFlat).sort();
  assert.ok(enKeys.length >= 250, `Expected comprehensive dictionary, got ${enKeys.length} keys`);

  for (const code of SUPPORTED_LANGUAGE_CODES) {
    const flat = flattenKeys(TRANSLATIONS[code]);
    const keys = Object.keys(flat).sort();
    assert.deepEqual(
      keys,
      enKeys,
      `Key mismatch detected in language "${code}"`
    );

    for (const key of enKeys) {
      const value = flat[key];
      assert.equal(typeof value, 'string', `Expected string value for ${code}.${key}`);
      assert.ok(value.trim().length > 0, `Empty translation for ${code}.${key}`);

      const expectedTokens = extractPlaceholders(enFlat[key]);
      const actualTokens = extractPlaceholders(value);
      assert.deepEqual(
        actualTokens,
        expectedTokens,
        `Placeholder mismatch in ${code}.${key}: expected ${expectedTokens.join(',')}, got ${actualTokens.join(',')}`
      );
    }
  }
});

test('Localized dictionaries genuinely translate primary UI labels (not English copies)', () => {
  const sampleKeys = [
    'nav.home',
    'nav.findProperty',
    'nav.dashboard',
    'home.searchProperty',
    'home.forRent',
    'properties.resetFiltersBtn',
    'details.bookVisitBtn',
    'booking.submitBtn',
    'auth.loginBtn',
  ];

  const enFlat = flattenKeys(TRANSLATIONS.en);
  for (const code of SUPPORTED_LANGUAGE_CODES) {
    if (code === 'en') continue;
    const flat = flattenKeys(TRANSLATIONS[code]);
    for (const key of sampleKeys) {
      assert.notEqual(
        flat[key],
        enFlat[key],
        `Expected ${code}.${key} to be translated from English "${enFlat[key]}"`
      );
    }
  }
});

test('Storage persistence defaults to English and safely handles missing, invalid, or throwing storage', () => {
  assert.equal(getSavedLanguage(null), 'en');
  assert.equal(getSavedLanguage(undefined), 'en');
  assert.equal(
    getSavedLanguage({ getItem: () => null }),
    'en'
  );
  assert.equal(
    getSavedLanguage({ getItem: () => 'fr' }),
    'en'
  );
  assert.equal(
    getSavedLanguage({
      getItem: () => {
        throw new Error('SecurityError');
      },
    }),
    'en'
  );

  const mockStore = new Map();
  const storageAdapter = {
    getItem: (k) => mockStore.get(k) ?? null,
    setItem: (k, v) => mockStore.set(k, String(v)),
  };

  assert.equal(saveLanguagePreference('te', storageAdapter), 'te');
  assert.equal(getSavedLanguage(storageAdapter), 'te');
  assert.equal(saveLanguagePreference('ur', storageAdapter), 'ur');
  assert.equal(getSavedLanguage(storageAdapter), 'ur');
  assert.equal(saveLanguagePreference('invalid', storageAdapter), 'en');
  assert.equal(getSavedLanguage(storageAdapter), 'en');
  assert.doesNotThrow(() =>
    saveLanguagePreference('hi', {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    })
  );

  assert.equal(isValidLanguage('pa'), true);
  assert.equal(isValidLanguage('de'), false);
  assert.equal(normalizeLanguage('ml'), 'ml');
  assert.equal(normalizeLanguage('xx'), 'en');
});

test('RTL direction applies exclusively to Urdu (ur) and LTR to all other 10 languages', () => {
  for (const code of SUPPORTED_LANGUAGE_CODES) {
    const mockDoc = { documentElement: { lang: 'en', dir: 'ltr' }, title: '' };
    const result = applyLanguageToDocument(code, mockDoc, TRANSLATIONS[code].meta.pageTitle);

    if (code === 'ur') {
      assert.equal(isRtlLanguage(code), true);
      assert.equal(getLanguageDirection(code), 'rtl');
      assert.equal(result.dir, 'rtl');
      assert.equal(mockDoc.documentElement.dir, 'rtl');
    } else {
      assert.equal(isRtlLanguage(code), false);
      assert.equal(getLanguageDirection(code), 'ltr');
      assert.equal(result.dir, 'ltr');
      assert.equal(mockDoc.documentElement.dir, 'ltr');
    }
    assert.equal(mockDoc.documentElement.lang, code);
    assert.equal(mockDoc.title, TRANSLATIONS[code].meta.pageTitle);
  }
});

test('createTranslator interpolates variables and falls back gracefully', () => {
  const tHi = createTranslator(TRANSLATIONS, 'hi');
  assert.equal(
    tHi('properties.showingCount', { shown: 5, total: 8 }),
    'कुल 8 में से 5 सत्यापित लिस्टिंग दिख रही हैं'
  );
  assert.equal(tHi('non.existent.key'), 'non.existent.key');

  const partialDicts = {
    en: TRANSLATIONS.en,
    hi: { nav: { home: 'होम' } },
  };
  const tPartial = createTranslator(partialDicts, 'hi');
  assert.equal(tPartial('nav.home'), 'होम');
  assert.equal(tPartial('nav.findProperty'), 'Find Property');
});

test('Language preference and theme preference remain completely independent', () => {
  const store = new Map();
  const storageAdapter = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
  };

  saveThemePreference('dark', storageAdapter);
  saveLanguagePreference('gu', storageAdapter);

  assert.equal(storageAdapter.getItem(THEME_STORAGE_KEY), 'dark');
  assert.equal(storageAdapter.getItem(LANGUAGE_STORAGE_KEY), 'gu');
  assert.equal(getSavedTheme(storageAdapter), 'dark');
  assert.equal(getSavedLanguage(storageAdapter), 'gu');

  saveLanguagePreference('ur', storageAdapter);
  assert.equal(getSavedTheme(storageAdapter), 'dark');

  saveThemePreference('light', storageAdapter);
  assert.equal(getSavedLanguage(storageAdapter), 'ur');
});

test('Domain enum labels and localized INR prices work across all 11 languages without mutating canonical keys', () => {
  for (const code of SUPPORTED_LANGUAGE_CODES) {
    const t = createTranslator(TRANSLATIONS, code);

    for (const cat of [...ALL_CATEGORIES, LEGACY_RESIDENTIAL_CATEGORY]) {
      const label = getCategoryLabel(cat, t);
      assert.ok(label && !label.startsWith('enums.'));
    }

    assert.ok(!getTransactionLabel(TRANSACTION_TYPES.RENT, t).startsWith('enums.'));
    assert.ok(!getTransactionLabel(TRANSACTION_TYPES.SALE, t).startsWith('enums.'));
    assert.ok(!getAvailabilityLabel(AVAILABILITY_STATUS.AVAILABLE, t).startsWith('enums.'));
    assert.ok(!getAvailabilityLabel(AVAILABILITY_STATUS.UNAVAILABLE, t).startsWith('enums.'));

    for (const st of Object.values(VISIT_STATUS)) {
      assert.ok(!getVisitStatusLabel(st, t).startsWith('enums.'));
    }
    for (const role of USER_ROLES) {
      assert.ok(!getUserRoleLabel(role.id, t).startsWith('enums.'));
    }
    for (const furn of FURNISHING_OPTIONS) {
      assert.ok(!getFurnishingLabel(furn, t).startsWith('enums.'));
    }
    for (const slot of VISIT_TIME_SLOTS) {
      assert.ok(!getVisitSlotLabel(slot.value, t).startsWith('enums.'));
    }

    const rentPrice = formatLocalizedListingPrice(15000, TRANSACTION_TYPES.RENT, 'month', t);
    assert.ok(rentPrice.startsWith('₹15,000/'));
    const salePrice = formatLocalizedListingPrice(2500000, TRANSACTION_TYPES.SALE, 'month', t);
    assert.equal(salePrice, '₹25,00,000');
  }
});
