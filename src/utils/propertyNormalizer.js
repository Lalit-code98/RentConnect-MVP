// Central Property Normalization Layer for RentConnect
// ------------------------------------------------------------------
// Safely maps both legacy (v1) property records and new (v2) marketplace
// records into one consistent UI & filter model WITHOUT modifying legacy
// Firestore documents or mockProperties.js.

import {
  CATEGORIES,
  LEGACY_RESIDENTIAL_CATEGORY,
  TRANSACTION_TYPES,
  AVAILABILITY_STATUS,
  formatListingPrice,
} from '../constants/propertyConstants.js';

/**
 * Normalize legacy or structured category into the 5 supported categories.
 */
export function normalizeCategory(rawCategory, rawDoc = {}) {
  if (!rawCategory || typeof rawCategory !== 'string') {
    return CATEGORIES.COMMERCIAL;
  }

  const trimmed = rawCategory.trim();

  if (
    trimmed === CATEGORIES.COMMERCIAL ||
    trimmed === CATEGORIES.ROOM ||
    trimmed === CATEGORIES.PG_HOSTEL ||
    trimmed === CATEGORIES.FLAT_APARTMENT ||
    trimmed === CATEGORIES.INDEPENDENT_HOUSE
  ) {
    return trimmed;
  }

  // Legacy "Residential Room / PG" mapping
  if (trimmed === LEGACY_RESIDENTIAL_CATEGORY) {
    const idLower = (rawDoc.id || '').toLowerCase();
    const roomTypeLower = (rawDoc.details?.roomType || '').toLowerCase();
    const titleLower = (rawDoc.title || '').toLowerCase();
    if (idLower.startsWith('pg-') || roomTypeLower.includes('pg') || titleLower.includes('pg') || titleLower.includes('hostel')) {
      return CATEGORIES.PG_HOSTEL;
    }
    return CATEGORIES.ROOM;
  }

  const lower = trimmed.toLowerCase();
  if (lower.includes('commercial') || lower.includes('shop')) return CATEGORIES.COMMERCIAL;
  if (lower.includes('pg') || lower.includes('hostel')) return CATEGORIES.PG_HOSTEL;
  if (lower.includes('flat') || lower.includes('apartment')) return CATEGORIES.FLAT_APARTMENT;
  if (lower.includes('house') || lower.includes('villa') || lower.includes('bungalow')) {
    return CATEGORIES.INDEPENDENT_HOUSE;
  }
  if (lower.includes('room')) return CATEGORIES.ROOM;

  return trimmed;
}

/**
 * Parse numeric sq.ft from either numeric sizeSqFt or legacy details.area ("350 sq.ft").
 */
