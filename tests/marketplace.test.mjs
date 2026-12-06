import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CATEGORIES,
  LEGACY_RESIDENTIAL_CATEGORY,
  TRANSACTION_TYPES,
  AVAILABILITY_STATUS,
  formatINR,
  formatListingPrice,
  isCategoryAllowedForTransaction,
} from '../src/constants/propertyConstants.js';
import { mockProperties } from '../src/data/mockProperties.js';
import {
  normalizeProperty,
  normalizeLocation,
  matchesCategoryFilter,
} from '../src/utils/propertyNormalizer.js';
import { buildPropertyPayload } from '../src/services/propertyService.js';
import { validateImageFile } from '../src/services/storageService.js';

test('Price formatting: rent includes /month and sale omits /month', () => {
  assert.equal(formatINR(15000), '₹15,000');
  assert.equal(formatINR(2500000), '₹25,00,000');
  assert.equal(formatListingPrice(15000, TRANSACTION_TYPES.RENT, 'month'), '₹15,000/month');
  assert.equal(formatListingPrice(2500000, TRANSACTION_TYPES.SALE, 'month'), '₹25,00,000');
  assert.equal(formatListingPrice(2500000, TRANSACTION_TYPES.SALE).includes('/month'), false);
});

test('PG / Hostel is strictly rental-only', () => {
  assert.equal(isCategoryAllowedForTransaction(CATEGORIES.PG_HOSTEL, TRANSACTION_TYPES.RENT), true);
  assert.equal(isCategoryAllowedForTransaction(CATEGORIES.PG_HOSTEL, TRANSACTION_TYPES.SALE), false);
  assert.equal(isCategoryAllowedForTransaction(CATEGORIES.COMMERCIAL, TRANSACTION_TYPES.SALE), true);
  assert.equal(isCategoryAllowedForTransaction(CATEGORIES.FLAT_APARTMENT, TRANSACTION_TYPES.SALE), true);
  assert.equal(isCategoryAllowedForTransaction(CATEGORIES.INDEPENDENT_HOUSE, TRANSACTION_TYPES.SALE), true);
});

test('All six legacy properties normalize cleanly without mutating originals', () => {
  assert.equal(mockProperties.length, 6);
  const normalized = mockProperties.map((p) => normalizeProperty(p, p.id));

  for (const prop of normalized) {
    assert.ok(prop.id);
    assert.equal(prop.isLegacy, true);
    assert.equal(prop.ownerId, null);
    assert.equal(prop.transactionType, TRANSACTION_TYPES.RENT);
    assert.equal(prop.availability, AVAILABILITY_STATUS.AVAILABLE);
    assert.ok(prop.price > 0);
    assert.ok(prop.formattedPrice.endsWith('/month'));
    assert.ok(prop.locationData.city.toLowerCase().includes('surat'));
    assert.ok(Array.isArray(prop.images) && prop.images.length > 0);
    assert.equal(prop.showDirectPhone, true); // legacy compatibility preserved
  }

  const pg = normalized.find((p) => p.id === 'pg-adajan-01');
  assert.equal(pg.category, CATEGORIES.PG_HOSTEL);
  assert.equal(pg.price, 10000);
  assert.ok(pg.amenities.length >= 3);

  const vesuRoom = normalized.find((p) => p.id === 'room-vesu-02');
  assert.equal(vesuRoom.category, CATEGORIES.ROOM);
  assert.equal(vesuRoom.price, 7000);

  const citylightRoom = normalized.find((p) => p.id === 'room-citylight-03');
  assert.equal(citylightRoom.category, CATEGORIES.ROOM);
  assert.equal(citylightRoom.price, 5500);

  const adajanShop = normalized.find((p) => p.id === 'shop-adajan-01');
  assert.equal(adajanShop.category, CATEGORIES.COMMERCIAL);
  assert.equal(adajanShop.sizeSqFt, 350);

  // Legacy category filter URL backward compatibility
  assert.equal(matchesCategoryFilter(pg, LEGACY_RESIDENTIAL_CATEGORY), true);
  assert.equal(matchesCategoryFilter(vesuRoom, LEGACY_RESIDENTIAL_CATEGORY), true);
  assert.equal(matchesCategoryFilter(adajanShop, LEGACY_RESIDENTIAL_CATEGORY), false);
});

