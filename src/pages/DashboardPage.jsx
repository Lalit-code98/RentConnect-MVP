import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  formatLocalizedListingPrice,
  getAvailabilityLabel,
  getCategoryLabel,
  getTransactionLabel,
  getVisitSlotLabel,
  getVisitStatusLabel,
} from '../utils/languageUtils';
import {
  AVAILABILITY_STATUS,
  VISIT_STATUS,
  TRANSACTION_TYPES,
} from '../constants/propertyConstants';
import {
  getOwnerProperties,
  togglePropertyAvailability,
  deleteProperty,
} from '../services/propertyService';
import {
  getOwnerVisitRequests,
  updateVisitRequestStatus,
} from '../services/visitService';
import { deletePropertyImageByPath } from '../services/storageService';
import './DashboardPage.css';

function DashboardPage() {
  const { user, profile } = useAuth();
  const { t } = useLanguage();
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  const [activeTab, setActiveTab] = useState('listings');
  const [listings, setListings] = useState([]);
  const [visitRequests, setVisitRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [actionBusyId, setActionBusyId] = useState('');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(null);

  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    let isMounted = true;

    async function loadDashboardData() {
      setLoading(true);
      setErrorMsg('');

      try {
        const [ownerProps, incomingVisits] = await Promise.all([
          getOwnerProperties(uid),
          getOwnerVisitRequests(uid),
        ]);
        if (isMounted) {
          setListings(ownerProps);
          setVisitRequests(incomingVisits);
        }
      } catch (err) {
        if (isMounted) {
          setErrorMsg(err.message || tRef.current('dashboard.errLoad'));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDashboardData();
    return () => {
      isMounted = false;
    };
  }, [uid]);

  const handleToggleAvailability = async (property) => {
    if (!user?.uid) return;
    const nextStatus =
      property.availability === AVAILABILITY_STATUS.AVAILABLE
        ? AVAILABILITY_STATUS.UNAVAILABLE
        : AVAILABILITY_STATUS.AVAILABLE;

    setActionBusyId(property.id);
    setErrorMsg('');
    try {
      await togglePropertyAvailability(property.id, nextStatus, user.uid);
      setListings((prev) =>
        prev.map((item) =>
          item.id === property.id ? { ...item, availability: nextStatus } : item
        )
      );
    } catch (err) {
      setErrorMsg(err.message || t('dashboard.errAvailability'));
    } finally {
      setActionBusyId('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteItem || !user?.uid) return;
    const target = confirmDeleteItem;
    setActionBusyId(target.id);
    setErrorMsg('');

    try {
      await deleteProperty(target.id, user.uid);

      // Best-effort cleanup of owner-scoped Storage photos if any exist
      if (Array.isArray(target.imagePaths) && target.imagePaths.length > 0) {
        await Promise.allSettled(
          target.imagePaths.map((p) => deletePropertyImageByPath(p, user.uid))
        );
      }

      setListings((prev) => prev.filter((item) => item.id !== target.id));
      setConfirmDeleteItem(null);
    } catch (err) {
      setErrorMsg(err.message || t('dashboard.errDelete'));
    } finally {
      setActionBusyId('');
    }
  };

  const handleVisitStatusUpdate = async (requestId, nextStatus) => {
    if (!user?.uid) return;
    setActionBusyId(requestId);
    setErrorMsg('');

    try {
      await updateVisitRequestStatus({
        requestId,
        nextStatus,
        actorUid: user.uid,
      });
      setVisitRequests((prev) =>
        prev.map((req) => (req.id === requestId ? { ...req, status: nextStatus } : req))
      );
    } catch (err) {
      setErrorMsg(err.message || t('dashboard.errVisitUpdate'));
    } finally {
      setActionBusyId('');
    }
  };

  const totalCount = listings.length;
  const availableCount = listings.filter((l) => l.availability === AVAILABILITY_STATUS.AVAILABLE).length;
  const unavailableCount = listings.filter((l) => l.availability === AVAILABILITY_STATUS.UNAVAILABLE).length;
  const pendingVisitsCount = visitRequests.filter((v) => v.status === VISIT_STATUS.PENDING).length;

  return (
    <div className="container dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">{t('dashboard.title')}</h1>
          <p className="dashboard-subtitle">
            {t('dashboard.welcomePrefix')}{' '}
            <strong>{profile?.fullName || user?.displayName || user?.email}</strong>
            {t('dashboard.welcomeSuffix')}
          </p>
        </div>

        <div className="dashboard-header-actions">
          <Link to="/favorites" className="btn-secondary-link">
            {t('dashboard.savedPropertiesLink')}
          </Link>
          <Link to="/my-visits" className="btn-secondary-link">
            {t('dashboard.myVisitsLink')}
          </Link>
          <Link to="/dashboard/add" className="btn-primary-add" id="dashboard-add-property-btn">
            {t('dashboard.addPropertyBtn')}
          </Link>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="dashboard-stats-grid">
        <div className="stat-card">
          <span className="stat-label">{t('dashboard.statTotalListings')}</span>
          <strong className="stat-value" id="stat-total-listings">{totalCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">{t('dashboard.statAvailable')}</span>
          <strong className="stat-value available" id="stat-available-listings">{availableCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">{t('dashboard.statUnavailable')}</span>
          <strong className="stat-value unavailable" id="stat-unavailable-listings">{unavailableCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">{t('dashboard.statPendingVisits')}</span>
          <strong className="stat-value pending" id="stat-pending-visits">{pendingVisitsCount}</strong>
        </div>
      </div>

      {errorMsg && (
        <div className="validation-error-box" role="alert">
          <span>⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="dashboard-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'listings'}
          className={`dash-tab-btn ${activeTab === 'listings' ? 'active' : ''}`}
          onClick={() => setActiveTab('listings')}
          id="tab-my-properties"
        >
          {t('dashboard.tabMyProperties', { count: totalCount })}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'visits'}
          className={`dash-tab-btn ${activeTab === 'visits' ? 'active' : ''}`}
          onClick={() => setActiveTab('visits')}
          id="tab-incoming-visits"
        >
          {t('dashboard.tabIncomingVisits', { count: visitRequests.length })}
        </button>
      </div>

      {loading ? (
        <div className="properties-loading-state">
          <div className="spinner"></div>
          <p>{t('dashboard.loadingDashboard')}</p>
        </div>
      ) : activeTab === 'listings' ? (
        <>
          <div className="legacy-info-banner">
            {t('dashboard.legacyBanner')}
          </div>

          {listings.length > 0 ? (
            <div className="owner-listings-grid">
              {listings.map((item) => {
                const isAvail = item.availability === AVAILABILITY_STATUS.AVAILABLE;
                const fallbackImg = '/images/room-placeholder.svg';
                return (
                  <article className="owner-property-card" key={item.id} id={`owner-card-${item.id}`}>
                    <div className="owner-card-top">
                      <img
                        src={item.image || fallbackImg}
                        alt={item.title}
                        className="owner-card-thumb"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = fallbackImg;
                        }}
                      />
                      <div className="owner-card-info">
                        <div className="owner-card-badges">
                          <span className={`status-pill ${isAvail ? 'status-available' : 'status-unavailable'}`}>
                            {getAvailabilityLabel(item.availability, t)}
                          </span>
                          <span className="status-pill status-pending">
                            {getTransactionLabel(item.transactionType || TRANSACTION_TYPES.RENT, t)}
                          </span>
                        </div>
                        <h2 className="owner-card-title" title={item.title}>
                          {item.title}
                        </h2>
                        <p className="owner-card-meta">
                          {getCategoryLabel(item.category, t)} • {item.location}
                        </p>
                        <p className="owner-card-price" dir="ltr">
                          {formatLocalizedListingPrice(item.price, item.transactionType, item.rentPeriod, t)}
                        </p>
                      </div>
                    </div>

                    <div className="owner-card-actions">
                      <Link to={`/property/${item.id}`} className="card-action-btn">
                        {t('common.view')}
                      </Link>
                      <Link
                        to={`/dashboard/edit/${item.id}`}
                        className="card-action-btn edit-btn"
                        id={`edit-prop-${item.id}`}
                      >
                        {t('common.edit')}
                      </Link>
                      <button
                        type="button"
                        className="card-action-btn"
                        disabled={actionBusyId === item.id}
                        onClick={() => handleToggleAvailability(item)}
                        id={`toggle-avail-${item.id}`}
                      >
                        {isAvail ? t('dashboard.markUnavailable') : t('dashboard.markAvailable')}
                      </button>
                      <button
                        type="button"
                        className="card-action-btn delete-btn"
                        disabled={actionBusyId === item.id}
                        onClick={() => setConfirmDeleteItem(item)}
                        id={`delete-prop-${item.id}`}
                      >
                        {t('common.delete')}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="dashboard-empty">
              <h3>{t('dashboard.emptyListingsTitle')}</h3>
              <p style={{ color: 'var(--text-secondary)', maxWidth: 420 }}>
                {t('dashboard.emptyListingsDesc')}
              </p>
              <Link to="/dashboard/add" className="btn-primary-add">
                {t('dashboard.publishFirstBtn')}
              </Link>
            </div>
          )}
        </>
      ) : visitRequests.length > 0 ? (
        <div className="visits-list">
          {visitRequests.map((req) => (
            <article className="visit-request-card" key={req.id} id={`owner-visit-${req.id}`}>
              <div className="visit-req-main">
                <div className="visit-req-header">
                  <h3 className="visit-req-title">{req.propertyTitle}</h3>
                  <span className={`status-pill status-${req.status}`}>
                    {getVisitStatusLabel(req.status, t)}
                  </span>
                </div>
                <p className="visit-req-details">
                  <strong>{t('dashboard.visitorLabel')}</strong> {req.requesterName} • <span dir="ltr">📞 {req.requesterPhone}</span>
                </p>
                <p className="visit-req-details">
                  <strong>{t('dashboard.preferredScheduleLabel')}</strong>{' '}
                  <span dir="ltr">📅 {req.visitDate} ({getVisitSlotLabel(req.visitTime, t)})</span>
                </p>
                {req.message && (
                  <p className="visit-req-message">"{req.message}"</p>
                )}
              </div>

              <div className="visit-req-actions">
                {req.status === VISIT_STATUS.PENDING && (
                  <>
                    <button
                      type="button"
                      className="btn-accept"
                      disabled={actionBusyId === req.id}
                      onClick={() => handleVisitStatusUpdate(req.id, VISIT_STATUS.ACCEPTED)}
                    >
                      {t('dashboard.acceptBtn')}
                    </button>
                    <button
                      type="button"
                      className="btn-decline"
                      disabled={actionBusyId === req.id}
                      onClick={() => handleVisitStatusUpdate(req.id, VISIT_STATUS.DECLINED)}
                    >
                      {t('dashboard.declineBtn')}
                    </button>
                  </>
                )}
                {req.status === VISIT_STATUS.ACCEPTED && (
                  <button
                    type="button"
                    className="btn-complete"
                    disabled={actionBusyId === req.id}
                    onClick={() => handleVisitStatusUpdate(req.id, VISIT_STATUS.COMPLETED)}
                  >
                    {t('dashboard.markCompletedBtn')}
                  </button>
                )}
                <Link to={`/property/${req.propertyId}`} className="card-action-btn">
                  {t('dashboard.openListingLink')}
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="dashboard-empty">
          <h3>{t('dashboard.emptyVisitsTitle')}</h3>
          <p style={{ color: 'var(--text-secondary)' }}>
            {t('dashboard.emptyVisitsDesc')}
          </p>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteItem && (
        <div className="confirm-modal-backdrop" onClick={() => setConfirmDeleteItem(null)}>
          <div
            className="confirm-modal-box"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-confirm-title"
          >
            <h3 id="delete-confirm-title">{t('dashboard.deleteModalTitle')}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              {t('dashboard.deleteModalPromptPrefix')} <strong>{confirmDeleteItem.title}</strong>
              {t('dashboard.deleteModalPromptSuffix')}
            </p>
            <div className="confirm-modal-actions">
              <button
                type="button"
                className="card-action-btn"
                onClick={() => setConfirmDeleteItem(null)}
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                className="btn-decline"
                id="confirm-delete-btn"
                disabled={actionBusyId === confirmDeleteItem.id}
                onClick={handleConfirmDelete}
              >
                {actionBusyId === confirmDeleteItem.id
                  ? t('common.deleting')
                  : t('dashboard.confirmDeleteBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
