import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatAuthError } from '../services/authService';
import './AuthPages.css';

function LoginPage() {
  const { login, isFirebaseConfigured } = useAuth();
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
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <span className="auth-badge">Welcome Back</span>
          <h1 className="auth-title">Log in to RentConnect</h1>
          <p className="auth-subtitle">
            Manage your listings, saved properties, and visit requests with one account.
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="auth-alert auth-alert-error" role="alert">
            <span>⚠️</span>
            <span>Firebase credentials are not configured in .env.local. Authentication is unavailable.</span>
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
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="auth-row-between">
            <Link to="/reset-password" className="auth-link">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            id="login-submit-btn"
            disabled={submitting || !isFirebaseConfigured}
          >
            {submitting ? 'Signing in...' : 'Log In'}
          </button>
        </form>

        <div className="auth-footer-switch">
          New to RentConnect?{' '}
          <Link to="/signup" state={location.state} className="auth-link">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
