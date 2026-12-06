import {
  CATEGORIES,
  LEGACY_RESIDENTIAL_CATEGORY,
  TRANSACTION_TYPES,
  AVAILABILITY_STATUS,
  VISIT_STATUS,
  formatINR,
} from '../constants/propertyConstants.js';

export const LANGUAGE_STORAGE_KEY = 'rentconnect_language';
export const DEFAULT_LANGUAGE = 'en';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', nativeName: 'English', englishName: 'English', dir: 'ltr' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', dir: 'ltr' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', dir: 'ltr' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', dir: 'ltr' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi', dir: 'ltr' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', dir: 'ltr' },
  { code: 'gu', nativeName: 'ગુજરાતી', englishName: 'Gujarati', dir: 'ltr' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', dir: 'ltr' },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam', dir: 'ltr' },
  { code: 'pa', nativeName: 'ਪੰਜਾਬੀ', englishName: 'Punjabi', dir: 'ltr' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', dir: 'rtl' },
];

export const SUPPORTED_LANGUAGE_CODES = SUPPORTED_LANGUAGES.map((lang) => lang.code);
export const RTL_LANGUAGE_CODES = SUPPORTED_LANGUAGES.filter((lang) => lang.dir === 'rtl').map(
  (lang) => lang.code
);

const LANGUAGE_MAP = Object.fromEntries(SUPPORTED_LANGUAGES.map((lang) => [lang.code, lang]));

export function isValidLanguage(value) {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(LANGUAGE_MAP, value);
}

export function normalizeLanguage(value) {
  return isValidLanguage(value) ? value : DEFAULT_LANGUAGE;
}

export function isRtlLanguage(language) {
  return normalizeLanguage(language) === 'ur';
}

export function getLanguageDirection(language) {
  return isRtlLanguage(language) ? 'rtl' : 'ltr';
}

export function getLanguageMetadata(language) {
  return LANGUAGE_MAP[normalizeLanguage(language)];
}

