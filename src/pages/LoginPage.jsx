import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { localizeAuthError } from '../utils/languageUtils';
import './AuthPages.css';

function LoginPage() {
  const { login, isFirebaseConfigured } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !password) {
      setErrorMsg(t('auth.loginErrRequired'));
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(localizeAuthError(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <span className="auth-badge">{t('auth.loginBadge')}</span>
          <h1 className="auth-title">{t('auth.loginTitle')}</h1>
          <p className="auth-subtitle">
            {t('auth.loginSubtitle')}
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="auth-alert auth-alert-error" role="alert">
            <span>⚠️</span>
            <span>{t('auth.firebaseNotConfigured')}</span>
          </div>
        )}

        {errorMsg && (
          <div className="auth-alert auth-alert-error" role="alert" id="login-error-alert">
            <span>⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="login-email">{t('auth.emailLabel')}</label>
            <input
              id="login-email"
              type="email"
              dir="ltr"
              autoComplete="email"
              placeholder={t('auth.emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="login-password">{t('auth.passwordLabel')}</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder={t('auth.passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="auth-row-between">
            <Link to="/reset-password" className="auth-link">
              {t('auth.forgotPasswordLink')}
            </Link>
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            id="login-submit-btn"
            disabled={submitting || !isFirebaseConfigured}
          >
            {submitting ? t('auth.loggingInBtn') : t('auth.loginBtn')}
          </button>
        </form>

        <div className="auth-footer-switch">
          {t('auth.noAccountPrompt')}{' '}
          <Link to="/signup" state={location.state} className="auth-link">
            {t('auth.createAccountLink')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
