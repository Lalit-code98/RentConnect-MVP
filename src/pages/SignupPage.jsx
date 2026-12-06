import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  getUserRoleDescription,
  getUserRoleLabel,
  localizeAuthError,
} from '../utils/languageUtils';
import { USER_ROLES } from '../constants/propertyConstants';
import './AuthPages.css';

function SignupPage() {
  const { signup, isFirebaseConfigured } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/dashboard';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [role, setRole] = useState('renter');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const validate = () => {
    const errs = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      errs.fullName = t('auth.signupErrName');
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = t('auth.signupErrEmail');
    }
    const digits = phoneNumber.replace(/[^0-9]/g, '');
    if (!phoneNumber.trim() || digits.length < 10) {
      errs.phoneNumber = t('auth.signupErrPhone');
    }
    if (!password || password.length < 6) {
      errs.password = t('auth.signupErrPassword');
    }
    if (password !== confirmPassword) {
      errs.confirmPassword = t('auth.signupErrConfirm');
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await signup({
        fullName,
        email,
        phoneNumber,
        password,
        role,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(localizeAuthError(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedRoleInfo = USER_ROLES.find((r) => r.id === role);

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <span className="auth-badge">{t('auth.signupBadge')}</span>
          <h1 className="auth-title">{t('auth.signupTitle')}</h1>
          <p className="auth-subtitle">
            {t('auth.signupSubtitle')}
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="auth-alert auth-alert-error" role="alert">
            <span>⚠️</span>
            <span>{t('auth.firebaseNotConfigured')}</span>
          </div>
        )}

        {errorMsg && (
          <div className="auth-alert auth-alert-error" role="alert" id="signup-error-alert">
            <span>⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="signup-name">{t('auth.fullNameLabel')}</label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder={t('auth.fullNamePlaceholder')}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={fieldErrors.fullName ? 'input-invalid' : ''}
              required
            />
            {fieldErrors.fullName && <span className="auth-field-error">{fieldErrors.fullName}</span>}
          </div>

          <div className="auth-field">
            <label htmlFor="signup-email">{t('auth.emailLabel')}</label>
            <input
              id="signup-email"
              type="email"
              dir="ltr"
              autoComplete="email"
              placeholder={t('auth.emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={fieldErrors.email ? 'input-invalid' : ''}
              required
            />
            {fieldErrors.email && <span className="auth-field-error">{fieldErrors.email}</span>}
          </div>

          <div className="auth-field">
            <label htmlFor="signup-phone">{t('auth.phoneLabelPrefix')}</label>
            <input
              id="signup-phone"
              type="tel"
              dir="ltr"
              autoComplete="tel"
              placeholder={t('auth.phonePlaceholder')}
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className={fieldErrors.phoneNumber ? 'input-invalid' : ''}
              required
            />
            {fieldErrors.phoneNumber && <span className="auth-field-error">{fieldErrors.phoneNumber}</span>}
          </div>

          <div className="auth-field">
            <label>{t('auth.primaryPurposeLabel')}</label>
            <div className="role-selector-grid" role="radiogroup" aria-label={t('auth.accountRoleAria')}>
              {USER_ROLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`role-option-btn ${role === item.id ? 'selected' : ''}`}
                  onClick={() => setRole(item.id)}
                  aria-pressed={role === item.id}
                >
                  {getUserRoleLabel(item.id, t)}
                </button>
              ))}
            </div>
            {selectedRoleInfo && (
              <p className="role-helper-note">{getUserRoleDescription(selectedRoleInfo.id, t)}</p>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="signup-password">{t('auth.passwordLabel')}</label>
            <input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              placeholder={t('auth.passwordMinPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={fieldErrors.password ? 'input-invalid' : ''}
              required
            />
            {fieldErrors.password && <span className="auth-field-error">{fieldErrors.password}</span>}
          </div>

          <div className="auth-field">
            <label htmlFor="signup-confirm-password">{t('auth.confirmPasswordLabel')}</label>
            <input
              id="signup-confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder={t('auth.confirmPasswordPlaceholder')}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={fieldErrors.confirmPassword ? 'input-invalid' : ''}
              required
            />
            {fieldErrors.confirmPassword && (
              <span className="auth-field-error">{fieldErrors.confirmPassword}</span>
            )}
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            id="signup-submit-btn"
            disabled={submitting || !isFirebaseConfigured}
          >
            {submitting ? t('auth.creatingAccountBtn') : t('auth.createAccountBtn')}
          </button>
        </form>

        <div className="auth-footer-switch">
          {t('auth.haveAccountPrompt')}{' '}
          <Link to="/login" state={location.state} className="auth-link">
            {t('auth.logInLink')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default SignupPage;
