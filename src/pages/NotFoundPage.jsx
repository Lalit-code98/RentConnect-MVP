import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { EmptyStateIllustration } from '../components/Illustrations';
import './DashboardPage.css';

function NotFoundPage() {
  const { t } = useLanguage();

  return (
    <div className="dashboard-page">
      <div className="ee-container">
        <div id="not-found-page" className="empty-state-panel">
          <EmptyStateIllustration variant="notFound" />
          <span className="eyebrow-label">{t('notFound.badge')}</span>
          <h1 className="editorial-heading">{t('notFound.title')}</h1>
          <p>{t('notFound.desc')}</p>
          <div className="not-found-actions">
            <Link id="not-found-home-btn" to="/" className="ee-btn ee-btn-primary">
              {t('notFound.returnHome')}
            </Link>
            <Link id="not-found-browse-btn" to="/properties" className="ee-btn ee-btn-secondary">
              {t('notFound.browseProperties')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
