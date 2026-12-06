import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { VISIT_STATUS } from '../constants/propertyConstants';
import {
  getRequesterVisitRequests,
  updateVisitRequestStatus,
} from '../services/visitService';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  getCategoryLabel,
  getVisitStatusLabel,
  getVisitSlotLabel,
} from '../utils/languageUtils';
import { EmptyStateIllustration } from '../components/Illustrations';
import { AlertIcon, ArrowRightIcon, InfoIcon } from '../components/Icons';
import './DashboardPage.css';

function MyVisitsPage() {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    if (!user?.uid) return undefined;
    let isMounted = true;

    getRequesterVisitRequests(user.uid)
      .then((list) => {
        if (!isMounted) return;
        setVisits(list);
        setLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || t('visits.errLoad'));
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [user?.uid, t]);

  const handleCancelVisit = async (reqId) => {
    setBusyId(reqId);
    try {
      await updateVisitRequestStatus({
        requestId: reqId,
        nextStatus: VISIT_STATUS.CANCELLED,
        actorUid: user.uid,
      });
      setVisits((prev) =>
        prev.map((item) =>
          item.id === reqId ? { ...item, status: VISIT_STATUS.CANCELLED } : item
        )
      );
    } catch (err) {
      setError(err.message || t('visits.errCancel'));
    } finally {
      setBusyId('');
    }
  };

  const { upcomingVisits, pastVisits } = useMemo(() => {
    const upcoming = [];
    const past = [];
    for (const v of visits) {
      if (v.status === VISIT_STATUS.PENDING || v.status === VISIT_STATUS.ACCEPTED) {
        upcoming.push(v);
      } else {
        past.push(v);
      }
    }
    return { upcomingVisits: upcoming, pastVisits: past };
  }, [visits]);

  const renderVisitCard = (req) => {
    const canCancel = req.status === VISIT_STATUS.PENDING;

    return (
      <article key={req.id} id={`my-visit-${req.id}`} className="visit-request-card">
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
            <span>{t('visits.scheduledLabel')}</span>
            <strong className="tabular-nums">
              {req.visitDate} · {getVisitSlotLabel(req.visitTime, t)}
            </strong>
          </div>
          <div>
            <span>{t('visits.ownerLabel')}</span>
            <strong>{req.ownerName || t('common.ownerFallback')}</strong>
          </div>
        </div>

        {(req.isLegacyProperty || req.isLegacyListing) && (
          <div className="legacy-info-banner">
            <InfoIcon size={15} className="legacy-info-icon" />
            <p>{t('visits.legacyNote')}</p>
          </div>
        )}

        {req.message && <p className="visit-req-message">{req.message}</p>}

        <div className="visit-req-actions">
          {canCancel && (
            <button
              type="button"
              className="ee-btn ee-btn-secondary"
              disabled={busyId === req.id}
              onClick={() => handleCancelVisit(req.id)}
            >
              {busyId === req.id ? t('visits.cancellingBtn') : t('visits.cancelRequestBtn')}
            </button>
          )}
          <Link to={`/property/${req.propertyId}`} className="ee-btn ee-btn-ghost">
            {t('visits.viewPropertyLink')}
          </Link>
        </div>
      </article>
    );
  };

  return (
    <div className="dashboard-page">
      <div className="ee-container">
        <div className="dashboard-header">
          <div>
            <h1 className="editorial-heading">{t('visits.title')}</h1>
            <p className="dashboard-subtitle">{t('visits.subtitle')}</p>
          </div>
          <Link to="/properties" className="ee-btn ee-btn-secondary">
            <span>{t('visits.browseLink')}</span>
            <ArrowRightIcon size={15} />
          </Link>
        </div>

        {error && (
          <div className="dashboard-error" role="alert">
            <AlertIcon size={16} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="loading-state-panel">
            <div className="loading-spinner" />
            <p>{t('visits.loading')}</p>
          </div>
        ) : visits.length > 0 ? (
          <>
            {upcomingVisits.length > 0 && (
              <section className="visits-group">
                <h2 className="visits-group-title">{t('visits.upcomingHeading')}</h2>
                <div className="visit-requests-list">
                  {upcomingVisits.map((req) => renderVisitCard(req))}
                </div>
              </section>
            )}

            {pastVisits.length > 0 && (
              <section className="visits-group">
                <h2 className="visits-group-title">{t('visits.pastHeading')}</h2>
                <div className="visit-requests-list">
                  {pastVisits.map((req) => renderVisitCard(req))}
                </div>
              </section>
            )}
          </>
        ) : (
          <div className="empty-state-panel">
            <EmptyStateIllustration variant="visits" />
            <h3 className="editorial-heading">{t('visits.emptyTitle')}</h3>
            <p>{t('visits.emptyDesc')}</p>
            <Link to="/properties" className="ee-btn ee-btn-primary">
              {t('visits.findPropertiesBtn')}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default MyVisitsPage;
