import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  formatLocalizedListingPrice,
  getVisitSlotLabel,
  getVisitStatusLabel,
} from '../utils/languageUtils';
import { VISIT_STATUS } from '../constants/propertyConstants';
import {
  getRequesterVisitRequests,
  updateVisitRequestStatus,
} from '../services/visitService';
import './DashboardPage.css';

function MyVisitsPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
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
          setErrorMsg(err.message || tRef.current('visits.errLoad'));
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
      setErrorMsg(err.message || t('visits.errCancel'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="container dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">{t('visits.title')}</h1>
          <p className="dashboard-subtitle">
            {t('visits.subtitle', { count: visits.length })}
          </p>
        </div>

        <Link to="/properties" className="btn-secondary-link">
          {t('visits.browseLink')} <span className="rtl-flip-icon" aria-hidden="true">→</span>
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
          <p>{t('visits.loading')}</p>
        </div>
      ) : visits.length > 0 ? (
        <div className="visits-list">
          {visits.map((req) => (
            <article className="visit-request-card" key={req.id} id={`my-visit-${req.id}`}>
              <div className="visit-req-main">
                <div className="visit-req-header">
                  <h2 className="visit-req-title">{req.propertyTitle}</h2>
                  <span className={`status-pill status-${req.status}`}>
                    {getVisitStatusLabel(req.status, t)}
                  </span>
                </div>
                <p className="visit-req-details">
                  📍 {req.propertyLocation} •{' '}
                  <strong dir="ltr">
                    {formatLocalizedListingPrice(
                      req.propertyPrice || 0,
                      req.transactionType || 'rent',
                      'month',
                      t
                    )}
                  </strong>
                </p>
                <p className="visit-req-details">
                  <strong>{t('visits.scheduledLabel')}</strong>{' '}
                  <span dir="ltr">📅 {req.visitDate} ({getVisitSlotLabel(req.visitTime, t)})</span> •{' '}
                  <strong>{t('visits.ownerLabel')}</strong> {req.ownerName}
                </p>
                {req.isLegacyProperty && (
                  <p className="field-hint">
                    {t('visits.legacyNote')}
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
                    {busyId === req.id ? t('visits.cancellingBtn') : t('visits.cancelRequestBtn')}
                  </button>
                )}
                <Link to={`/property/${req.propertyId}`} className="card-action-btn">
                  {t('visits.viewPropertyLink')}
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="dashboard-empty">
          <h3>{t('visits.emptyTitle')}</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: 420 }}>
            {t('visits.emptyDesc')}
          </p>
          <Link to="/properties" className="btn-primary-add">
            {t('visits.findPropertiesBtn')}
          </Link>
        </div>
      )}
    </div>
  );
}

export default MyVisitsPage;
