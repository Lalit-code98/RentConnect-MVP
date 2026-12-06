import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatAuthError } from '../services/authService';
import './AuthPages.css';

function ResetPasswordPage() {
  const { resetPassword, isFirebaseConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email.trim()) {
      setErrorMsg('Please enter the email address associated with your account.');
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(email);
      setSuccessMsg(
        `If an account exists for ${email.trim()}, a password reset link has been sent to your inbox.`
      );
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
          <span className="auth-badge">Account Recovery</span>
          <h1 className="auth-title">Reset your password</h1>
          <p className="auth-subtitle">
            Enter your registered email and we will send you a reset link.
          </p>
        </div>

        {errorMsg && (
          <div className="auth-alert auth-alert-error" role="alert">
            <span>⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="auth-alert auth-alert-success" role="status" id="reset-success-alert">
            <span>✅</span>
            <span>{successMsg}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="reset-email">Email Address</label>
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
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
            {submitting ? 'Sending link...' : 'Send Reset Link'}
          </button>
        </form>

        <div className="auth-footer-switch">
          Remembered your password?{' '}
          <Link to="/login" className="auth-link">
            Back to Log in
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ResetPasswordPage;
