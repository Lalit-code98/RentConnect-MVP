import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { localizeAuthError } from '../utils/languageUtils';
import { AuthArchitectureIllustration } from '../components/Illustrations';
import { AlertIcon } from '../components/Icons';
import './AuthPages.css';

function LoginPage() {
  const { login, isFirebaseConfigured } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError(t('auth.loginErrRequired'));
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(localizeAuthError(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="ee-container">
        <div className="auth-split-shell">
          <div className="auth-editorial-panel">
            <div>
              <span className="auth-editorial-eyebrow">{t('auth.editorialEyebrow')}</span>
              <h2>{t('auth.editorialHeadline')}</h2>
              <p>{t('auth.editorialDesc')}</p>
            </div>
            <div className="auth-art-wrap">
              <AuthArchitectureIllustration />
            </div>
          </div>

          <div className="auth-card">
            <div className="auth-header">
              <span className="auth-badge">{t('auth.loginBadge')}</span>
              <h1 className="editorial-heading">{t('auth.loginTitle')}</h1>
              <p>{t('auth.loginSubtitle')}</p>
            </div>

            {!isFirebaseConfigured && (
              <div className="auth-warning-banner" role="status">
                <AlertIcon size={16} />
                <span>{t('auth.firebaseNotConfigured')}</span>
              </div>
            )}

            {error && (
              <div id="login-error-alert" className="auth-error-alert" role="alert">
                <AlertIcon size={16} />
                <span>{error}</span>
              </div>
            )}

            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="login-email">{t('auth.emailLabel')}</label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder={t('auth.emailPlaceholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <div className="auth-label-row">
                  <label htmlFor="login-password">{t('auth.passwordLabel')}</label>
                  <Link to="/reset-password" className="auth-forgot-link">
                    {t('auth.forgotPasswordLink')}
                  </Link>
                </div>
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

              <button
                id="login-submit-btn"
                type="submit"
                className="ee-btn ee-btn-primary auth-submit-btn"
                disabled={submitting}
              >
                {submitting ? t('auth.loggingInBtn') : t('auth.loginBtn')}
              </button>
            </form>

            <div className="auth-footer-links">
              <p>
                {t('auth.noAccountPrompt')}{' '}
                <Link to="/signup" state={{ from: redirectTo }}>
                  {t('auth.createAccountLink')}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
