import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES } from '../constants/propertyConstants';
import { normalizeProperty } from '../utils/propertyNormalizer';
import { useLanguage } from '../context/LanguageContext';
import {
  getCategoryLabel,
  getTransactionLabel,
  getFurnishingLabel,
  formatLocalizedListingPrice,
} from '../utils/languageUtils';
import { CloseIcon, MapPinIcon, PhoneIcon, LockIcon } from './Icons';
import './OwnerContactModal.css';

function OwnerContactModal({ property, onClose }) {
  const { t } = useLanguage();

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  if (!property) return null;

  const normalized = normalizeProperty(property);
  if (!normalized) return null;

  const {
    id,
    title,
    category,
    transactionType,
    price,
    rentPeriod,
    location,
    sizeSqFt,
    roomType,
    furnishing,
    floor,
    suitableFor,
    amenities,
    publicOwnerName,
    showDirectPhone,
    directPhone,
    directEmail,
  } = normalized;

  const isCommercial = category === CATEGORIES.COMMERCIAL;
  const normalizedPhone = directPhone ? directPhone.replace(/[^0-9+]/g, '') : '';

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-content owner-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label={t('contactModal.closeModalAria')}
        >
          <CloseIcon size={18} />
        </button>

        <div className="modal-header">
          <span className="modal-badge">{t('contactModal.badge')}</span>
          <h2 className="editorial-heading">
            {showDirectPhone ? t('contactModal.directTitle') : t('contactModal.verifiedTitle')}
          </h2>
          <p className="modal-subtitle">
            {showDirectPhone
              ? t('contactModal.directDesc')
              : isCommercial
              ? t('contactModal.bookVisitInstead')
              : t('contactModal.privateDesc')}
          </p>
        </div>

        <div className="modal-property-card">
          <div className="modal-prop-title-row">
            <h4>{title}</h4>
            <span className="modal-tx-tag">
              {getTransactionLabel(transactionType, t)} · {getCategoryLabel(category, t)}
            </span>
          </div>
          <p className="modal-prop-location">
            <MapPinIcon size={14} />
            <span>{location}</span>
          </p>

          <div className="modal-price-banner tabular-nums ltr-isolate">
            {formatLocalizedListingPrice(price, transactionType, rentPeriod, t)}
          </div>

          <div className="modal-details-grid">
            {sizeSqFt ? (
              <div>
                <span>{t('contactModal.areaLabel')}</span>
                <strong className="tabular-nums">
                  {sizeSqFt} {t('common.sqFt')}
                </strong>
              </div>
            ) : null}
            {roomType && (
              <div>
                <span>{t('contactModal.typeLabel')}</span>
                <strong>{roomType}</strong>
              </div>
            )}
            {furnishing && (
              <div>
                <span>{t('contactModal.furnishingLabel')}</span>
                <strong>{getFurnishingLabel(furnishing, t)}</strong>
              </div>
            )}
            {floor && (
              <div>
                <span>{t('contactModal.floorLabel')}</span>
                <strong>{floor}</strong>
              </div>
            )}
            {suitableFor && (
              <div>
                <span>{t('contactModal.suitableLabel')}</span>
                <strong>{suitableFor}</strong>
              </div>
            )}
            {amenities.length > 0 && (
              <div className="full-width">
                <span>{t('contactModal.amenitiesLabel')}</span>
                <strong>{amenities.slice(0, 4).join(', ')}</strong>
              </div>
            )}
          </div>
        </div>

        <div className="modal-owner-box">
          <div className="owner-avatar-placeholder" aria-hidden="true">
            {publicOwnerName ? publicOwnerName.charAt(0).toUpperCase() : 'O'}
          </div>
          <div>
            <h3>{publicOwnerName || t('common.ownerFallback')}</h3>
            <p className="owner-role-text">{t('contactModal.ownerRole')}</p>
            {showDirectPhone && directPhone && (
              <p className="owner-phone-highlight tabular-nums ltr-isolate">{directPhone}</p>
            )}
          </div>
        </div>

        {showDirectPhone && directPhone ? (
          <div className="modal-actions-stack">
            <a href={`tel:${normalizedPhone}`} className="ee-btn ee-btn-primary">
              <PhoneIcon size={16} />
              <span>{t('contactModal.callOwnerBtn')}</span>
            </a>

            {directEmail && (
              <a
                href={`mailto:${directEmail}?subject=${encodeURIComponent(
                  `${t('contactModal.emailSubjectPrefix')} ${title}`
                )}`}
                className="ee-btn ee-btn-secondary"
              >
                {t('contactModal.emailOwnerBtn')}
              </a>
            )}
          </div>
        ) : (
          <div className="modal-private-contact">
            <div className="private-notice-row">
              <LockIcon size={15} />
              <p>{t('contactModal.privatePhoneNotice')}</p>
            </div>
            <Link
              to={`/property/${id}`}
              className="ee-btn ee-btn-primary"
              onClick={onClose}
            >
              {t('contactModal.openListingBookBtn')}
            </Link>
          </div>
        )}

        <button type="button" className="ee-btn ee-btn-ghost modal-dismiss-btn" onClick={onClose}>
          {t('contactModal.closeBtn')}
        </button>
      </div>
    </div>
  );
}

export default OwnerContactModal;
