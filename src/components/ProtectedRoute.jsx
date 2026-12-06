import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

function ProtectedRoute({ children }) {
  const { user, authLoading } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="loading-state-panel">
        <div className="loading-spinner" />
        <p>{t('protectedRoute.verifying')}</p>
      </div>
    );
  }

  if (!user) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/login" state={{ from }} replace />;
  }

  return children;
}

export default ProtectedRoute;
