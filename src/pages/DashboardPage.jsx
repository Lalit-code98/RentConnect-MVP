import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AVAILABILITY_STATUS,
  VISIT_STATUS,
  CATEGORIES,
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
import { normalizeProperty } from '../utils/propertyNormalizer';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  getCategoryLabel,
  getTransactionLabel,
  getAvailabilityLabel,
  getVisitStatusLabel,
  getVisitSlotLabel,
  formatLocalizedListingPrice,
} from '../utils/languageUtils';
import { EmptyStateIllustration } from '../components/Illustrations';
import {
  PlusIcon,
  HeartIcon,
  CalendarIcon,
  InfoIcon,
  AlertIcon,
  EditIcon,
  CheckCircleIcon,
  CloseIcon,
  MapPinIcon,
} from '../components/Icons';
import './DashboardPage.css';

function DashboardPage() {
  const { user, profile } = useAuth();
  const { t } = useLanguage();

  const [listings, setListings] = useState([]);
  const [visitRequests, setVisitRequests] = useState([]);
  const [activeTab, setActiveTab] = useState('properties');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (!user?.uid) return undefined;
    let isMounted = true;

    Promise.all([
      getOwnerProperties(user.uid),
      getOwnerVisitRequests(user.uid),
    ])
      .then(([ownerProps, incomingVisits]) => {
        if (!isMounted) return;
        setListings(ownerProps.map((item) => normalizeProperty(item)).filter(Boolean));
        setVisitRequests(incomingVisits);
        setLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || t('dashboard.errLoad'));
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [user?.uid, t]);

  useEffect(() => {
    if (!deleteTarget) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setDeleteTarget(null);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [deleteTarget]);

  const stats = useMemo(() => {
    const total = listings.length;
    const available = listings.filter((l) => l.availability === AVAILABILITY_STATUS.AVAILABLE).length;
    const unavailable = total - available;
    const pendingVisits = visitRequests.filter((v) => v.status === VISIT_STATUS.PENDING).length;
    return { total, available, unavailable, pendingVisits };
  }, [listings, visitRequests]);

  const isSeekerProfile = profile?.role !== 'owner' && listings.length === 0;

  const handleToggleAvailability = async (listing) => {
    const nextStatus =
      listing.availability === AVAILABILITY_STATUS.AVAILABLE
        ? AVAILABILITY_STATUS.UNAVAILABLE
        : AVAILABILITY_STATUS.AVAILABLE;

    setBusyId(listing.id);
    try {
      await togglePropertyAvailability(listing.id, nextStatus, user.uid);
      setListings((prev) =>
        prev.map((item) =>
          item.id === listing.id ? { ...item, availability: nextStatus } : item
        )
      );
    } catch (err) {
      setError(err.message || t('dashboard.errAvailability'));
    } finally {
      setBusyId('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteProperty(deleteTarget.id, user.uid);
      setListings((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || t('dashboard.errDelete'));
    } finally {
      setBusyId('');
    }
  };

  const handleVisitAction = async (requestId, nextStatus) => {
    setBusyId(requestId);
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
      setError(err.message || t('dashboard.errVisitUpdate'));
    } finally {
      setBusyId('');
    }
  };

  const ownerName = profile?.fullName || user?.displayName || user?.email || t('common.ownerFallback');

  return (
    <div className="dashboard-page">
      <div className="ee-container">
        <div className="dashboard-header">
          <div>
            <h1 className="editorial-heading">{t('dashboard.title')}</h1>
            <p className="dashboard-welcome">
              {t('dashboard.welcomePrefix')} <strong>{ownerName}</strong>. {t('dashboard.welcomeSuffix')}
            </p>
          </div>

          <div className="dashboard-header-actions">
            <Link to="/favorites" className="ee-btn ee-btn-secondary">
              <HeartIcon size={15} />
              <span>{t('dashboard.savedPropertiesLink')}</span>
            </Link>
            <Link to="/my-visits" className="ee-btn ee-btn-secondary">
              <CalendarIcon size={15} />
              <span>{t('dashboard.myVisitsLink')}</span>
            </Link>
            <Link
              id="dashboard-add-property-btn"
              to="/dashboard/add"
              className="ee-btn ee-btn-primary"
            >
              <PlusIcon size={16} />
              <span>{t('dashboard.addPropertyBtn')}</span>
            </Link>
          </div>
        </div>

        {/* Role-aware guidance when a renter/buyer opens Dashboard */}
        {!loading && isSeekerProfile && (
          <div className="seeker-quick-banner">
            <div>
              <h2>{t('dashboard.seekerBannerTitle')}</h2>
              <p>{t('dashboard.seekerBannerDesc')}</p>
            </div>
            <div className="seeker-quick-actions">
              <Link to="/favorites" className="ee-btn ee-btn-secondary">
                <HeartIcon size={15} />
                <span>{t('dashboard.savedPropertiesLink')}</span>
              </Link>
              <Link to="/my-visits" className="ee-btn ee-btn-secondary">
                <CalendarIcon size={15} />
                <span>{t('dashboard.myVisitsLink')}</span>
              </Link>
            </div>
          </div>
        )}

        {/* Stats KPI Row */}
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">{t('dashboard.statTotalListings')}</span>
            <strong id="stat-total-listings" className="stat-value tabular-nums">
              {stats.total}
            </strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">{t('dashboard.statAvailable')}</span>
            <strong id="stat-available-listings" className="stat-value stat-value-success tabular-nums">
              {stats.available}
            </strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">{t('dashboard.statUnavailable')}</span>
            <strong id="stat-unavailable-listings" className="stat-value tabular-nums">
              {stats.unavailable}
            </strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">{t('dashboard.statPendingVisits')}</span>
            <strong id="stat-pending-visits" className="stat-value stat-value-accent tabular-nums">
              {stats.pendingVisits}
            </strong>
          </div>
        </div>

        {error && (
          <div className="dashboard-error" role="alert">
            <AlertIcon size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="dashboard-tabs" role="tablist">
          <button
            id="tab-my-properties"
            type="button"
            role="tab"
            aria-selected={activeTab === 'properties'}
            className={`tab-btn${activeTab === 'properties' ? ' active' : ''}`}
            onClick={() => setActiveTab('properties')}
          >
            {t('dashboard.tabMyProperties', { count: listings.length })}
          </button>
          <button
            id="tab-incoming-visits"
            type="button"
            role="tab"
            aria-selected={activeTab === 'visits'}
            className={`tab-btn${activeTab === 'visits' ? ' active' : ''}`}
            onClick={() => setActiveTab('visits')}
          >
            {t('dashboard.tabIncomingVisits', { count: visitRequests.length })}
          </button>
        </div>

        {loading ? (
          <div className="loading-state-panel">
            <div className="loading-spinner" />
            <p>{t('dashboard.loadingDashboard')}</p>
          </div>
        ) : activeTab === 'properties' ? (
          <>
            <div className="legacy-info-banner">
              <InfoIcon size={16} className="legacy-info-icon" />
              <p>{t('dashboard.legacyBanner')}</p>
            </div>

            {listings.length > 0 ? (
              <div className="owner-listings-grid">
                {listings.map((item) => {
                  const isAvailable = item.availability === AVAILABILITY_STATUS.AVAILABLE;
                  const fallback =
                    item.category === CATEGORIES.COMMERCIAL
                      ? '/images/shop-placeholder.svg'
                      : '/images/room-placeholder.svg';

                  return (
                    <article
                      key={item.id}
                      id={`owner-card-${item.id}`}
                      className="owner-listing-card"
                    >
                      <div className="owner-card-media">
                        <img
                          src={item.image || fallback}
                          alt={item.title}
                          onError={(e) => {
                            e.currentTarget.src = fallback;
                          }}
                        />
                        <span
                          className={`owner-avail-pill${
                            isAvailable ? ' avail-open' : ' avail-closed'
                          }`}
                        >
                          {getAvailabilityLabel(item.availability, t)}
                        </span>
                      </div>

                      <div className="owner-card-body">
                        <span className="owner-card-eyebrow">
                          {getTransactionLabel(item.transactionType, t)} ·{' '}
                          {getCategoryLabel(item.category, t)}
                        </span>
                        <h3>
                          <Link to={`/property/${item.id}`}>{item.title}</Link>
                        </h3>
                        <p className="owner-card-loc">
                          <MapPinIcon size={14} />
                          <span>{item.location}</span>
                        </p>
                        <div className="owner-card-price tabular-nums ltr-isolate">
                          {formatLocalizedListingPrice(
                            item.price,
                            item.transactionType,
                            item.rentPeriod,
                            t
                          )}
                        </div>

                        <div className="owner-card-actions">
                          <Link
                            id={`edit-prop-${item.id}`}
                            to={`/dashboard/edit/${item.id}`}
                            className="ee-btn ee-btn-secondary owner-action-btn"
                          >
                            <EditIcon size={14} />
                            <span>{t('common.edit')}</span>
                          </Link>

                          <button
                            id={`toggle-avail-${item.id}`}
                            type="button"
                            className="ee-btn ee-btn-secondary owner-action-btn"
                            disabled={busyId === item.id}
                            onClick={() => handleToggleAvailability(item)}
                          >
                            {isAvailable
                              ? t('dashboard.markUnavailable')
                              : t('dashboard.markAvailable')}
                          </button>

                          <button
                            id={`delete-prop-${item.id}`}
                            type="button"
                            className="ee-btn ee-btn-ghost owner-delete-btn"
                            disabled={busyId === item.id}
                            onClick={() => setDeleteTarget(item)}
                          >
                            {t('common.delete')}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state-panel">
                <EmptyStateIllustration variant="dashboard" />
                <h3 className="editorial-heading">{t('dashboard.emptyListingsTitle')}</h3>
                <p>{t('dashboard.emptyListingsDesc')}</p>
                <Link to="/dashboard/add" className="ee-btn ee-btn-primary">
                  <PlusIcon size={16} />
                  <span>{t('dashboard.publishFirstBtn')}</span>
                </Link>
              </div>
            )}
          </>
        ) : visitRequests.length > 0 ? (
          <div className="visit-requests-list">
            {visitRequests.map((req) => (
              <article
                key={req.id}
                id={`owner-visit-${req.id}`}
                className="visit-request-card"
              >
                <div className="visit-req-top">
                  <div>
                    <span className="visit-req-eyebrow">
                      {getCategoryLabel(req.propertyCategory || req.category, t)}
                    </span>
                    <h3>{req.propertyTitle}</h3>
                  </div>
                  <span className={`visit-status-badge status-${req.status}`}>
                    {getVisitStatusLabel(req.status, t)}
                  </span>
                </div>

                <div className="visit-req-meta-grid">
                  <div>
                    <span>{t('dashboard.visitorLabel')}</span>
                    <strong>
                      {req.requesterName || req.visitorName}{' '}
                      <span className="tabular-nums ltr-isolate">
                        ({req.requesterPhone || req.visitorPhone})
                      </span>
                    </strong>
                  </div>
                  <div>
                    <span>{t('dashboard.preferredScheduleLabel')}</span>
                    <strong className="tabular-nums">
                      {req.visitDate} · {getVisitSlotLabel(req.visitTime, t)}
                    </strong>
                  </div>
                </div>

                {req.message && <p className="visit-req-message">{req.message}</p>}

                <div className="visit-req-actions">
                  {req.status === VISIT_STATUS.PENDING && (
                    <>
                      <button
                        type="button"
                        className="ee-btn ee-btn-primary"
                        disabled={busyId === req.id}
                        onClick={() => handleVisitAction(req.id, VISIT_STATUS.ACCEPTED)}
                      >
                        <CheckCircleIcon size={15} />
                        <span>{t('dashboard.acceptBtn')}</span>
                      </button>
                      <button
                        type="button"
                        className="ee-btn ee-btn-secondary"
                        disabled={busyId === req.id}
                        onClick={() => handleVisitAction(req.id, VISIT_STATUS.DECLINED)}
                      >
                        <CloseIcon size={15} />
                        <span>{t('dashboard.declineBtn')}</span>
                      </button>
                    </>
                  )}

                  {req.status === VISIT_STATUS.ACCEPTED && (
                    <button
                      type="button"
                      className="ee-btn ee-btn-secondary"
                      disabled={busyId === req.id}
                      onClick={() => handleVisitAction(req.id, VISIT_STATUS.COMPLETED)}
                    >
                      <CheckCircleIcon size={15} />
                      <span>{t('dashboard.markCompletedBtn')}</span>
                    </button>
                  )}

                  <Link to={`/property/${req.propertyId}`} className="ee-btn ee-btn-ghost">
                    {t('dashboard.openListingLink')}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state-panel">
            <EmptyStateIllustration variant="visits" />
            <h3 className="editorial-heading">{t('dashboard.emptyVisitsTitle')}</h3>
            <p>{t('dashboard.emptyVisitsDesc')}</p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          className="modal-overlay"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-content delete-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="editorial-heading">{t('dashboard.deleteModalTitle')}</h2>
            <p className="delete-modal-text">
              {t('dashboard.deleteModalPromptPrefix')} <strong>{deleteTarget.title}</strong>
              {t('dashboard.deleteModalPromptSuffix')}
            </p>
            <div className="delete-modal-actions">
              <button
                type="button"
                className="ee-btn ee-btn-secondary"
                onClick={() => setDeleteTarget(null)}
              >
                {t('common.cancel')}
              </button>
              <button
                id="confirm-delete-btn"
                type="button"
                className="ee-btn ee-btn-danger"
                disabled={busyId === deleteTarget.id}
                onClick={handleConfirmDelete}
              >
                {busyId === deleteTarget.id ? t('common.deleting') : t('dashboard.confirmDeleteBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
