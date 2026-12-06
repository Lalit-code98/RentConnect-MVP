import React from 'react';
import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div
      className="container"
      style={{
        padding: '4.5rem 1.25rem',
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <div
        id="not-found-page"
        style={{
          maxWidth: 520,
          width: '100%',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-xl)',
          padding: '3rem 2rem',
          textAlign: 'center',
          boxShadow: 'var(--shadow-sm)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.9rem',
        }}
      >
        <span
          style={{
            fontSize: '0.8rem',
            fontWeight: 800,
            color: 'var(--primary-color)',
            backgroundColor: 'var(--tint-info-bg)',
            border: '1px solid var(--tint-info-border)',
            padding: '0.25rem 0.75rem',
            borderRadius: '9999px',
          }}
        >
          404 • Page Not Found
        </span>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--secondary-color)' }}>
          We couldn&apos;t find that page
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.55 }}>
          The link you followed may be broken or the page may have moved. You can return home or browse verified property listings.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
          <Link
            to="/"
            id="not-found-home-btn"
            style={{
              padding: '0.75rem 1.4rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--primary-color)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.92rem',
            }}
          >
            Return to Home
          </Link>
          <Link
            to="/properties"
            id="not-found-browse-btn"
            style={{
              padding: '0.75rem 1.4rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
              color: 'var(--secondary-color)',
              fontWeight: 600,
              fontSize: '0.92rem',
            }}
          >
            Browse Properties
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
