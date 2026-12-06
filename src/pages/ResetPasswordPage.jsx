import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { localizeAuthError } from '../utils/languageUtils';
import { AuthArchitectureIllustration } from '../components/Illustrations';
import { AlertIcon, CheckCircleIcon } from '../components/Icons';
import './AuthPages.css';

function ResetPasswordPage() {
  const { resetPassword, isFirebaseConfigured } = useAuth();
  const { t } = useLanguage();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!email.trim() || !email.includes('@')) {
      setError(t('auth.resetErrEmail'));
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setSuccess(true);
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
              <span className="auth-badge">{t('auth.resetBadge')}</span>
              <h1 className="editorial-heading">{t('auth.resetTitle')}</h1>
              <p>{t('auth.resetSubtitle')}</p>
            </div>

            {!isFirebaseConfigured && (
              <div className="auth-warning-banner" role="status">
                <AlertIcon size={16} />
                <span>{t('auth.firebaseNotConfigured')}</span>
              </div>
            )}

            {error && (
              <div className="auth-error-alert" role="alert">
                <AlertIcon size={16} />
                <span>{error}</span>
              </div>
            )}

            {success ? (
              <div id="reset-success-alert" className="auth-success-alert" role="status">
                <CheckCircleIcon size={18} />
                <p>
                  {t('auth.resetSuccessPrefix')} <strong className="ltr-isolate">{email}</strong>
                  {t('auth.resetSuccessSuffix')}
                </p>
                <Link to="/login" className="ee-btn ee-btn-primary">
                  {t('auth.backToLoginBtn')}
                </Link>
              </div>
            ) : (
              <form className="auth-form" onSubmit={handleSubmit}>
                <div className="auth-field">
                  <label htmlFor="reset-email">{t('auth.emailLabel')}</label>
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    placeholder={t('auth.emailPlaceholder')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <button
                  id="reset-submit-btn"
                  type="submit"
                  className="ee-btn ee-btn-primary auth-submit-btn"
                  disabled={submitting}
                >
                  {submitting ? t('auth.sendingResetLinkBtn') : t('auth.sendResetLinkBtn')}
                </button>
              </form>
            )}

            <div className="auth-footer-links">
              <p>
                {t('auth.rememberPasswordPrompt')}{' '}
                <Link to="/login">{t('auth.backToLoginBtn')}</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResetPasswordPage;