export function getSavedLanguage(storage = globalThis?.window?.localStorage) {
  try {
    if (!storage || typeof storage.getItem !== 'function') {
      return DEFAULT_LANGUAGE;
    }
    const saved = storage.getItem(LANGUAGE_STORAGE_KEY);
    return normalizeLanguage(saved);
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export function saveLanguagePreference(language, storage = globalThis?.window?.localStorage) {
  const normalized = normalizeLanguage(language);
  try {
    if (storage && typeof storage.setItem === 'function') {
      storage.setItem(LANGUAGE_STORAGE_KEY, normalized);
    }
  } catch {
    // Ignore storage quota or private-mode restriction errors
  }
  return normalized;
}

export function applyLanguageToDocument(language, doc = globalThis?.document, pageTitle = '') {
  const normalized = normalizeLanguage(language);
  const dir = getLanguageDirection(normalized);
  if (doc?.documentElement) {
    doc.documentElement.lang = normalized;
    doc.documentElement.dir = dir;
  }
  if (doc && typeof pageTitle === 'string' && pageTitle.trim()) {
    doc.title = pageTitle;
  }
  return { language: normalized, dir };
}

function getNestedValue(obj, path) {
  if (!obj || typeof path !== 'string') return undefined;
  const parts = path.split('.');
  let current = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && Object.prototype.hasOwnProperty.call(current, part)) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

export function interpolate(template, params) {
  if (typeof template !== 'string' || !params) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(params, key) && params[key] !== undefined && params[key] !== null
      ? String(params[key])
      : match
  );
}

export function createTranslator(dictionaries, language, fallbackLanguage = DEFAULT_LANGUAGE) {
  const normalized = normalizeLanguage(language);
  const activeDict = dictionaries?.[normalized] || {};
  const fallbackDict = dictionaries?.[fallbackLanguage] || {};

  return function t(key, params) {
    const template =
      getNestedValue(activeDict, key) ??
      getNestedValue(fallbackDict, key) ??
      key;
    return interpolate(template, params);
  };
}

export function getCategoryLabel(category, t) {
  switch (category) {
    case CATEGORIES.COMMERCIAL:
      return t('enums.categoryCommercial');
    case CATEGORIES.ROOM:
      return t('enums.categoryRoom');
    case CATEGORIES.PG_HOSTEL:
      return t('enums.categoryPgHostel');
    case CATEGORIES.FLAT_APARTMENT:
      return t('enums.categoryFlat');
    case CATEGORIES.INDEPENDENT_HOUSE:
      return t('enums.categoryHouse');
    case LEGACY_RESIDENTIAL_CATEGORY:
      return t('enums.categoryLegacyResidential');
    default:
      return category;
  }
}

export function getTransactionLabel(transactionType, t) {
  return transactionType === TRANSACTION_TYPES.SALE ? t('enums.forSale') : t('enums.forRent');
}

export function getAvailabilityLabel(availability, t) {
  return availability === AVAILABILITY_STATUS.UNAVAILABLE
    ? t('enums.unavailable')
    : t('enums.available');
}

export function getVisitStatusLabel(status, t) {
  switch (status) {
    case VISIT_STATUS.PENDING:
      return t('enums.visitPending');
    case VISIT_STATUS.ACCEPTED:
      return t('enums.visitAccepted');
    case VISIT_STATUS.DECLINED:
      return t('enums.visitDeclined');
    case VISIT_STATUS.COMPLETED:
      return t('enums.visitCompleted');
    case VISIT_STATUS.CANCELLED:
      return t('enums.visitCancelled');
    default:
      return status;
  }
}

export function getUserRoleLabel(roleId, t) {
  switch (roleId) {
    case 'renter':
      return t('enums.roleRenter');
    case 'buyer':
      return t('enums.roleBuyer');
    case 'owner':
      return t('enums.roleOwner');
    default:
      return roleId;
  }
}

export function getUserRoleDescription(roleId, t) {
  switch (roleId) {
    case 'renter':
      return t('enums.roleRenterDesc');
    case 'buyer':
      return t('enums.roleBuyerDesc');
    case 'owner':
      return t('enums.roleOwnerDesc');
    default:
      return '';
  }
}

export function getFurnishingLabel(furnishing, t) {
  switch (furnishing) {
    case 'Unfurnished':
      return t('enums.furnishingUnfurnished');
    case 'Semi-Furnished':
      return t('enums.furnishingSemi');
    case 'Fully Furnished':
      return t('enums.furnishingFully');
    default:
      return furnishing;
  }
}

export function getVisitSlotLabel(slotValue, t) {
  switch (slotValue) {
    case '10:00 AM - 12:00 PM':
      return t('enums.slotMorning');
    case '12:00 PM - 02:00 PM':
      return t('enums.slotAfternoon');
    case '02:00 PM - 04:00 PM':
      return t('enums.slotLateAfternoon');
    case '04:00 PM - 06:00 PM':
      return t('enums.slotEvening');
    case '06:00 PM - 08:00 PM':
      return t('enums.slotLateEvening');
    default:
      return slotValue;
  }
}

export function formatLocalizedListingPrice(amount, transactionType, rentPeriod, t) {
  const formatted = formatINR(amount);
  if (transactionType === TRANSACTION_TYPES.SALE) {
    return formatted;
  }
  const periodLabel = rentPeriod === 'month' || !rentPeriod ? t('common.perMonthShort') : rentPeriod;
  return `${formatted}/${periodLabel}`;
}

export function localizeAuthError(error, t) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return t('errors.authEmailInUse');
    case 'auth/invalid-email':
      return t('errors.authInvalidEmail');
    case 'auth/weak-password':
      return t('errors.authWeakPassword');
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return t('errors.authInvalidCredential');
    case 'auth/too-many-requests':
      return t('errors.authTooManyRequests');
    case 'auth/network-request-failed':
      return t('errors.authNetworkError');
    case 'auth/operation-not-allowed':
      return t('errors.authOperationNotAllowed');
    default:
      if (error?.message === 'Firebase Authentication is not configured.') {
        return t('errors.authNotConfigured');
      }
      return error?.message || t('errors.authGeneric');
  }
}

export function localizeStorageError(errorOrMessage, t) {
  const code = typeof errorOrMessage === 'object' ? errorOrMessage?.code || '' : '';
  const message =
    typeof errorOrMessage === 'string' ? errorOrMessage : errorOrMessage?.message || '';

  if (code === 'storage/unauthorized' || message.includes('Storage permission denied')) {
    return t('errors.storageUnauthorized');
  }
  if (code === 'storage/canceled' || message.includes('Image upload was cancelled')) {
    return t('errors.storageCanceled');
  }
  if (code === 'storage/quota-exceeded' || message.includes('quota exceeded')) {
    return t('errors.storageQuotaExceeded');
  }
  if (
    code === 'storage/unknown' ||
    code === 'storage/bucket-not-found' ||
    message.includes('not provisioned')
  ) {
    return t('errors.storageNotProvisioned');
  }
  if (message === 'No file selected.') {
    return t('errors.fileNone');
  }
  if (message.includes('has unsupported format')) {
    return t('errors.fileUnsupportedType');
  }
  if (message.includes('supported image extension')) {
    return t('errors.fileUnsupportedExt');
  }
  if (message.includes('exceeds the') && message.includes('maximum per image')) {
    return t('errors.fileTooLargeGeneric');
  }
  return message || t('errors.storageGeneric');
}
