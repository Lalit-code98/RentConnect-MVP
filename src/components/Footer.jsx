import React from 'react';
import { Link } from 'react-router-dom';
import { ALL_CATEGORIES } from '../constants/propertyConstants';
import { useLanguage } from '../context/LanguageContext';
import { getCategoryLabel } from '../utils/languageUtils';
import './Footer.css';

function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="footer">
      <div className="container footer-content">
        <div className="footer-top">
          <div className="footer-brand">
            <div className="footer-logo">
              <div className="logo-badge-sm">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
              </div>
              <span className="brand-name" dir="ltr">Rent<span className="brand-accent">Connect</span></span>
            </div>
            <p className="footer-description">
              {t('footer.tagline')}
            </p>
          </div>

          <div className="footer-links-group">
            <span className="links-header">{t('footer.marketplaceHeader')}</span>
            <ul className="links-list">
              <li><Link to="/">{t('footer.home')}</Link></li>
              <li><Link to="/properties?type=rent">{t('footer.rentProperty')}</Link></li>
              <li><Link to="/properties?type=sale">{t('footer.buyProperty')}</Link></li>
              <li><Link to="/dashboard">{t('footer.ownerDashboard')}</Link></li>
            </ul>
          </div>

          <div className="footer-links-group">
            <span className="links-header">{t('footer.categoriesHeader')}</span>
            <ul className="links-list">
              {ALL_CATEGORIES.map((category) => (
                <li key={category}>
                  <Link to={`/properties?category=${encodeURIComponent(category)}`}>
                    {getCategoryLabel(category, t)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>{t('footer.copyright', { year: new Date().getFullYear() })}</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
