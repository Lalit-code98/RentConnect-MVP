import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  AVAILABILITY_STATUS,
  VISIT_STATUS,
  TRANSACTION_TYPES,
  formatListingPrice,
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
          setErrorMsg(err.message || 'Unable to load dashboard data from Firestore.');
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
      setErrorMsg(err.message || 'Failed to update listing availability.');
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
      setErrorMsg(err.message || 'Failed to delete property listing.');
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
      setErrorMsg(err.message || 'Failed to update visit request status.');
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
          <h1 className="dashboard-title">Owner & Activity Dashboard</h1>
          <p className="dashboard-subtitle">
            Welcome back, <strong>{profile?.fullName || user?.displayName || user?.email}</strong>. Manage your properties and incoming visit requests.
          </p>
        </div>

        <div className="dashboard-header-actions">
          <Link to="/favorites" className="btn-secondary-link">
            Saved Properties
          </Link>
          <Link to="/my-visits" className="btn-secondary-link">
            My Visit Requests
          </Link>
          <Link to="/dashboard/add" className="btn-primary-add" id="dashboard-add-property-btn">
            + Add Property
          </Link>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="dashboard-stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Listings</span>
          <strong className="stat-value" id="stat-total-listings">{totalCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Available</span>
          <strong className="stat-value available" id="stat-available-listings">{availableCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Unavailable</span>
          <strong className="stat-value unavailable" id="stat-unavailable-listings">{unavailableCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Pending Visits</span>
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
          My Properties ({totalCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'visits'}
          className={`dash-tab-btn ${activeTab === 'visits' ? 'active' : ''}`}
          onClick={() => setActiveTab('visits')}
          id="tab-incoming-visits"
        >
          Incoming Visit Requests ({visitRequests.length})
        </button>
      </div>

      {loading ? (
        <div className="properties-loading-state">
          <div className="spinner"></div>
          <p>Loading your dashboard...</p>
        </div>
      ) : activeTab === 'listings' ? (
        <>
          <div className="legacy-info-banner">
            ℹ️ Only listings created under your account are shown here. Original public showcase listings remain preserved read-only on the marketplace.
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
                            {isAvail ? 'Available' : 'Unavailable'}
                          </span>
                          <span className="status-pill status-pending">
                            {item.transactionType === TRANSACTION_TYPES.SALE ? 'For Sale' : 'For Rent'}
                          </span>
                        </div>
                        <h2 className="owner-card-title" title={item.title}>
                          {item.title}
                        </h2>
                        <p className="owner-card-meta">
                          {item.category} • {item.location}
                        </p>
                        <p className="owner-card-price">
                          {formatListingPrice(item.price, item.transactionType, item.rentPeriod)}
                        </p>
                      </div>
                    </div>

                    <div className="owner-card-actions">
                      <Link to={`/property/${item.id}`} className="card-action-btn">
                        View
                      </Link>
                      <Link
                        to={`/dashboard/edit/${item.id}`}
                        className="card-action-btn edit-btn"
                        id={`edit-prop-${item.id}`}
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="card-action-btn"
                        disabled={actionBusyId === item.id}
                        onClick={() => handleToggleAvailability(item)}
                        id={`toggle-avail-${item.id}`}
                      >
                        {isAvail ? 'Mark Unavailable' : 'Mark Available'}
                      </button>
                      <button
                        type="button"
                        className="card-action-btn delete-btn"
                        disabled={actionBusyId === item.id}
                        onClick={() => setConfirmDeleteItem(item)}
                        id={`delete-prop-${item.id}`}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="dashboard-empty">
              <h3>You haven't published any properties yet</h3>
              <p style={{ color: 'var(--text-secondary)', maxWidth: 420 }}>
                List a commercial shop, room, PG/hostel, flat, or independent house for rent or sale in minutes.
              </p>
              <Link to="/dashboard/add" className="btn-primary-add">
                + Publish Your First Property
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
                  <span className={`status-pill status-${req.status}`}>{req.status}</span>
                </div>
                <p className="visit-req-details">
                  <strong>Visitor:</strong> {req.requesterName} • 📞 {req.requesterPhone}
                </p>
                <p className="visit-req-details">
                  <strong>Preferred Schedule:</strong> 📅 {req.visitDate} ({req.visitTime})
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
                      Accept
                    </button>
                    <button
                      type="button"
                      className="btn-decline"
                      disabled={actionBusyId === req.id}
                      onClick={() => handleVisitStatusUpdate(req.id, VISIT_STATUS.DECLINED)}
                    >
                      Decline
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
                    Mark Completed
                  </button>
                )}
                <Link to={`/property/${req.propertyId}`} className="card-action-btn">
                  Open Listing
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="dashboard-empty">
          <h3>No Incoming Visit Requests</h3>
          <p style={{ color: 'var(--text-secondary)' }}>
            When renters or buyers request to visit your listings, they will appear here for confirmation.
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
            <h3 id="delete-confirm-title">Delete Property Listing?</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Are you sure you want to permanently delete <strong>{confirmDeleteItem.title}</strong>? This action cannot be undone.
            </p>
            <div className="confirm-modal-actions">
              <button
                type="button"
                className="card-action-btn"
                onClick={() => setConfirmDeleteItem(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-decline"
                id="confirm-delete-btn"
                disabled={actionBusyId === confirmDeleteItem.id}
                onClick={handleConfirmDelete}
              >
                {actionBusyId === confirmDeleteItem.id ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
