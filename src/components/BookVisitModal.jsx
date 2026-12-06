import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  TRANSACTION_TYPES,
  formatListingPrice,
} from '../constants/propertyConstants';
import { useLanguage } from '../context/LanguageContext';
import {
  formatLocalizedListingPrice,
  getVisitSlotLabel,
} from '../utils/languageUtils';
import {
  VISIT_TIME_SLOTS,
  createVisitRequest,
  saveVisitDraft,
  loadVisitDraft,
  getLocalDateString,
  computeVisitDate,
  isVisitSlotInPast,
  isValidPhoneNumber,
} from '../services/visitService';
import './BookVisitModal.css';

function BookVisitModalContent({ property, onClose, user, profile, isAuthenticated }) {
  const routerLocation = useLocation();
  const { t } = useLanguage();

  // Initialize fields from any offline draft or loaded profile (unmounts cleanly when closed/switched)
  const [initialDraft] = useState(() => loadVisitDraft(property.id));
  const [fullName, setFullName] = useState(
    () => initialDraft?.fullName || profile?.fullName || user?.displayName || ''
  );
  const [phoneNumber, setPhoneNumber] = useState(
    () => initialDraft?.phoneNumber || profile?.phoneNumber || ''
  );
  const [visitDate, setVisitDate] = useState(() => initialDraft?.visitDate || '');
  const [visitTime, setVisitTime] = useState(() => initialDraft?.visitTime || '');
  const [message, setMessage] = useState(() => initialDraft?.message || '');

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);

  // Persist offline draft as user types (strictly draft recovery, never fake submission)
  useEffect(() => {
    if (!property?.id || isSubmitted) return;
    if (fullName || phoneNumber || visitDate || visitTime || message) {
      saveVisitDraft(property.id, {
        fullName,
        phoneNumber,
        visitDate,
        visitTime,
        message,
      });
    }
  }, [property?.id, isSubmitted, fullName, phoneNumber, visitDate, visitTime, message]);

  const {
    title,
    location,
    price,
    rent,
    transactionType = TRANSACTION_TYPES.RENT,
    rentPeriod = 'month',
    publicOwnerName,
    ownerName,
    owner,
    isLegacy,
  } = property;

  const numericPrice = price ?? rent ?? 0;
  const isSale = transactionType === TRANSACTION_TYPES.SALE;
  const displayName = publicOwnerName || ownerName || (owner && owner.name) || t('common.ownerFallback');
  const todayStr = getLocalDateString();
  const isOwnListing = Boolean(user?.uid && property?.ownerId && property.ownerId === user.uid);

  const validateForm = () => {
    const newErrors = {};

    if (!fullName.trim()) {
      newErrors.fullName = t('booking.errFullNameRequired');
    } else if (fullName.trim().length < 2) {
      newErrors.fullName = t('booking.errFullNameMin');
    }

    if (!phoneNumber.trim()) {
      newErrors.phoneNumber = t('booking.errPhoneRequired');
    } else if (!isValidPhoneNumber(phoneNumber)) {
      newErrors.phoneNumber = t('booking.errPhoneInvalid');
    }

    if (!visitDate) {
      newErrors.visitDate = t('booking.errDateRequired');
    } else if (visitDate < todayStr) {
      newErrors.visitDate = t('booking.errDatePast');
    }

    if (!visitTime) {
      newErrors.visitTime = t('booking.errTimeRequired');
    } else if (visitDate && visitDate >= todayStr) {
      const visitObj = computeVisitDate(visitDate, visitTime);
      if (!visitObj) {
        newErrors.visitTime = t('booking.errTimeInvalid');
      } else if (visitObj.getTime() < Date.now()) {
        newErrors.visitTime = t('booking.errTimePassed');
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!isAuthenticated || !user?.uid) {
      setSubmitError(t('booking.errLoginRequired'));
      return;
    }

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    try {
      // Strictly wait for Firestore confirmation before showing success screen
      const savedRecord = await createVisitRequest({
        property,
        requesterUid: user.uid,
        requesterName: fullName,
        requesterPhone: phoneNumber,
        visitDate,
        visitTime,
        message,
      });

      setSubmittedData(savedRecord);
      setIsSubmitted(true);
    } catch (err) {
      setSubmitError(err.message || t('booking.errSaveFallback'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setIsSubmitted(false);
    setSubmittedData(null);
    setSubmitError('');
    setErrors({});
    setVisitDate('');
    setVisitTime('');
    setMessage('');
    onClose();
  };

  return (
    <div className="booking-modal-backdrop" onClick={handleClose}>
      <div
        className="booking-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
      >
        <button
          type="button"
          className="modal-close-btn"
          onClick={handleClose}
          aria-label={t('booking.closeAria')}
        >
          &times;
        </button>

        {!isAuthenticated ? (
          <div className="confirmation-screen" style={{ paddingTop: '0.5rem' }}>
            <span className="booking-badge">{t('booking.accountRequiredBadge')}</span>
            <h2 id="booking-modal-title" className="booking-modal-title">
              {t('booking.signInToBookTitle')}
            </h2>
            <p className="booking-modal-subtitle">
              {t('booking.signInToBookSubtitle')}
            </p>

            <div className="property-summary-banner" style={{ width: '100%' }}>
              <div className="summary-col">
                <span className="summary-label">{t('booking.propertyLabel')}</span>
                <strong className="summary-value">{title}</strong>
              </div>
              <div className="summary-col">
                <span className="summary-label">{isSale ? t('booking.priceLabel') : t('booking.monthlyRentLabel')}</span>
                <span className="summary-price" dir="ltr">
                  {formatLocalizedListingPrice(numericPrice, transactionType, rentPeriod, t) ||
                    formatListingPrice(numericPrice, transactionType, rentPeriod)}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', width: '100%', flexWrap: 'wrap' }}>
              <Link
                to="/login"
                state={{ from: routerLocation }}
                className="submit-booking-btn"
                style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}
              >
                {t('booking.logInBtn')}
              </Link>
              <Link
                to="/signup"
                state={{ from: routerLocation }}
                className="return-details-btn"
                style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}
              >
                {t('booking.createAccountBtn')}
              </Link>
            </div>
          </div>
        ) : isOwnListing ? (
          <div className="confirmation-screen" style={{ paddingTop: '0.5rem' }} id="own-listing-booking-guard">
            <span className="booking-badge">{t('booking.ownPropertyBadge')}</span>
            <h2 id="booking-modal-title" className="booking-modal-title">
              {t('booking.ownListingTitle')}
            </h2>
            <p className="booking-modal-subtitle">
              {t('booking.ownListingSubtitle')}
            </p>
            <div className="confirmation-actions" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Link to={`/dashboard/edit/${property.id}`} className="submit-booking-btn" style={{ textDecoration: 'none' }} onClick={handleClose}>
                {t('booking.editListingBtn')}
              </Link>
              <button type="button" className="return-details-btn" onClick={handleClose}>
                {t('common.close')}
              </button>
            </div>
          </div>
        ) : !isSubmitted ? (
          <>
            <div className="modal-header-section">
              <span className="booking-badge">{t('booking.scheduleBadge')}</span>
              <h2 id="booking-modal-title" className="booking-modal-title">{t('booking.bookVisitTitle')}</h2>
              <p className="booking-modal-subtitle">
                {t('booking.bookVisitSubtitle')}
              </p>
            </div>

            <div className="property-summary-banner">
              <div className="summary-col">
                <span className="summary-label">{t('booking.propertyLabel')}</span>
                <strong className="summary-value" title={title}>{title}</strong>
              </div>
              <div className="summary-col">
                <span className="summary-label">{t('booking.locationLabel')}</span>
                <span className="summary-value">📍 {location}</span>
              </div>
              <div className="summary-col">
                <span className="summary-label">{isSale ? t('booking.askingPriceLabel') : t('booking.monthlyRentLabel')}</span>
                <span className="summary-price" dir="ltr">
                  {formatLocalizedListingPrice(numericPrice, transactionType, rentPeriod, t)}
                </span>
              </div>
              <div className="summary-col">
                <span className="summary-label">{t('booking.ownerLabel')}</span>
                <span className="summary-value">👤 {displayName}</span>
              </div>
            </div>

            {submitError && (
              <div className="validation-error-box" style={{ marginBottom: '1rem' }} role="alert">
                <span>⚠️</span>
                <span>{submitError}</span>
              </div>
            )}

            {isLegacy && (
              <div className="storage-info-note" style={{ marginBottom: '1rem' }}>
                <span className="storage-icon">ℹ️</span>
                <p>
                  {t('booking.legacyNoteStart')} <strong>{t('booking.legacyNoteStrong')}</strong>
                  {t('booking.legacyNoteEnd')}
                </p>
              </div>
            )}

            <form className="booking-form" onSubmit={handleSubmit} noValidate>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="visitor-name">
                    {t('booking.fullNameLabel')} <span className="required-star">*</span>
                  </label>
                  <input
                    id="visitor-name"
                    type="text"
                    placeholder={t('booking.fullNamePlaceholder')}
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors({ ...errors, fullName: null });
                    }}
                    className={errors.fullName ? 'input-error' : ''}
                  />
                  {errors.fullName && <span className="field-error-msg">{errors.fullName}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="visitor-phone">
                    {t('booking.phoneLabel')} <span className="required-star">*</span>
                  </label>
                  <input
                    id="visitor-phone"
                    type="tel"
                    dir="ltr"
                    placeholder={t('booking.phonePlaceholder')}
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(e.target.value);
                      if (errors.phoneNumber) setErrors({ ...errors, phoneNumber: null });
                    }}
                    className={errors.phoneNumber ? 'input-error' : ''}
                  />
                  {errors.phoneNumber && <span className="field-error-msg">{errors.phoneNumber}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="visit-date">
                    {t('booking.visitDateLabel')} <span className="required-star">*</span>
                  </label>
                  <input
                    id="visit-date"
                    type="date"
                    min={todayStr}
                    value={visitDate}
                    onChange={(e) => {
                      setVisitDate(e.target.value);
                      if (errors.visitDate) setErrors({ ...errors, visitDate: null });
                    }}
                    className={errors.visitDate ? 'input-error' : ''}
                  />
                  {errors.visitDate && <span className="field-error-msg">{errors.visitDate}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="visit-time">
                    {t('booking.visitTimeLabel')} <span className="required-star">*</span>
                  </label>
                  <select
                    id="visit-time"
                    value={visitTime}
                    onChange={(e) => {
                      setVisitTime(e.target.value);
                      if (errors.visitTime) setErrors({ ...errors, visitTime: null });
                    }}
                    className={errors.visitTime ? 'input-error' : ''}
                  >
                    <option value="">{t('booking.selectTimeSlot')}</option>
                    {VISIT_TIME_SLOTS.map((slot) => {
                      const passed = visitDate === todayStr && isVisitSlotInPast(visitDate, slot.value);
                      const slotLabel = getVisitSlotLabel(slot.value, t);
                      return (
                        <option key={slot.value} value={slot.value} disabled={passed}>
                          {passed ? `${slotLabel} ${t('booking.slotPassedSuffix')}` : slotLabel}
                        </option>
                      );
                    })}
                  </select>
                  {errors.visitTime && <span className="field-error-msg">{errors.visitTime}</span>}
                </div>

                <div className="form-group full-width">
                  <label htmlFor="visit-message">
                    {t('booking.messageLabel')} <span className="optional-tag">{t('common.optionalTag')}</span>
                  </label>
                  <textarea
                    id="visit-message"
                    rows="3"
                    placeholder={t('booking.messagePlaceholder')}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="submit-booking-btn"
                  id="submit-visit-request-btn"
                  disabled={submitting}
                >
                  {submitting ? t('booking.submittingBtn') : t('booking.submitBtn')}
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="confirmation-screen" id="visit-confirmation-screen">
            <div className="success-icon-badge" aria-hidden="true">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>

            <h2 className="confirmation-heading">{t('booking.confirmHeading')}</h2>
            <p className="confirmation-subtext">
              {t('booking.confirmSubtextPrefix')} <strong>{t('enums.visitPending')}</strong>
              {t('booking.confirmSubtextMiddle')} <strong>{t('nav.visits')}</strong>
              {t('booking.confirmSubtextEnd')}
            </p>

            {submittedData && (
              <div className="confirmation-details-box">
                <div className="confirm-row">
                  <span className="confirm-label">{t('booking.propertyLabel')}</span>
                  <span className="confirm-value"><strong>{submittedData.propertyTitle}</strong></span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-label">{t('booking.locationLabel')}</span>
                  <span className="confirm-value">{submittedData.propertyLocation}</span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-label">{t('booking.visitScheduleLabel')}</span>
                  <span className="confirm-value highlight-schedule" dir="ltr">
                    📅 {submittedData.visitDate} ({getVisitSlotLabel(submittedData.visitTime, t)})
                  </span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-label">{t('booking.visitorLabel')}</span>
                  <span className="confirm-value">{submittedData.requesterName} • <span dir="ltr">{submittedData.requesterPhone}</span></span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-label">{t('booking.propertyOwnerLabel')}</span>
                  <span className="confirm-value">{submittedData.ownerName}</span>
                </div>
                {submittedData.message && (
                  <div className="confirm-row">
                    <span className="confirm-label">{t('booking.noteLabel')}</span>
                    <span className="confirm-value">"{submittedData.message}"</span>
                  </div>
                )}
              </div>
            )}

            <div className="confirmation-actions" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Link to="/my-visits" className="submit-booking-btn" style={{ textDecoration: 'none' }} onClick={handleClose}>
                {t('booking.viewMyVisitsBtn')}
              </Link>
              <button
                type="button"
                className="return-details-btn"
                onClick={handleClose}
                id="return-to-details-btn"
              >
                <span aria-hidden="true">←</span> {t('booking.returnToDetailsBtn')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function BookVisitModal({ property, isOpen, onClose }) {
  const { user, profile, isAuthenticated } = useAuth();
  if (!isOpen || !property) return null;

  return (
    <BookVisitModalContent
      key={`${property.id}-${profile?.uid || user?.uid || 'guest'}-${Boolean(profile)}`}
      property={property}
      onClose={onClose}
      user={user}
      profile={profile}
      isAuthenticated={isAuthenticated}
    />
  );
}

export default BookVisitModal;
