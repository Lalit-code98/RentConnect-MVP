import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { CATEGORIES } from '../constants/propertyConstants';
import { BrandMarkIcon } from './Icons';
import './Footer.css';

function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-brand-col">
          <div className="footer-brand-row">
            <span className="footer-mark" aria-hidden="true">
              <BrandMarkIcon size={20} />
            </span>
            <h3 className="brand-wordmark brand-name">RentConnect</h3>
          </div>
          <p>{t('footer.tagline')}</p>
        </div>

        <div className="footer-links-col">
          <h4>{t('footer.marketplaceHeader')}</h4>
          <ul>
            <li>
              <Link to="/">{t('footer.home')}</Link>
            </li>
            <li>
              <Link to="/properties?transactionType=rent">{t('footer.rentProperty')}</Link>
            </li>
            <li>
              <Link to="/properties?transactionType=sale">{t('footer.buyProperty')}</Link>
            </li>
            <li>
              <Link to="/dashboard">{t('footer.ownerDashboard')}</Link>
            </li>
          </ul>
        </div>

        <div className="footer-links-col">
          <h4>{t('footer.categoriesHeader')}</h4>
          <ul>
            <li>
              <Link to={`/properties?category=${encodeURIComponent(CATEGORIES.COMMERCIAL)}`}>
                {t('enums.categoryCommercial')}
              </Link>
            </li>
            <li>
              <Link to={`/properties?category=${encodeURIComponent(CATEGORIES.ROOM)}`}>
                {t('enums.categoryRoom')}
              </Link>
            </li>
            <li>
              <Link to={`/properties?category=${encodeURIComponent(CATEGORIES.PG_HOSTEL)}`}>
                {t('enums.categoryPgHostel')}
              </Link>
            </li>
            <li>
              <Link to={`/properties?category=${encodeURIComponent(CATEGORIES.FLAT_APARTMENT)}`}>
                {t('enums.categoryFlat')}
              </Link>
            </li>
            <li>
              <Link to={`/properties?category=${encodeURIComponent(CATEGORIES.INDEPENDENT_HOUSE)}`}>
                {t('enums.categoryHouse')}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <p>{t('footer.copyright')}</p>
      </div>
    </footer>
  );
}

export default Footer;