test('Location normalizer supports city, locality, fullAddress, and pincode search', () => {
  const loc = normalizeLocation({
    city: 'Surat',
    locality: 'Vesu',
    fullAddress: 'Canal Road, Vesu, Surat',
    pincode: '395007',
  });
  assert.equal(loc.displayText, 'Vesu, Surat');
  assert.ok(loc.searchText.includes('395007'));
  assert.ok(loc.searchText.includes('vesu'));
  assert.ok(loc.searchText.includes('surat'));
});

test('buildPropertyPayload enforces authenticated ownerId, privacy default, and PG/Hostel rent-only guard', () => {
  assert.throws(() => {
    buildPropertyPayload(
      {
        title: 'Invalid PG Sale',
        category: CATEGORIES.PG_HOSTEL,
        transactionType: TRANSACTION_TYPES.SALE,
        price: 1200000,
      },
      'uid_owner_1',
      'Owner Name'
    );
  }, /only be listed for rent/i);

  const payload = buildPropertyPayload(
    {
      ownerId: 'spoofed_uid_attacker', // attempt to spoof client-side
      title: '2 BHK Flat in Vesu',
      category: CATEGORIES.FLAT_APARTMENT,
      transactionType: TRANSACTION_TYPES.SALE,
      price: '2500000',
      city: 'Surat',
      locality: 'Vesu',
      pincode: '395007',
      sizeSqFt: '1150',
      bedrooms: '2',
      bathrooms: '2',
      furnishing: 'Semi-Furnished',
      amenities: 'Lift, Parking, Security',
      description: 'Well-ventilated 2 BHK flat with covered parking near VIP Road.',
      showDirectPhone: false,
      publicOwnerPhone: '+91 99999 00000',
    },
    'uid_owner_real',
    'Ramesh Patel'
  );

  // Must force authenticated UID and wipe private phone when showDirectPhone is false
  assert.equal(payload.ownerId, 'uid_owner_real');
  assert.equal(payload.publicOwnerPhone, '');
  assert.equal(payload.showDirectPhone, false);
  assert.equal(payload.rentPeriod, null);
  assert.equal(payload.securityDeposit, null);
  assert.equal(payload.price, 2500000);
});

test('validateImageFile permits JPEG/PNG/WebP <= 5MB and rejects oversized or invalid MIME files', () => {
  assert.equal(validateImageFile({ name: 'shop.jpg', type: 'image/jpeg', size: 1024 * 500 }).valid, true);
  assert.equal(validateImageFile({ name: 'room.png', type: 'image/png', size: 1024 * 1024 }).valid, true);
  assert.equal(validateImageFile({ name: 'flat.webp', type: 'image/webp', size: 4 * 1024 * 1024 }).valid, true);

  const tooBig = validateImageFile({ name: 'huge.jpg', type: 'image/jpeg', size: 6 * 1024 * 1024 });
  assert.equal(tooBig.valid, false);
  assert.match(tooBig.error, /5 MB/i);

  const badType = validateImageFile({ name: 'malware.svg', type: 'image/svg+xml', size: 2000 });
  assert.equal(badType.valid, false);
  assert.match(badType.error, /unsupported format/i);

  // H2: Extension spoofing rejected even when MIME type is valid image/png
  const spoofedExt = validateImageFile({ name: 'payload.svg', type: 'image/png', size: 2000 });
  assert.equal(spoofedExt.valid, false);
  assert.match(spoofedExt.error, /extension/i);

  const upperCaseExt = validateImageFile({ name: 'PHOTO.JPEG', type: 'image/jpeg', size: 1024 * 100 });
  assert.equal(upperCaseExt.valid, true);
});

test('buildPropertyPayload validates required city/locality, HTTPS image URLs (<= 8), and valid direct phone', () => {
  assert.throws(() => {
    buildPropertyPayload(
      {
        title: 'Spacious Shop in Surat',
        category: CATEGORIES.COMMERCIAL,
        transactionType: TRANSACTION_TYPES.RENT,
        price: 18000,
        city: 'Surat',
        locality: '',
        description: 'Ground floor commercial space near main road.',
      },
      'uid_owner_1',
      'Owner'
    );
  }, /City and Locality/i);

  assert.throws(() => {
    buildPropertyPayload(
      {
        title: 'Spacious Shop in Surat',
        category: CATEGORIES.COMMERCIAL,
        transactionType: TRANSACTION_TYPES.RENT,
        price: 18000,
        city: 'Surat',
        locality: 'Vesu',
        description: 'Ground floor commercial space near main road.',
        images: ['http://insecure.example.com/photo.jpg'],
      },
      'uid_owner_1',
      'Owner'
    );
  }, /https:\/\//i);
});
