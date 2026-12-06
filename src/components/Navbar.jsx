import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { SUPPORTED_LANGUAGES } from '../utils/languageUtils';
import {
  BrandMarkIcon,
  GlobeIcon,
  SunIcon,
  MoonIcon,
  MenuIcon,
  CloseIcon,
  ChevronDownIcon,
  UserIcon,
  LogOutIcon,
  HeartIcon,
  CalendarIcon,
  BuildingIcon,
} from './Icons';
import './Navbar.css';

function Navbar() {
  const { user, profile, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  const displayName =
    profile?.fullName ||
    user?.displayName ||
    user?.email?.split('@')[0] ||
    t('common.ownerFallback');

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'RC';

  const closeAllMenus = () => {
    setMobileMenuOpen(false);
    setAccountOpen(false);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setAccountOpen(false);
        setMobileMenuOpen(false);
      }
    };

    const handleClickOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    closeAllMenus();
    await logout();
    navigate('/');
  };

  return (
    <header className="navbar-wrapper">
      <div className="navbar-inner">
        <Link
          to="/"
          className="navbar-brand"
          aria-label={t('nav.homeAria')}
          onClick={closeAllMenus}
        >
          <span className="brand-mark-box" aria-hidden="true">
            <BrandMarkIcon size={24} />
          </span>
          <span className="brand-wordmark brand-name">RentConnect</span>
        </Link>

        <nav className="navbar-links" aria-label={t('nav.navAria')}>
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            onClick={closeAllMenus}
          >
            {t('nav.home')}
          </NavLink>
          <NavLink
            to="/properties"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            onClick={closeAllMenus}
          >
            {t('nav.findProperty')}
          </NavLink>

          {user && (
            <>
              <NavLink
                to="/favorites"
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                onClick={closeAllMenus}
              >
                {t('nav.saved')}
              </NavLink>
              <NavLink
                to="/my-visits"
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                onClick={closeAllMenus}
              >
                {t('nav.visits')}
              </NavLink>
              <NavLink
                to="/dashboard"
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                onClick={closeAllMenus}
              >
                {t('nav.dashboard')}
              </NavLink>
            </>
          )}
        </nav>

        <div className="navbar-utilities">
          <div className="lang-select-wrap">
            <GlobeIcon size={15} className="lang-globe-icon" />
            <select
              id="language-selector"
              className="lang-select"
              aria-label={t('nav.selectLanguageAria')}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName}
                </option>
              ))}
            </select>
          </div>

          <button
            id="theme-toggle-btn"
            type="button"
            className="icon-utility-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t('nav.themeToLight') : t('nav.themeToDark')}
            title={theme === 'dark' ? t('nav.themeToLight') : t('nav.themeToDark')}
          >
            {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
          </button>

          {user ? (
            <div className="account-menu-wrap desktop-only" ref={accountRef}>
              <button
                type="button"
                className="account-trigger-btn"
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                onClick={() => setAccountOpen((prev) => !prev)}
                title={t('nav.viewEditProfileTitle')}
              >
                {profile?.profileImage || user?.photoURL ? (
                  <img
                    src={profile?.profileImage || user?.photoURL}
                    alt={displayName}
                    className="account-avatar-img"
                  />
                ) : (
                  <span className="account-initials">{initials}</span>
                )}
                <span className="account-name-text">{displayName}</span>
                <ChevronDownIcon size={15} />
              </button>

              {accountOpen && (
                <div className="account-dropdown" role="menu">
                  <div className="account-dropdown-header">
                    <span className="account-dropdown-name">{displayName}</span>
                    {user?.email && (
                      <span className="account-dropdown-email ltr-isolate">{user.email}</span>
                    )}
                  </div>

                  <Link
                    to="/profile"
                    role="menuitem"
                    className="account-dropdown-item"
                    onClick={closeAllMenus}
                  >
                    <UserIcon size={15} />
                    <span>{t('nav.profileMenu')}</span>
                  </Link>
                  <Link
                    to="/favorites"
                    role="menuitem"
                    className="account-dropdown-item"
                    onClick={closeAllMenus}
                  >
                    <HeartIcon size={15} />
                    <span>{t('nav.saved')}</span>
                  </Link>
                  <Link
                    to="/my-visits"
                    role="menuitem"
                    className="account-dropdown-item"
                    onClick={closeAllMenus}
                  >
                    <CalendarIcon size={15} />
                    <span>{t('nav.visits')}</span>
                  </Link>
                  <Link
                    to="/dashboard"
                    role="menuitem"
                    className="account-dropdown-item"
                    onClick={closeAllMenus}
                  >
                    <BuildingIcon size={15} />
                    <span>{t('nav.dashboard')}</span>
                  </Link>

                  <div className="account-dropdown-divider" />

                  <button
                    id="nav-logout-btn"
                    type="button"
                    role="menuitem"
                    className="account-dropdown-item account-logout-item"
                    onClick={handleLogout}
                  >
                    <LogOutIcon size={15} />
                    <span>{t('nav.logout')}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-nav-actions desktop-only">
              <Link
                id="nav-login-link"
                to="/login"
                className="ee-btn ee-btn-ghost nav-auth-btn"
                onClick={closeAllMenus}
              >
                {t('nav.logIn')}
              </Link>
              <Link
                id="nav-signup-link"
                to="/signup"
                className="ee-btn ee-btn-primary nav-auth-btn"
                onClick={closeAllMenus}
              >
                {t('nav.signUp')}
              </Link>
            </div>
          )}

          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={t('nav.toggleMenuAria')}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="mobile-drawer" role="navigation" aria-label={t('nav.navAria')}>
          <div className="mobile-drawer-links">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `mobile-nav-link${isActive ? ' active' : ''}`}
              onClick={closeAllMenus}
            >
              {t('nav.home')}
            </NavLink>
            <NavLink
              to="/properties"
              className={({ isActive }) => `mobile-nav-link${isActive ? ' active' : ''}`}
              onClick={closeAllMenus}
            >
              {t('nav.findProperty')}
            </NavLink>

            {user ? (
              <>
                <NavLink
                  to="/favorites"
                  className={({ isActive }) => `mobile-nav-link${isActive ? ' active' : ''}`}
                  onClick={closeAllMenus}
                >
                  {t('nav.saved')}
                </NavLink>
                <NavLink
                  to="/my-visits"
                  className={({ isActive }) => `mobile-nav-link${isActive ? ' active' : ''}`}
                  onClick={closeAllMenus}
                >
                  {t('nav.visits')}
                </NavLink>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) => `mobile-nav-link${isActive ? ' active' : ''}`}
                  onClick={closeAllMenus}
                >
                  {t('nav.dashboard')}
                </NavLink>
                <NavLink
                  to="/profile"
                  className={({ isActive }) => `mobile-nav-link${isActive ? ' active' : ''}`}
                  onClick={closeAllMenus}
                >
                  {t('nav.profileMenu')}
                </NavLink>
              </>
            ) : (
              <div className="mobile-auth-grid">
                <Link
                  to="/login"
                  className="ee-btn ee-btn-secondary"
                  onClick={closeAllMenus}
                >
                  {t('nav.logIn')}
                </Link>
                <Link
                  to="/signup"
                  className="ee-btn ee-btn-primary"
                  onClick={closeAllMenus}
                >
                  {t('nav.signUp')}
                </Link>
              </div>
            )}
          </div>

          {user && (
            <div className="mobile-drawer-footer">
              <div className="mobile-user-meta">
                <span className="account-initials">{initials}</span>
                <div>
                  <div className="mobile-user-name">{displayName}</div>
                  {user?.email && <div className="mobile-user-email ltr-isolate">{user.email}</div>}
                </div>
              </div>
              <button
                id="nav-logout-btn-mobile"
                type="button"
                className="ee-btn ee-btn-secondary mobile-logout-btn"
                onClick={handleLogout}
              >
                <LogOutIcon size={16} />
                <span>{t('nav.logout')}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

export default Navbar;
