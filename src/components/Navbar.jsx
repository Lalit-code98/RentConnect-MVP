import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import './Navbar.css';

function Navbar() {
  const { isAuthenticated, user, profile, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { language, languages, setLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const closeMenu = () => setMobileMenuOpen(false);

  const handleLogout = async () => {
    closeMenu();
    await logout();
    navigate('/');
  };

  const displayName = profile?.fullName || user?.displayName || user?.email?.split('@')[0] || 'Account';

  return (
    <header className="navbar">
      <div className="container navbar-container">
        <Link to="/" className="navbar-logo" aria-label={t('nav.homeAria')} onClick={closeMenu}>
          <div className="logo-badge">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
          <span className="logo-title brand-name" dir="ltr">
            Rent<span className="logo-accent">Connect</span>
          </span>
        </Link>

        <nav className={`navbar-links ${mobileMenuOpen ? 'menu-open' : ''}`} aria-label={t('nav.navAria')}>
          <NavLink
            to="/"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeMenu}
            end
          >
            {t('nav.home')}
          </NavLink>
          <NavLink
            to="/properties"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeMenu}
          >
            {t('nav.findProperty')}
          </NavLink>

          {isAuthenticated ? (
            <>
              <NavLink
                to="/favorites"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                {t('nav.saved')}
              </NavLink>
              <NavLink
                to="/my-visits"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                {t('nav.visits')}
              </NavLink>
              <NavLink
                to="/dashboard"
                className={({ isActive }) => `nav-link nav-cta-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                {t('nav.dashboard')}
              </NavLink>
              <NavLink
                to="/profile"
                className={({ isActive }) => `nav-user-pill ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
                title={t('nav.viewEditProfileTitle')}
              >
                <span className="nav-avatar">{displayName.charAt(0).toUpperCase()}</span>
                <span className="nav-username">{displayName}</span>
              </NavLink>
              <button
                type="button"
                className="nav-logout-btn"
                onClick={handleLogout}
                id="nav-logout-btn"
              >
                {t('nav.logout')}
              </button>
            </>
          ) : (
            <div className="nav-auth-group">
              <NavLink
                to="/login"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
                id="nav-login-link"
              >
                {t('nav.logIn')}
              </NavLink>
              <Link
                to="/signup"
                className="nav-signup-btn"
                onClick={closeMenu}
                id="nav-signup-link"
              >
                {t('nav.signUp')}
              </Link>
            </div>
          )}
        </nav>

        <div className="navbar-actions">
          <div className="language-selector-wrap">
            <span className="language-globe-icon" aria-hidden="true">🌐</span>
            <select
              id="language-selector"
              className="language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label={t('nav.selectLanguageAria')}
              title={t('nav.languageLabel')}
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            id="theme-toggle-btn"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? t('nav.themeToLight') : t('nav.themeToDark')}
            title={isDark ? t('nav.themeToLight') : t('nav.themeToDark')}
          >
            {isDark ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
            <span className="theme-toggle-label">
              {isDark ? t('nav.themeLightShort') : t('nav.themeDarkShort')}
            </span>
          </button>

          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={t('nav.toggleMenuAria')}
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
