// Central Marketplace Constants & Price Formatting Helpers for RentConnect

export const CATEGORIES = {
  COMMERCIAL: 'Commercial Shop',
  ROOM: 'Room',
  PG_HOSTEL: 'PG / Hostel',
  FLAT_APARTMENT: 'Flat / Apartment',
  INDEPENDENT_HOUSE: 'Independent House',
};

// Legacy category string preserved for compatibility with existing 6 Firestore docs
export const LEGACY_RESIDENTIAL_CATEGORY = 'Residential Room / PG';

export const ALL_CATEGORIES = [
  CATEGORIES.COMMERCIAL,
  CATEGORIES.ROOM,
  CATEGORIES.PG_HOSTEL,
  CATEGORIES.FLAT_APARTMENT,
  CATEGORIES.INDEPENDENT_HOUSE,
];

export const RENTAL_ONLY_CATEGORIES = [CATEGORIES.PG_HOSTEL];

export const TRANSACTION_TYPES = {
  RENT: 'rent',
  SALE: 'sale',
};

export const AVAILABILITY_STATUS = {
  AVAILABLE: 'available',
  UNAVAILABLE: 'unavailable',
};

export const VISIT_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

export const USER_ROLES = [
  { id: 'renter', label: 'Renter', description: 'Looking to rent shops, rooms, PGs, or homes' },
  { id: 'buyer', label: 'Buyer', description: 'Looking to buy flats, houses, or shops' },
  { id: 'owner', label: 'Owner / Seller', description: 'Listing properties for rent or sale' },
];

export const FURNISHING_OPTIONS = [
  'Unfurnished',
  'Semi-Furnished',
  'Fully Furnished',
];

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMAGES_PER_PROPERTY = 8;

/**
 * Format INR numeric value consistently using Indian numbering system (lakhs/crores).
 * @param {number|string} amount
 * @returns {string}
 */
export function formatINR(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num < 0) return '₹0';
  return '₹' + Math.round(num).toLocaleString('en-IN');
}

/**
 * Format property price based on transactionType.
 * - Rent: ₹15,000/month
 * - Sale: ₹25,00,000 (never includes /month)
 * @param {number|string} price
 * @param {'rent'|'sale'} transactionType
 * @param {string} [rentPeriod='month']
 * @returns {string}
 */
export function formatListingPrice(price, transactionType = TRANSACTION_TYPES.RENT, rentPeriod = 'month') {
  const formatted = formatINR(price);
  if (transactionType === TRANSACTION_TYPES.SALE) {
    return formatted;
  }
  return `${formatted}/${rentPeriod || 'month'}`;
}

/**
 * Check whether a category supports a given transaction type.
 * PG / Hostel is strictly rental-only.
 */
export function isCategoryAllowedForTransaction(category, transactionType) {
  if (transactionType === TRANSACTION_TYPES.SALE && RENTAL_ONLY_CATEGORIES.includes(category)) {
    return false;
  }
  return true;
}
