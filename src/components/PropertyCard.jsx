import React from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, AVAILABILITY_STATUS } from '../constants/propertyConstants';
import { normalizeProperty } from '../utils/propertyNormalizer';
import { useLanguage } from '../context/LanguageContext';
import {
  getCategoryLabel,
  getTransactionLabel,
  getAvailabilityLabel,
  getFurnishingLabel,
  formatLocalizedListingPrice,
} from '../utils/languageUtils';
import {
  HeartIcon,
  MapPinIcon,
  MaximizeIcon,
  BedIcon,
  BathIcon,
  SofaIcon,
  PhoneIcon,
  ArrowRightIcon,
} from './Icons';
import './PropertyCard.css';

function PropertyCard({
  property,
  onContactClick,
  isSaved = false,
  onToggleSave,
}) {
  const { t } = useLanguage();
  const normalized = normalizeProperty(property);
  if (!normalized) return null;

  const {
    id,
    title,
    category,
    transactionType,
    price,
    rentPeriod,
    availability,
    location,
    image,
    sizeSqFt,
    bedrooms,
    bathrooms,
    furnishing,
    roomType,
    suitableFor,
    amenities,
    publicOwnerName,
    showDirectPhone,
  } = normalized;

  const isCommercial = category === CATEGORIES.COMMERCIAL;
  const fallbackImage = isCommercial
    ? '/images/shop-placeholder.svg'
    : '/images/room-placeholder.svg';
  const primaryImage = image || fallbackImage;

  const isUnavailable = availability === AVAILABILITY_STATUS.UNAVAILABLE;
  const transactionLabel = getTransactionLabel(transactionType, t);
  const categoryLabel = getCategoryLabel(category, t);

  return (
    <article id={`card-${id}`} className={`property-card${isUnavailable ? ' unavailable-card' : ''}`}>
      <div className="card-media-frame">
        <Link to={`/property/${id}`} className="card-media-link" aria-label={title}>
          <img
            src={primaryImage}
            alt={title}
            className="card-image"
            loading="lazy"
            onError={(e) => {
              if (e.currentTarget.src !== fallbackImage) {
                e.currentTarget.src = fallbackImage;
              }
            }}
          />
        </Link>

        {isUnavailable && (
          <span className="card-status-strip">
            {getAvailabilityLabel(availability, t)}
          </span>
        )}

        {onToggleSave && (
          <button
            id={`fav-btn-${id}`}
            type="button"
            className={`card-fav-btn${isSaved ? ' saved' : ''}`}
            aria-label={isSaved ? t('card.removeFavoriteAria') : t('card.saveFavoriteAria')}
            title={isSaved ? t('card.savedInFavoritesTitle') : t('card.savePropertyTitle')}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleSave(id);
            }}
          >
            <HeartIcon filled={isSaved} size={17} />
          </button>
        )}
      </div>

      <div className="card-content">
        <div className="card-eyebrow-row">
          <span className="card-eyebrow-tx">{transactionLabel}</span>
          <span className="card-eyebrow-dot" aria-hidden="true">·</span>
          <span className="card-eyebrow-cat">{categoryLabel}</span>
        </div>

        <h3 className="card-title">
          <Link to={`/property/${id}`}>{title}</Link>
        </h3>

        <p className="card-location">
          <MapPinIcon size={14} className="card-loc-icon" />
          <span>{location}</span>
        </p>

        <div className="card-specs-strip">
          {sizeSqFt ? (
            <span className="card-spec-chip">
              <MaximizeIcon size={13} />
              <span className="tabular-nums">{sizeSqFt}</span> {t('common.sqFt')}
            </span>
          ) : null}

          {!isCommercial && bedrooms ? (
            <span className="card-spec-chip">
              <BedIcon size={13} />
              <span className="tabular-nums">{bedrooms}</span> {t('common.bhk')}
            </span>
          ) : null}

          {!isCommercial && !bedrooms && roomType ? (
            <span className="card-spec-chip">
              <BedIcon size={13} />
              <span>{roomType}</span>
            </span>
          ) : null}

          {bathrooms ? (
            <span className="card-spec-chip">
              <BathIcon size={13} />
              <span className="tabular-nums">{bathrooms}</span> {t('common.bathShort')}
            </span>
          ) : null}

          {furnishing ? (
            <span className="card-spec-chip">
              <SofaIcon size={13} />
              <span>{getFurnishingLabel(furnishing, t)}</span>
            </span>
          ) : null}

          {isCommercial && suitableFor && !bathrooms && (
            <span className="card-spec-chip card-spec-truncate">
              <span>{suitableFor}</span>
            </span>
          )}
        </div>

        {amenities.length > 0 && (
          <p className="card-amenities-line">
            {amenities.slice(0, 3).join(' · ')}
            {amenities.length > 3 ? ` +${amenities.length - 3}` : ''}
          </p>
        )}

        <div className="card-footer-divider" />

        <div className="card-price-row">
          <span className="card-price tabular-nums ltr-isolate">
            {formatLocalizedListingPrice(price, transactionType, rentPeriod, t)}
          </span>
          <span className="card-owner-caption">
            {t('card.ownerLabel')} <strong>{publicOwnerName}</strong>
          </span>
        </div>

        <div className="card-actions-row">
          <Link to={`/property/${id}`} className="ee-btn ee-btn-primary card-view-btn">
            <span>{t('card.viewDetails')}</span>
            <ArrowRightIcon size={15} />
          </Link>

          {onContactClick && (
            <button
              type="button"
              className="ee-btn ee-btn-secondary card-contact-btn"
              onClick={() => onContactClick(property)}
              title={showDirectPhone ? t('card.callOwnerTitle') : t('card.contactTitle')}
            >
              <PhoneIcon size={15} />
              <span>{t('card.contactBtn')}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default PropertyCard;
