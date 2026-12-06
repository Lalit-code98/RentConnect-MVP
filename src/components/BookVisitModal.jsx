import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { TRANSACTION_TYPES } from '../constants/propertyConstants';
import { normalizeProperty } from '../utils/propertyNormalizer';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatLocalizedListingPrice, getVisitSlotLabel } from '../utils/languageUtils';
import {
  getLocalDateString,
  VISIT_TIME_SLOTS,
  isValidPhoneNumber,
  isVisitSlotInPast,
  validateVisitRequestInput,
  createVisitRequest,
  saveVisitDraft,
  loadVisitDraft,
  clearVisitDraft,
} from '../services/visitService';
import {
  CloseIcon,
  LockIcon,
  HomeIcon,
  CalendarIcon,
  CheckCircleIcon,
  AlertIcon,
} from './Icons';
import './BookVisitModal.css';

function BookVisitModal({ property, isOpen, onClose }) {
  const { user, profile } = useAuth();
  const { t } = useLanguage();

  const normalized = property ? normalizeProperty(property) : null;
  const propertyId = normalized?.id || '';

  const [visitorName, setVisitorName] = useState(() => {
    const draft = propertyId ? loadVisitDraft(propertyId) : null;
    return draft?.visitorName || profile?.fullName || user?.displayName || '';
  });
  const [visitorPhone, setVisitorPhone] = useState(() => {
    const draft = propertyId ? loadVisitDraft(propertyId) : null;
    return draft?.visitorPhone || profile?.phoneNumber || '';
  });
  const [visitDate, setVisitDate] = useState(() => {
    const draft = propertyId ? loadVisitDraft(propertyId) : null;
    const today = getLocalDateString();
    return draft?.visitDate && draft.visitDate >= today ? draft.visitDate : today;
  });
  const [visitTime, setVisitTime] = useState(() => {
    const draft = propertyId ? loadVisitDraft(propertyId) : null;
    return draft?.visitTime || '';
  });
  const [message, setMessage] = useState(() => {
    const draft = propertyId ? loadVisitDraft(propertyId) : null;
    return draft?.message || '';
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedRequest, setConfirmedRequest] = useState(null);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  if (isOpen === false || !normalized) {
    return null;
  }

  const todayStr = getLocalDateString();
  const isSale = normalized.transactionType === TRANSACTION_TYPES.SALE;
  const isOwnerOfListing = Boolean(user && normalized.ownerId && user.uid === normalized.ownerId);

  const handleSaveDraftBeforeAuth = () => {
    saveVisitDraft(normalized.id, {
      visitorName,
      visitorPhone,
      visitDate,
      visitTime,
      message,
    });
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!user?.uid) {
      setError(t('booking.errLoginRequired'));
      return;
    }

    const trimmedName = visitorName.trim();
    if (!trimmedName) {
      setError(t('booking.errFullNameRequired'));
      return;
    }
    if (trimmedName.length < 2) {
      setError(t('booking.errFullNameMin'));
      return;
    }

    const trimmedPhone = visitorPhone.trim();
    if (!trimmedPhone) {
      setError(t('booking.errPhoneRequired'));
      return;
    }
    if (!isValidPhoneNumber(trimmedPhone)) {
      setError(t('booking.errPhoneInvalid'));
      return;
    }

    if (!visitDate) {
      setError(t('booking.errDateRequired'));
      return;
    }
    if (visitDate < todayStr) {
      setError(t('booking.errDatePast'));
      return;
    }

    if (!visitTime) {
      setError(t('booking.errTimeRequired'));
      return;
    }
    if (isVisitSlotInPast(visitDate, visitTime)) {
      setError(t('booking.errTimePassed'));
      return;
    }

    const validation = validateVisitRequestInput({
      property: normalized,
      requesterUid: user.uid,
      requesterName: trimmedName,
      requesterPhone: trimmedPhone,
      visitDate,
      visitTime,
      message,
    });

    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createVisitRequest({
        property: normalized,
        requesterUid: user.uid,
        requesterName: visitorName.trim(),
        requesterPhone: visitorPhone.trim(),
        visitDate,
        visitTime,
        message: message.trim(),
      });
      clearVisitDraft(normalized.id);
      setConfirmedRequest(created);
    } catch (err) {
      setError(err.message || t('booking.errSaveFallback'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="booking-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="booking-modal-content" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="booking-close-btn"
          onClick={onClose}
          aria-label={t('booking.closeAria')}
        >
          <CloseIcon size={18} />
        </button>

        {!user ? (
          <div className="booking-auth-gate">
            <span className="booking-pill booking-pill-neutral">
              <LockIcon size={13} />
              <span>{t('booking.accountRequiredBadge')}</span>
            </span>
            <h2 id="booking-modal-title" className="editorial-heading">
              {t('booking.signInToBookTitle')}
            </h2>
            <p className="booking-subtitle">{t('booking.signInToBookSubtitle')}</p>

            <div className="booking-summary-box">
              <div>
                <span>{t('booking.propertyLabel')}</span>
                <strong>{normalized.title}</strong>
              </div>
              <div>
                <span>{isSale ? t('booking.askingPriceLabel') : t('booking.monthlyRentLabel')}</span>
                <strong className="tabular-nums ltr-isolate">
                  {formatLocalizedListingPrice(
                    normalized.price,
                    normalized.transactionType,
                    normalized.rentPeriod,
                    t
                  )}
                </strong>
              </div>
              <div>
                <span>{t('booking.locationLabel')}</span>
                <strong>{normalized.location}</strong>
              </div>
              <div>
                <span>{t('booking.ownerLabel')}</span>
                <strong>{normalized.publicOwnerName}</strong>
              </div>
            </div>

            <div className="booking-gate-actions">
              <Link
                to="/login"
                className="ee-btn ee-btn-primary"
                onClick={handleSaveDraftBeforeAuth}
              >
                {t('booking.logInBtn')}
              </Link>
              <Link
                to="/signup"
                className="ee-btn ee-btn-secondary"
                onClick={handleSaveDraftBeforeAuth}
              >
                {t('booking.createAccountBtn')}
              </Link>
            </div>
          </div>
        ) : isOwnerOfListing ? (
          <div id="own-listing-booking-guard" className="booking-auth-gate">
            <span className="booking-pill booking-pill-neutral">
              <HomeIcon size={13} />
              <span>{t('booking.ownPropertyBadge')}</span>
            </span>
            <h2 id="booking-modal-title" className="editorial-heading">
              {t('booking.ownListingTitle')}
            </h2>
            <p className="booking-subtitle">{t('booking.ownListingSubtitle')}</p>
            <div className="booking-gate-actions">
              <Link
                to={`/dashboard/edit/${normalized.id}`}
                className="ee-btn ee-btn-primary"
                onClick={onClose}
              >
                {t('booking.editListingBtn')}
              </Link>
              <button type="button" className="ee-btn ee-btn-secondary" onClick={onClose}>
                {t('common.close')}
              </button>
            </div>
          </div>
        ) : confirmedRequest ? (
          <div id="visit-confirmation-screen" className="booking-confirmation">
            <div className="confirm-icon-circle">
              <CheckCircleIcon size={28} />
            </div>
            <h2 id="booking-modal-title" className="editorial-heading">
              {t('booking.confirmHeading')}
            </h2>
            <p className="confirm-subtext">
              {t('booking.confirmSubtextPrefix')} <strong>{normalized.title}</strong>{' '}
              {t('booking.confirmSubtextMiddle')}{' '}
              <span className="ltr-isolate">{confirmedRequest.visitDate}</span>{' '}
              {t('booking.confirmSubtextEnd')}{' '}
              <span>{getVisitSlotLabel(confirmedRequest.visitTime, t)}</span>.
            </p>

            <div className="confirm-summary-card">
              <div>
                <span>{t('booking.visitScheduleLabel')}</span>
                <strong className="tabular-nums">
                  {confirmedRequest.visitDate} · {getVisitSlotLabel(confirmedRequest.visitTime, t)}
                </strong>
              </div>
              <div>
                <span>{t('booking.visitorLabel')}</span>
                <strong>
                  {confirmedRequest.requesterName} ({confirmedRequest.requesterPhone})
                </strong>
              </div>
              <div>
                <span>{t('booking.propertyOwnerLabel')}</span>
                <strong>{normalized.publicOwnerName}</strong>
              </div>
              {confirmedRequest.message && (
                <div>
                  <span>{t('booking.noteLabel')}</span>
                  <strong>{confirmedRequest.message}</strong>
                </div>
              )}
            </div>

            <div className="confirm-actions">
              <Link to="/my-visits" className="ee-btn ee-btn-primary" onClick={onClose}>
                {t('booking.viewMyVisitsBtn')}
              </Link>
              <button
                id="return-to-details-btn"
                type="button"
                className="ee-btn ee-btn-secondary"
                onClick={onClose}
              >
                {t('booking.returnToDetailsBtn')}
              </button>
            </div>
          </div>
        ) : (
          <div className="booking-form-wrap">
            <div className="booking-header">
              <span className="booking-pill">
                <CalendarIcon size={13} />
                <span>{t('booking.scheduleBadge')}</span>
              </span>
              <h2 id="booking-modal-title" className="editorial-heading">
                {t('booking.bookVisitTitle')}
              </h2>
              <p className="booking-subtitle">
                {t('booking.bookVisitSubtitle')} <strong>{normalized.title}</strong>
              </p>
            </div>

            {normalized.isLegacy && (
              <div className="booking-legacy-note">
                <p>
                  {t('booking.legacyNoteStart')}{' '}
                  <strong>{t('booking.legacyNoteStrong')}</strong>{' '}
                  {t('booking.legacyNoteEnd')}
                </p>
              </div>
            )}

            {error && (
              <div className="booking-error-alert" role="alert">
                <AlertIcon size={16} />
                <span>{error}</span>
              </div>
            )}

            <form className="booking-form" onSubmit={handleSubmit}>
              <div className="booking-field">
                <label htmlFor="visitor-name">{t('booking.fullNameLabel')}</label>
                <input
                  id="visitor-name"
                  type="text"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  placeholder={t('booking.fullNamePlaceholder')}
                  required
                />
              </div>

              <div className="booking-field">
                <label htmlFor="visitor-phone">{t('booking.phoneLabel')}</label>
                <input
                  id="visitor-phone"
                  type="tel"
                  value={visitorPhone}
                  onChange={(e) => setVisitorPhone(e.target.value)}
                  placeholder={t('booking.phonePlaceholder')}
                  required
                />
              </div>

              <div className="booking-row-2">
                <div className="booking-field">
                  <label htmlFor="visit-date">{t('booking.visitDateLabel')}</label>
                  <input
                    id="visit-date"
                    type="date"
                    min={todayStr}
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    required
                  />
                </div>

                <div className="booking-field">
                  <label htmlFor="visit-time">{t('booking.visitTimeLabel')}</label>
                  <select
                    id="visit-time"
                    value={visitTime}
                    onChange={(e) => setVisitTime(e.target.value)}
                    required
                  >
                    <option value="">{t('booking.selectTimeSlot')}</option>
                    {VISIT_TIME_SLOTS.map((slot) => {
                      const passed = isVisitSlotInPast(visitDate, slot.value);
                      return (
                        <option key={slot.value} value={slot.value} disabled={passed}>
                          {getVisitSlotLabel(slot.value, t)}
                          {passed ? ` (${t('booking.slotPassedSuffix')})` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div className="booking-field">
                <label htmlFor="visit-message">{t('booking.messageLabel')}</label>
                <textarea
                  id="visit-message"
                  rows="3"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t('booking.messagePlaceholder')}
                />
              </div>

              <button
                id="submit-visit-request-btn"
                type="submit"
                className="ee-btn ee-btn-primary booking-submit-btn"
                disabled={submitting}
              >
                {submitting ? t('booking.submittingBtn') : t('booking.submitBtn')}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default BookVisitModal;
