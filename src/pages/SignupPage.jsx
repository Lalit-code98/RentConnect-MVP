import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { USER_ROLES } from '../constants/propertyConstants';
import { isValidPhoneNumber } from '../services/visitService';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  getUserRoleLabel,
  getUserRoleDescription,
  localizeAuthError,
} from '../utils/languageUtils';
import { AuthArchitectureIllustration } from '../components/Illustrations';
import { AlertIcon } from '../components/Icons';
import './AuthPages.css';

function SignupPage() {
  const { signup, isFirebaseConfigured } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from || '/';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [role, setRole] = useState('renter');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || fullName.trim().length < 2) {
      setError(t('auth.signupErrName'));
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setError(t('auth.signupErrEmail'));
      return;
    }

    if (phoneNumber.trim() && !isValidPhoneNumber(phoneNumber)) {
      setError(t('auth.signupErrPhone'));
      return;
    }

    if (password.length < 6) {
      setError(t('auth.signupErrPassword'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('auth.signupErrConfirm'));
      return;
    }

    setSubmitting(true);
    try {
      await signup({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        phoneNumber: phoneNumber.trim(),
        role,
      });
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
        <div className="auth-split-shell auth-signup-shell">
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
              <span className="auth-badge">{t('auth.signupBadge')}</span>
              <h1 className="editorial-heading">{t('auth.signupTitle')}</h1>
              <p>{t('auth.signupSubtitle')}</p>
            </div>

            {!isFirebaseConfigured && (
              <div className="auth-warning-banner" role="status">
                <AlertIcon size={16} />
                <span>{t('auth.firebaseNotConfigured')}</span>
              </div>
            )}

            {error && (
              <div id="signup-error-alert" className="auth-error-alert" role="alert">
                <AlertIcon size={16} />
                <span>{error}</span>
              </div>
            )}

            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="signup-name">{t('auth.fullNameLabel')}</label>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  placeholder={t('auth.fullNamePlaceholder')}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="signup-email">{t('auth.emailLabel')}</label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder={t('auth.emailPlaceholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="signup-phone">
                  {t('auth.phoneLabelPrefix')} <span>{t('auth.phoneOptionalNote')}</span>
                </label>
                <input
                  id="signup-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder={t('auth.phonePlaceholder')}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                />
              </div>

              <div className="auth-field">
                <label>{t('auth.primaryPurposeLabel')}</label>
                <div
                  className="role-selector-grid"
                  role="radiogroup"
                  aria-label={t('auth.accountRoleAria')}
                >
                  {USER_ROLES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`role-choice-card${role === item.id ? ' active' : ''}`}
                      onClick={() => setRole(item.id)}
                      role="radio"
                      aria-checked={role === item.id}
                    >
                      <strong>{getUserRoleLabel(item.id, t)}</strong>
                      <span>{getUserRoleDescription(item.id, t)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="auth-row-2">
                <div className="auth-field">
                  <label htmlFor="signup-password">{t('auth.passwordLabel')}</label>
                  <input
                    id="signup-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder={t('auth.passwordMinPlaceholder')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="signup-confirm-password">
                    {t('auth.confirmPasswordLabel')}
                  </label>
                  <input
                    id="signup-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder={t('auth.confirmPasswordPlaceholder')}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                id="signup-submit-btn"
                type="submit"
                className="ee-btn ee-btn-primary auth-submit-btn"
                disabled={submitting}
              >
                {submitting ? t('auth.creatingBtn') : t('auth.createAccountBtn')}
              </button>
            </form>

            <div className="auth-footer-links">
              <p>
                {t('auth.haveAccountPrompt')}{' '}
                <Link to="/login" state={{ from: redirectTo }}>
                  {t('auth.logInLink')}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SignupPage;
