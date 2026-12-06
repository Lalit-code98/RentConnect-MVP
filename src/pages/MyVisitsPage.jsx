import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { VISIT_STATUS, formatListingPrice } from '../constants/propertyConstants';
import {
  getRequesterVisitRequests,
  updateVisitRequestStatus,
} from '../services/visitService';
import './DashboardPage.css';

function MyVisitsPage() {
  const { user } = useAuth();
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [busyId, setBusyId] = useState('');

  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    let isMounted = true;

    async function loadMyVisits() {
      setLoading(true);
      setErrorMsg('');
      try {
        const data = await getRequesterVisitRequests(uid);
        if (isMounted) {
          setVisits(data);
        }
      } catch (err) {
        if (isMounted) {
          setErrorMsg(err.message || 'Unable to load your visit requests.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadMyVisits();
    return () => {
      isMounted = false;
    };
  }, [uid]);

  const handleCancelRequest = async (requestId) => {
    if (!user?.uid) return;
    setBusyId(requestId);
    setErrorMsg('');
    try {
      await updateVisitRequestStatus({
        requestId,
        nextStatus: VISIT_STATUS.CANCELLED,
        actorUid: user.uid,
      });
      setVisits((prev) =>
        prev.map((item) =>
          item.id === requestId ? { ...item, status: VISIT_STATUS.CANCELLED } : item
        )
      );
    } catch (err) {
      setErrorMsg(err.message || 'Could not cancel visit request.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="container dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">My Visit Requests</h1>
          <p className="dashboard-subtitle">
            Track the status of your property inspection requests ({visits.length}).
          </p>
        </div>

        <Link to="/properties" className="btn-secondary-link">
          Browse Properties &rarr;
        </Link>
      </div>

      {errorMsg && (
        <div className="validation-error-box" role="alert">
          <span>⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="properties-loading-state">
          <div className="spinner"></div>
          <p>Loading your visit requests...</p>
        </div>
      ) : visits.length > 0 ? (
        <div className="visits-list">
          {visits.map((req) => (
            <article className="visit-request-card" key={req.id} id={`my-visit-${req.id}`}>
              <div className="visit-req-main">
                <div className="visit-req-header">
                  <h2 className="visit-req-title">{req.propertyTitle}</h2>
                  <span className={`status-pill status-${req.status}`}>{req.status}</span>
                </div>
                <p className="visit-req-details">
                  📍 {req.propertyLocation} •{' '}
                  <strong>
                    {formatListingPrice(req.propertyPrice || 0, req.transactionType || 'rent')}
                  </strong>
                </p>
                <p className="visit-req-details">
                  <strong>Scheduled:</strong> 📅 {req.visitDate} ({req.visitTime}) •{' '}
                  <strong>Owner:</strong> {req.ownerName}
                </p>
                {req.isLegacyProperty && (
                  <p className="field-hint">
                    Note: This is a legacy showcase listing without an active owner dashboard account. Use direct Call Owner on the listing page for immediate confirmation.
                  </p>
                )}
                {req.message && <p className="visit-req-message">"{req.message}"</p>}
              </div>

              <div className="visit-req-actions">
                {req.status === VISIT_STATUS.PENDING && (
                  <button
                    type="button"
                    className="btn-decline"
                    disabled={busyId === req.id}
                    onClick={() => handleCancelRequest(req.id)}
                  >
                    {busyId === req.id ? 'Cancelling...' : 'Cancel Request'}
                  </button>
                )}
                <Link to={`/property/${req.propertyId}`} className="card-action-btn">
                  View Property
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="dashboard-empty">
          <h3>No Visit Requests Submitted Yet</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: 420 }}>
            Open any property listing and click "Book a Visit" to schedule an inspection with the owner.
          </p>
          <Link to="/properties" className="btn-primary-add">
            Find Properties
          </Link>
        </div>
      )}
    </div>
  );
}

export default MyVisitsPage;
