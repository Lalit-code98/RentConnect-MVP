import React from 'react';
import { Link } from 'react-router-dom';
import {
  CATEGORIES,
  TRANSACTION_TYPES,
  AVAILABILITY_STATUS,
  formatINR,
} from '../constants/propertyConstants';
import { useLanguage } from '../context/LanguageContext';
import {
  getAvailabilityLabel,
  getCategoryLabel,
  getFurnishingLabel,
  getTransactionLabel,
} from '../utils/languageUtils';
import './PropertyCard.css';

function PropertyCard({
  property,
  onContactClick,
  isFavorite = false,
  onToggleFavorite,
  favoriteBusy = false,
}) {
  const { t } = useLanguage();
  const {
    id,
    title,
    category,
    transactionType = TRANSACTION_TYPES.RENT,
    price,
    rent,
    location,
    description,
    image,
    images,
    sizeSqFt,
    bedrooms,
    bathrooms,
    furnishing,
    roomType,
    amenities = [],
    details,
    availability = AVAILABILITY_STATUS.AVAILABLE,
    publicOwnerName,
    ownerName,
    showDirectPhone,
    directPhone,
  } = property;

  const numericPrice = price ?? rent ?? 0;
  const isSale = transactionType === TRANSACTION_TYPES.SALE;
  const isCommercial = category === CATEGORIES.COMMERCIAL;
  const isRoomOrPg = category === CATEGORIES.ROOM || category === CATEGORIES.PG_HOSTEL;
  const isUnavailable = availability === AVAILABILITY_STATUS.UNAVAILABLE;

  const fallbackImg = isCommercial ? '/images/shop-placeholder.svg' : '/images/room-placeholder.svg';
  const displayImage = image || (images && images[0]) || fallbackImg;
  const displayName = publicOwnerName || ownerName || t('common.ownerFallback');
  const categoryLabel = getCategoryLabel(category, t);
  const transactionLabel = getTransactionLabel(transactionType, t);
  const furnishingLabel = getFurnishingLabel(furnishing, t);
  const amenitiesText =
    Array.isArray(amenities) && amenities.length > 0
      ? amenities.join(', ')
      : details?.amenities || '';

  return (
    <article className={`property-card ${isUnavailable ? 'card-unavailable' : ''}`} id={`card-${id}`}>
      {/* Property Image & Top Overlays */}
      <div className="card-media">
        <img
          src={displayImage}
          alt={title}
          className="property-image"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = fallbackImg;
          }}
        />

        <div className="card-top-badges">
          <span className={`category-tag ${isCommercial ? 'tag-commercial' : 'tag-residential'}`}>
            {categoryLabel}
          </span>
          <span className={`tx-tag ${isSale ? 'tx-sale' : 'tx-rent'}`}>
            {transactionLabel}
          </span>
        </div>

        {/* Favorite Button */}
        {onToggleFavorite && (
          <button
            type="button"
            className={`favorite-heart-btn ${isFavorite ? 'is-favorited' : ''}`}
            onClick={() => onToggleFavorite(property)}
            disabled={favoriteBusy}
            aria-label={isFavorite ? t('card.removeFavoriteAria') : t('card.saveFavoriteAria')}
            title={isFavorite ? t('card.savedInFavoritesTitle') : t('card.savePropertyTitle')}
            id={`fav-btn-${id}`}
          >
            {isFavorite ? '♥' : '♡'}
          </button>
        )}

        {isUnavailable && (
          <span className="availability-overlay-badge">
            {getAvailabilityLabel(AVAILABILITY_STATUS.UNAVAILABLE, t)}
          </span>
        )}

        {/* INR Price Badge (strictly omits /month for sale listings) */}
        <div className="rent-badge" dir="ltr">
          {formatINR(numericPrice)}
          {!isSale && <small>/{t('common.perMonthShort')}</small>}
        </div>
      </div>

      <div className="card-content">
        <h3 className="property-title" title={title}>
          <Link to={`/property/${id}`}>{title}</Link>
        </h3>

        <p className="property-location">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>{location}</span>
        </p>

        {/* Category-Specific Specifications */}
        <div className="property-specs-container">
          {isCommercial ? (
            <div className="spec-item commercial-spec">
              <span className="spec-label">{t('card.shopSizeLabel')}</span>
              <strong className="spec-value highlight-spec">
                📐 {sizeSqFt ? `${sizeSqFt} ${t('common.sqFt')}` : details?.area || t('common.notAvailableShort')}
              </strong>
              {furnishing && <span className="spec-sub">({furnishingLabel})</span>}
            </div>
          ) : isRoomOrPg ? (
            <div className="residential-specs">
              <div className="spec-item">
                <span className="spec-label">{t('card.roomTypeLabel')}</span>
                <strong className="spec-value">🛏️ {roomType || details?.roomType || categoryLabel}</strong>
              </div>
              {amenitiesText && (
                <div className="spec-item facilities-spec">
                  <span className="spec-label">{t('card.facilitiesLabel')}</span>
                  <span className="spec-facilities-text" title={amenitiesText}>
                    ✨ {amenitiesText}
                  </span>
                </div>
              )}
            </div>
          ) : (
            /* Flat / Apartment or Independent House */
            <div className="residential-specs">
              <div className="spec-item">
                {bedrooms != null && (
                  <strong className="spec-value">🛏️ {bedrooms} {t('common.bhk')}</strong>
                )}
                {bathrooms != null && (
                  <span className="spec-sub">• {t('card.bathroomsCount', { count: bathrooms })}</span>
                )}
                {sizeSqFt && (
                  <span className="spec-sub">• {sizeSqFt} {t('common.sqFt')}</span>
                )}
                {!bedrooms && !sizeSqFt && furnishing && (
                  <strong className="spec-value">🛋️ {furnishingLabel}</strong>
                )}
              </div>
              {amenitiesText && (
                <div className="spec-item facilities-spec">
                  <span className="spec-label">{t('card.amenitiesLabel')}</span>
                  <span className="spec-facilities-text" title={amenitiesText}>
                    ✨ {amenitiesText}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <p className="property-description" title={description}>
          {description}
        </p>

        <div className="card-owner-snippet">
          <span className="owner-label">{t('card.ownerLabel')}</span>
          <span className="owner-name-text">{displayName}</span>
          {showDirectPhone && directPhone ? (
            <a
              href={`tel:${directPhone.replace(/\s+/g, '')}`}
              className="owner-call-link"
              dir="ltr"
              title={t('card.callOwnerTitle')}
            >
              📞 {directPhone}
            </a>
          ) : (
            <span className="owner-private-badge">{t('card.contactViaRequest')}</span>
          )}
        </div>

        <div className="card-actions-wrapper">
          <Link to={`/property/${id}`} className="view-details-btn">
            {t('card.viewDetails')}
            <svg className="rtl-flip-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </Link>

          {onContactClick && (
            <button
              type="button"
              className="quick-contact-btn"
              onClick={() => onContactClick(property)}
              title={t('card.contactTitle')}
            >
              {t('card.contactBtn')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default PropertyCard;
