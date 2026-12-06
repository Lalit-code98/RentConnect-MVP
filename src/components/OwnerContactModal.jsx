import React from 'react';
import { Link } from 'react-router-dom';
import {
  CATEGORIES,
  TRANSACTION_TYPES,
  formatINR,
} from '../constants/propertyConstants';
import { useLanguage } from '../context/LanguageContext';
import {
  getCategoryLabel,
  getFurnishingLabel,
  getTransactionLabel,
} from '../utils/languageUtils';
import './OwnerContactModal.css';

function OwnerContactModal({ property, onClose }) {
  const { t } = useLanguage();
  if (!property) return null;

  const {
    id,
    title,
    price,
    rent,
    transactionType = TRANSACTION_TYPES.RENT,
    location,
    category,
    sizeSqFt,
    roomType,
    furnishing,
    floor,
    suitableFor,
    amenities = [],
    details,
    publicOwnerName,
    ownerName,
    showDirectPhone,
    directPhone,
    directEmail,
  } = property;

  const numericPrice = price ?? rent ?? 0;
  const isSale = transactionType === TRANSACTION_TYPES.SALE;
  const displayName = publicOwnerName || ownerName || t('common.ownerFallback');
  const categoryLabel = getCategoryLabel(category, t);
  const transactionLabel = getTransactionLabel(transactionType, t);
  const isShop = category === CATEGORIES.COMMERCIAL;
  const amenitiesStr =
    Array.isArray(amenities) && amenities.length > 0
      ? amenities.join(', ')
      : details?.amenities || '';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className={`modal-category-badge ${isShop ? 'badge-commercial' : 'badge-room'}`}>
              {categoryLabel} • {transactionLabel}
            </span>
            <h3 className="modal-property-title">{title}</h3>
            <p className="modal-property-location">📍 {location}</p>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label={t('contactModal.closeModalAria')}>
            &times;
          </button>
        </div>

        <div className="modal-price-box">
          <span className="price-label">{isSale ? t('details.askingSalePrice') : t('details.monthlyRent')}</span>
          <span className="price-value ltr-isolate" dir="ltr">
            {formatINR(numericPrice)}
            {!isSale && <small> / {t('common.perMonthShort')}</small>}
          </span>
        </div>

        <div className="modal-details-summary">
          {(sizeSqFt || details?.area) && (
            <span className="modal-spec-item">
              📐 {t('contactModal.areaLabel')} <strong>{sizeSqFt ? `${sizeSqFt} ${t('common.sqFt')}` : details.area}</strong>
            </span>
          )}
          {(roomType || details?.roomType) && (
            <span className="modal-spec-item">
              🛏️ {t('contactModal.typeLabel')} <strong>{roomType || details.roomType}</strong>
            </span>
          )}
          {furnishing && (
            <span className="modal-spec-item">
              🛋️ {t('contactModal.furnishingLabel')} <strong>{getFurnishingLabel(furnishing, t)}</strong>
            </span>
          )}
          {floor && (
            <span className="modal-spec-item">
              🏢 {t('contactModal.floorLabel')} <strong>{floor}</strong>
            </span>
          )}
          {suitableFor && (
            <span className="modal-spec-item">
              🎯 {t('contactModal.suitableLabel')} <strong>{suitableFor}</strong>
            </span>
          )}
          {amenitiesStr && (
            <span className="modal-spec-item">
              ✨ {t('contactModal.amenitiesLabel')} <strong>{amenitiesStr}</strong>
            </span>
          )}
        </div>

        <div className="owner-profile-card">
          <div className="owner-avatar">{displayName.charAt(0).toUpperCase()}</div>
          <div className="owner-info">
            <span className="owner-role">{t('contactModal.ownerRole')}</span>
            <h4 className="owner-name">{displayName}</h4>
          </div>
        </div>

        <div className="contact-actions">
          {showDirectPhone && directPhone ? (
            <>
              <a
                href={`tel:${directPhone.replace(/[^0-9+]/g, '')}`}
                className="contact-btn phone-btn"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <span dir="ltr">{t('contactModal.callOwnerBtn', { phone: directPhone })}</span>
              </a>

              {directEmail && (
                <a
                  href={`mailto:${directEmail}?subject=${encodeURIComponent(`${t('contactModal.emailSubjectPrefix')} ${title}`)}`}
                  className="contact-btn email-btn"
                >
                  {t('contactModal.emailOwnerBtn')}
                </a>
              )}
            </>
          ) : (
            <div style={{ textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              <p style={{ marginBottom: '0.75rem' }}>
                {t('contactModal.privatePhoneNotice')}
              </p>
              <Link
                to={`/property/${id}`}
                className="contact-btn phone-btn"
                onClick={onClose}
              >
                {t('contactModal.openListingBookBtn')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default OwnerContactModal;