export function parseSizeSqFt(raw) {
  if (typeof raw.sizeSqFt === 'number' && Number.isFinite(raw.sizeSqFt)) {
    return raw.sizeSqFt;
  }
  const areaStr = raw.details?.area || raw.area;
  if (typeof areaStr === 'number' && Number.isFinite(areaStr)) {
    return areaStr;
  }
  if (typeof areaStr === 'string') {
    const match = areaStr.match(/[\d,]+(\.\d+)?/);
    if (match) {
      const parsed = Number(match[0].replace(/,/g, ''));
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

/**
 * Normalize location whether stored as legacy string ("Adajan, Surat")
 * or structured v2 location object.
 */
export function normalizeLocation(rawLocation) {
  if (rawLocation && typeof rawLocation === 'object') {
    const city = (rawLocation.city || '').trim();
    const locality = (rawLocation.locality || '').trim();
    const fullAddress = (rawLocation.fullAddress || '').trim();
    const pincode = (rawLocation.pincode || '').trim();
    const displayParts = [locality, city].filter(Boolean);
    const displayText =
      rawLocation.displayText ||
      (displayParts.length > 0 ? displayParts.join(', ') : fullAddress || pincode || 'Location not specified');
    const searchText = [city, locality, fullAddress, pincode, displayText]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return {
      city,
      locality,
      fullAddress,
      pincode,
      displayText,
      searchText,
    };
  }

  const str = typeof rawLocation === 'string' ? rawLocation.trim() : '';
  const parts = str.split(',').map((p) => p.trim()).filter(Boolean);
  const pincodeMatch = str.match(/\b\d{6}\b/);
  const pincode = pincodeMatch ? pincodeMatch[0] : '';
  const locality = parts[0] || '';
  const city = parts[1] ? parts[1].replace(/\b\d{6}\b/, '').trim() : '';

  return {
    city,
    locality,
    fullAddress: str,
    pincode,
    displayText: str || 'Location not specified',
    searchText: str.toLowerCase(),
  };
}

/**
 * Normalize amenities into a clean array of strings from array or comma-separated legacy string.
 */
export function normalizeAmenities(raw) {
  if (Array.isArray(raw.amenities)) {
    return raw.amenities.map((a) => String(a).trim()).filter(Boolean);
  }
  const legacyStr = raw.details?.amenities;
  if (typeof legacyStr === 'string' && legacyStr.trim()) {
    return legacyStr
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Normalize availability status while preserving legacy descriptive availability note.
 */
export function normalizeAvailability(rawAvailability) {
  if (!rawAvailability || typeof rawAvailability !== 'string') {
    return {
      availability: AVAILABILITY_STATUS.AVAILABLE,
      availabilityNote: 'Available',
    };
  }

  const trimmed = rawAvailability.trim();
  const lower = trimmed.toLowerCase();

  if (
    lower === AVAILABILITY_STATUS.UNAVAILABLE ||
    lower.includes('unavailable') ||
    lower.includes('sold') ||
    lower.includes('occupied') ||
    lower.includes('rented out')
  ) {
    return {
      availability: AVAILABILITY_STATUS.UNAVAILABLE,
      availabilityNote: trimmed === AVAILABILITY_STATUS.UNAVAILABLE ? 'Currently Unavailable' : trimmed,
    };
  }

  return {
    availability: AVAILABILITY_STATUS.AVAILABLE,
    availabilityNote: trimmed === AVAILABILITY_STATUS.AVAILABLE ? 'Available' : trimmed,
  };
}

/**
 * Convert raw Firestore or mock property document into the unified marketplace shape.
 */
export function normalizeProperty(raw, fallbackId) {
  if (!raw || typeof raw !== 'object') return null;

  const id = raw.id || fallbackId;
  const isLegacy = !raw.schemaVersion || !raw.ownerId;
  const category = normalizeCategory(raw.category, { ...raw, id });

  // PG / Hostel is strictly rental-only
  let transactionType =
    raw.transactionType === TRANSACTION_TYPES.SALE
      ? TRANSACTION_TYPES.SALE
      : TRANSACTION_TYPES.RENT;
  if (category === CATEGORIES.PG_HOSTEL) {
    transactionType = TRANSACTION_TYPES.RENT;
  }

  const price = Number(raw.price ?? raw.rent ?? 0);
  const rentPeriod = transactionType === TRANSACTION_TYPES.RENT ? raw.rentPeriod || 'month' : null;
  const securityDeposit =
    transactionType === TRANSACTION_TYPES.RENT && raw.securityDeposit != null && raw.securityDeposit !== ''
      ? Number(raw.securityDeposit)
      : null;

  const locationObj = normalizeLocation(raw.location);
  const { availability, availabilityNote } = normalizeAvailability(raw.availability);
  const amenities = normalizeAmenities(raw);
  const sizeSqFt = parseSizeSqFt(raw);

  // Deduplicate image URLs across images[] and legacy image field
  const rawImages = Array.isArray(raw.images) ? raw.images.filter(Boolean) : [];
  if (raw.image && !rawImages.includes(raw.image)) {
    rawImages.unshift(raw.image);
  }
  const imagePaths = Array.isArray(raw.imagePaths) ? raw.imagePaths : [];

  const bedrooms =
    raw.bedrooms != null && raw.bedrooms !== '' ? Number(raw.bedrooms) : null;
  const bathrooms =
    raw.bathrooms != null && raw.bathrooms !== '' ? Number(raw.bathrooms) : null;
  const furnishing = raw.furnishing || raw.details?.furnishing || '';
  const parking = raw.parking || '';
  const floor = raw.floor || raw.details?.floor || '';
  const roomType = raw.roomType || raw.details?.roomType || '';
  const suitableFor = raw.suitableFor || raw.details?.suitableFor || '';
  const availableFor = raw.availableFor || raw.details?.availableFor || '';

  // Privacy-safe owner display info
  const publicOwnerName =
    raw.publicOwnerName || raw.ownerName || raw.owner?.name || 'Property Owner';

  // Legacy records preserve existing phone/email contact behavior for backward compatibility;
  // v2 records only expose direct phone if owner explicitly opted in (showDirectPhone === true).
  const legacyPhone = isLegacy ? raw.ownerPhone || raw.owner?.phone || '' : '';
  const legacyEmail = isLegacy ? raw.owner?.email || '' : '';
  const showDirectPhone = isLegacy
    ? Boolean(legacyPhone)
    : Boolean(raw.showDirectPhone && raw.publicOwnerPhone);
  const directPhone = isLegacy ? legacyPhone : showDirectPhone ? raw.publicOwnerPhone : '';

  return {
    id,
    schemaVersion: raw.schemaVersion || 1,
    isLegacy,
    rawCategory: raw.category || category,
    legacyCategoryGroup: raw.category === LEGACY_RESIDENTIAL_CATEGORY ? 'residential-legacy' : null,
    ownerId: raw.ownerId || null,
    title: raw.title || 'Untitled Property',
    category,
    transactionType,
    price: Number.isFinite(price) ? price : 0,
    rent: Number.isFinite(price) ? price : 0, // Backward compatibility alias
    rentPeriod,
    formattedPrice: formatListingPrice(price, transactionType, rentPeriod),
    securityDeposit: Number.isFinite(securityDeposit) ? securityDeposit : null,
    location: locationObj.displayText, // String alias for clean display
    locationData: locationObj,
    description: raw.description || '',
    sizeSqFt,
    bedrooms,
    bathrooms,
    furnishing,
    parking,
    floor,
    roomType,
    suitableFor,
    availableFor,
    amenities,
    images: rawImages,
    image: rawImages[0] || '',
    imagePaths,
    availability,
    availabilityNote,
    status: raw.status || 'published',
    publicOwnerName,
    showDirectPhone,
    directPhone,
    directEmail: legacyEmail,
    // Preserve details object for any downstream readers
    details: {
      ...(raw.details || {}),
      area: sizeSqFt ? `${sizeSqFt} sq.ft` : raw.details?.area || '',
      furnishing,
      floor,
      roomType,
      suitableFor,
      availableFor,
      amenities: amenities.join(', '),
    },
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
  };
}

/**
 * Check if a normalized property matches a selected category filter.
 * Handles legacy "Residential Room / PG" queries cleanly too.
 */
export function matchesCategoryFilter(property, selectedCategory) {
  if (!selectedCategory || selectedCategory === 'All') return true;
  if (selectedCategory === LEGACY_RESIDENTIAL_CATEGORY) {
    return (
      property.category === CATEGORIES.ROOM ||
      property.category === CATEGORIES.PG_HOSTEL ||
      property.rawCategory === LEGACY_RESIDENTIAL_CATEGORY
    );
  }
  return property.category === selectedCategory;
}
