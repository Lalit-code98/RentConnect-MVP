import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  TRANSACTION_TYPES,
  formatListingPrice,
} from '../constants/propertyConstants';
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
  const displayName = publicOwnerName || ownerName || (owner && owner.name) || 'Property Owner';
  const todayStr = getLocalDateString();
  const isOwnListing = Boolean(user?.uid && property?.ownerId && property.ownerId === user.uid);

  const validateForm = () => {
    const newErrors = {};

    if (!fullName.trim()) {
      newErrors.fullName = 'Full Name is required.';
    } else if (fullName.trim().length < 2) {
      newErrors.fullName = 'Name must be at least 2 characters long.';
    }

    if (!phoneNumber.trim()) {
      newErrors.phoneNumber = 'Phone Number is required.';
    } else if (!isValidPhoneNumber(phoneNumber)) {
      newErrors.phoneNumber = 'Please enter a valid phone number (at least 10 digits).';
    }

    if (!visitDate) {
      newErrors.visitDate = 'Preferred Visit Date is required.';
    } else if (visitDate < todayStr) {
      newErrors.visitDate = 'Visit date cannot be in the past.';
    }

    if (!visitTime) {
      newErrors.visitTime = 'Preferred Visit Time is required.';
    } else if (visitDate && visitDate >= todayStr) {
      const visitObj = computeVisitDate(visitDate, visitTime);
      if (!visitObj) {
        newErrors.visitTime = 'Please select a valid visit time slot.';
      } else if (visitObj.getTime() < Date.now()) {
        newErrors.visitTime =
          'Selected visit time has already passed. Please choose a future time slot or date.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!isAuthenticated || !user?.uid) {
      setSubmitError('Please log in to submit your visit request.');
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
      setSubmitError(
        err.message ||
          'Unable to save your visit request to Firestore. Your draft has been kept locally—please try again.'
      );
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
          aria-label="Close booking modal"
        >
          &times;
        </button>

        {!isAuthenticated ? (
          <div className="confirmation-screen" style={{ paddingTop: '0.5rem' }}>
            <span className="booking-badge">🔒 Account Required</span>
            <h2 id="booking-modal-title" className="booking-modal-title">
              Sign in to Book a Visit
            </h2>
            <p className="booking-modal-subtitle">
              Log in or create a free RentConnect account to submit visit requests and track owner responses in real time.
            </p>

            <div className="property-summary-banner" style={{ width: '100%', textAlign: 'left' }}>
              <div className="summary-col">
                <span className="summary-label">Property:</span>
                <strong className="summary-value">{title}</strong>
              </div>
              <div className="summary-col">
                <span className="summary-label">{isSale ? 'Price:' : 'Monthly Rent:'}</span>
                <span className="summary-price">
                  {formatListingPrice(numericPrice, transactionType, rentPeriod)}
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
                Log In
              </Link>
              <Link
                to="/signup"
                state={{ from: routerLocation }}
                className="return-details-btn"
                style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}
              >
                Create Account
              </Link>
            </div>
          </div>
        ) : isOwnListing ? (
          <div className="confirmation-screen" style={{ paddingTop: '0.5rem' }} id="own-listing-booking-guard">
            <span className="booking-badge">🏠 Your Property</span>
            <h2 id="booking-modal-title" className="booking-modal-title">
              This is your own listing
            </h2>
            <p className="booking-modal-subtitle">
              Property owners cannot book a visit on their own listing. Manage incoming requests or edit details from your Owner Dashboard.
            </p>
            <div className="confirmation-actions" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Link to={`/dashboard/edit/${property.id}`} className="submit-booking-btn" style={{ textDecoration: 'none' }} onClick={handleClose}>
                Edit Listing
              </Link>
              <button type="button" className="return-details-btn" onClick={handleClose}>
                Close
              </button>
            </div>
          </div>
        ) : !isSubmitted ? (
          <>
            <div className="modal-header-section">
              <span className="booking-badge">📅 Schedule a Property Visit</span>
              <h2 id="booking-modal-title" className="booking-modal-title">Book a Visit</h2>
              <p className="booking-modal-subtitle">
                Choose a convenient date and time. Your request is saved securely to Firestore for the owner to respond.
              </p>
            </div>

            <div className="property-summary-banner">
              <div className="summary-col">
                <span className="summary-label">Property:</span>
                <strong className="summary-value" title={title}>{title}</strong>
              </div>
              <div className="summary-col">
                <span className="summary-label">Location:</span>
                <span className="summary-value">📍 {location}</span>
              </div>
              <div className="summary-col">
                <span className="summary-label">{isSale ? 'Asking Price:' : 'Monthly Rent:'}</span>
                <span className="summary-price">
                  {formatListingPrice(numericPrice, transactionType, rentPeriod)}
                </span>
              </div>
              <div className="summary-col">
                <span className="summary-label">Owner:</span>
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
                  This is a legacy showcase listing. Your request will still be saved under <strong>My Visits</strong>, and you can also call the owner directly on the details page.
                </p>
              </div>
            )}

            <form className="booking-form" onSubmit={handleSubmit} noValidate>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="visitor-name">
                    Full Name <span className="required-star">*</span>
                  </label>
                  <input
                    id="visitor-name"
                    type="text"
                    placeholder="Enter your full name"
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
                    Phone Number <span className="required-star">*</span>
                  </label>
                  <input
                    id="visitor-phone"
                    type="tel"
                    placeholder="e.g. +91 98765 43210"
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
                    Preferred Visit Date <span className="required-star">*</span>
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
                    Preferred Visit Time <span className="required-star">*</span>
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
                    <option value="">Select a time slot</option>
                    {VISIT_TIME_SLOTS.map((slot) => {
                      const passed = visitDate === todayStr && isVisitSlotInPast(visitDate, slot.value);
                      return (
                        <option key={slot.value} value={slot.value} disabled={passed}>
                          {passed ? `${slot.label} (Passed)` : slot.label}
                        </option>
                      );
                    })}
                  </select>
                  {errors.visitTime && <span className="field-error-msg">{errors.visitTime}</span>}
                </div>

                <div className="form-group full-width">
                  <label htmlFor="visit-message">
                    Additional Message <span className="optional-tag">(Optional)</span>
                  </label>
                  <textarea
                    id="visit-message"
                    rows="3"
                    placeholder="Any specific questions, preferred meeting point, or requirements..."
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
                  {submitting ? 'Submitting to Firestore...' : 'Submit Visit Request'}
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

            <h2 className="confirmation-heading">Your visit request has been submitted successfully!</h2>
            <p className="confirmation-subtext">
              Your visit request is now stored in Firestore with status <strong>Pending</strong>. You can track owner updates under <strong>Visits</strong>.
            </p>

            {submittedData && (
              <div className="confirmation-details-box">
                <div className="confirm-row">
                  <span className="confirm-label">Property:</span>
                  <span className="confirm-value"><strong>{submittedData.propertyTitle}</strong></span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-label">Location:</span>
                  <span className="confirm-value">{submittedData.propertyLocation}</span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-label">Visit Schedule:</span>
                  <span className="confirm-value highlight-schedule">
                    📅 {submittedData.visitDate} ({submittedData.visitTime})
                  </span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-label">Visitor:</span>
                  <span className="confirm-value">{submittedData.requesterName} • {submittedData.requesterPhone}</span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-label">Property Owner:</span>
                  <span className="confirm-value">{submittedData.ownerName}</span>
                </div>
                {submittedData.message && (
                  <div className="confirm-row">
                    <span className="confirm-label">Note:</span>
                    <span className="confirm-value">"{submittedData.message}"</span>
                  </div>
                )}
              </div>
            )}

            <div className="confirmation-actions" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Link to="/my-visits" className="submit-booking-btn" style={{ textDecoration: 'none' }} onClick={handleClose}>
                View My Visits
              </Link>
              <button
                type="button"
                className="return-details-btn"
                onClick={handleClose}
                id="return-to-details-btn"
              >
                &larr; Return to Property Details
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
