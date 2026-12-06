import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatAuthError } from '../services/authService';
import { USER_ROLES } from '../constants/propertyConstants';
import './AuthPages.css';

function SignupPage() {
  const { signup, isFirebaseConfigured } = useAuth();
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
      errs.fullName = 'Full name must be at least 2 characters.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    const digits = phoneNumber.replace(/[^0-9]/g, '');
    if (!phoneNumber.trim() || digits.length < 10) {
      errs.phoneNumber = 'Please enter a valid 10-digit phone number.';
    }
    if (!password || password.length < 6) {
      errs.password = 'Password must be at least 6 characters long.';
    }
    if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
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
      setErrorMsg(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedRoleInfo = USER_ROLES.find((r) => r.id === role);

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <span className="auth-badge">Create Account</span>
          <h1 className="auth-title">Join RentConnect</h1>
          <p className="auth-subtitle">
            One account lets you list properties, save favorites, rent spaces, or buy.
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="auth-alert auth-alert-error" role="alert">
            <span>⚠️</span>
            <span>Firebase credentials are not configured in .env.local. Sign up is unavailable.</span>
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
            <label htmlFor="signup-name">Full Name</label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={fieldErrors.fullName ? 'input-invalid' : ''}
              required
            />
            {fieldErrors.fullName && <span className="auth-field-error">{fieldErrors.fullName}</span>}
          </div>

          <div className="auth-field">
            <label htmlFor="signup-email">Email Address</label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={fieldErrors.email ? 'input-invalid' : ''}
              required
            />
            {fieldErrors.email && <span className="auth-field-error">{fieldErrors.email}</span>}
          </div>

          <div className="auth-field">
            <label htmlFor="signup-phone">Phone Number</label>
            <input
              id="signup-phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className={fieldErrors.phoneNumber ? 'input-invalid' : ''}
              required
            />
            {fieldErrors.phoneNumber && <span className="auth-field-error">{fieldErrors.phoneNumber}</span>}
          </div>

          <div className="auth-field">
            <label>Primary Purpose (you can use all features anytime)</label>
            <div className="role-selector-grid" role="radiogroup" aria-label="Account role">
              {USER_ROLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`role-option-btn ${role === item.id ? 'selected' : ''}`}
                  onClick={() => setRole(item.id)}
                  aria-pressed={role === item.id}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {selectedRoleInfo && (
              <p className="role-helper-note">{selectedRoleInfo.description}</p>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="signup-password">Password</label>
            <input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={fieldErrors.password ? 'input-invalid' : ''}
              required
            />
            {fieldErrors.password && <span className="auth-field-error">{fieldErrors.password}</span>}
          </div>

          <div className="auth-field">
            <label htmlFor="signup-confirm-password">Confirm Password</label>
            <input
              id="signup-confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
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
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer-switch">
          Already have an account?{' '}
          <Link to="/login" state={location.state} className="auth-link">
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}

export default SignupPage;
