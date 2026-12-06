import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { localizeAuthError } from '../utils/languageUtils';
import './AuthPages.css';

function ResetPasswordPage() {
  const { resetPassword, isFirebaseConfigured } = useAuth();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sentEmail, setSentEmail] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSentEmail('');

    if (!email.trim()) {
      setErrorMsg(t('auth.resetErrEmail'));
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(email);
      setSentEmail(email.trim());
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
          <span className="auth-badge">{t('auth.resetBadge')}</span>
          <h1 className="auth-title">{t('auth.resetTitle')}</h1>
          <p className="auth-subtitle">
            {t('auth.resetSubtitle')}
          </p>
        </div>

        {errorMsg && (
          <div className="auth-alert auth-alert-error" role="alert">
            <span>⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {sentEmail && (
          <div className="auth-alert auth-alert-success" role="status" id="reset-success-alert">
            <span>✅</span>
            <span>
              {t('auth.resetSuccessPrefix')} <strong dir="ltr">{sentEmail}</strong>
              {t('auth.resetSuccessSuffix')}
            </span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="reset-email">{t('auth.emailLabel')}</label>
            <input
              id="reset-email"
              type="email"
              dir="ltr"
              autoComplete="email"
              placeholder={t('auth.emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            id="reset-submit-btn"
            disabled={submitting || !isFirebaseConfigured}
          >
            {submitting ? t('auth.sendingResetLinkBtn') : t('auth.sendResetLinkBtn')}
          </button>
        </form>

        <div className="auth-footer-switch">
          {t('auth.rememberPasswordPrompt')}{' '}
          <Link to="/login" className="auth-link">
            {t('auth.backToLoginBtn')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ResetPasswordPage;
