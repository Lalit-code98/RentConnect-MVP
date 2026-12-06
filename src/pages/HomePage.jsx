import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CATEGORIES,
  ALL_CATEGORIES,
  TRANSACTION_TYPES,
  RENTAL_ONLY_CATEGORIES,
} from '../constants/propertyConstants';
import { useLanguage } from '../context/LanguageContext';
import { getCategoryLabel } from '../utils/languageUtils';
import { getProperties, mockProperties } from '../services/propertyService';
import { normalizeProperty, matchesCategoryFilter } from '../utils/propertyNormalizer';
import './HomePage.css';

function HomePage() {
  const { t } = useLanguage();
  const [locationQuery, setLocationQuery] = useState('');
  const [intent, setIntent] = useState(TRANSACTION_TYPES.RENT);
  const [properties, setProperties] = useState(() =>
    mockProperties.map((p) => normalizeProperty(p, p.id)).filter(Boolean)
  );
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    async function loadCounts() {
      try {
        const res = await getProperties();
        if (isMounted && res.data) {
          setProperties(res.data);
        }
      } catch (err) {
        console.error('Error fetching properties on home:', err);
      }
    }
    loadCounts();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set('type', intent);
    if (locationQuery.trim()) {
      params.set('location', locationQuery.trim());
    }
    navigate(`/properties?${params.toString()}`);
  };

  const handleCategoryClick = (category, overrideType = null) => {
    const typeToUse = overrideType || intent;
    const params = new URLSearchParams();
    params.set('category', category);
    if (RENTAL_ONLY_CATEGORIES.includes(category)) {
      params.set('type', TRANSACTION_TYPES.RENT);
    } else if (typeToUse) {
      params.set('type', typeToUse);
    }
    navigate(`/properties?${params.toString()}`);
  };

  const countForCategory = (cat) =>
    properties.filter((p) => matchesCategoryFilter(p, cat)).length;

  return (
    <div className="home-container">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-wrapper">
          <h1 className="hero-heading">
            {t('home.heroPrefix')} <span className="highlight">{t('home.heroHighlight')}</span>
          </h1>

          <p className="hero-subtitle">
            {t('home.heroSubtitle')}
          </p>

          {/* Rent / Buy Intent Toggle */}
          <div className="hero-intent-tabs" role="tablist" aria-label={t('home.intentAria')}>
            <button
              type="button"
              id="home-intent-rent"
              role="tab"
              aria-selected={intent === TRANSACTION_TYPES.RENT}
              className={`intent-tab-btn ${intent === TRANSACTION_TYPES.RENT ? 'active' : ''}`}
              onClick={() => setIntent(TRANSACTION_TYPES.RENT)}
            >
              {t('home.forRent')}
            </button>
            <button
              type="button"
              id="home-intent-sale"
              role="tab"
              aria-selected={intent === TRANSACTION_TYPES.SALE}
              className={`intent-tab-btn ${intent === TRANSACTION_TYPES.SALE ? 'active' : ''}`}
              onClick={() => setIntent(TRANSACTION_TYPES.SALE)}
            >
              {t('home.forSaleBuy')}
            </button>
          </div>

          {/* Location Search Input & Search Property Button */}
          <form className="search-form" onSubmit={handleSearch}>
            <div className="search-input-wrapper">
              <span className="search-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </span>
              <input
                type="text"
                id="location-search"
                className="location-input"
                placeholder={t('home.locationPlaceholder')}
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
              />
            </div>
            <button type="submit" className="search-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              {t('home.searchProperty')}
            </button>
          </form>
        </div>
      </section>

      {/* Primary Category Cards */}
      <section className="categories-section container">
        <div className="section-header">
          <span className="section-tag">{t('home.sectionTag')}</span>
          <h2 className="section-title">{t('home.sectionTitle')}</h2>
          <p className="section-desc">
            {t('home.sectionDesc')}
          </p>
        </div>

        <div className="category-cards-grid">
          {/* Card 1: Find a Commercial Shop */}
          <div
            className="category-card commercial-card"
            onClick={() => handleCategoryClick(CATEGORIES.COMMERCIAL)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && handleCategoryClick(CATEGORIES.COMMERCIAL)}
            id="category-commercial-shop"
          >
            <div className="card-top">
              <div className="card-icon-wrapper commercial-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                  <path d="M7 8h10" />
                  <path d="M7 12h5" />
                </svg>
              </div>
              <span className="category-badge shop-badge">{t('home.commercialBadge')}</span>
            </div>

            <div className="card-body">
              <h3 className="card-title">{t('home.commercialTitle')}</h3>
              <p className="card-description">
                {t('home.commercialDesc')}
              </p>
            </div>

            <div className="card-footer">
              <span className="card-action-link">
                {t('home.browseCommercial', { count: countForCategory(CATEGORIES.COMMERCIAL) })}
                <svg className="rtl-flip-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </span>
            </div>
          </div>

          {/* Card 2: Find a Room / PG */}
          <div
            className="category-card room-card"
            onClick={() => handleCategoryClick(CATEGORIES.PG_HOSTEL, TRANSACTION_TYPES.RENT)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) =>
              e.key === 'Enter' && handleCategoryClick(CATEGORIES.PG_HOSTEL, TRANSACTION_TYPES.RENT)
            }
            id="category-room-pg"
          >
            <div className="card-top">
              <div className="card-icon-wrapper room-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 4v16" />
                  <path d="M2 8h18a2 2 0 0 1 2 2v10" />
                  <path d="M2 17h20" />
                  <path d="M6 8v9" />
                </svg>
              </div>
              <span className="category-badge room-badge">{t('home.roomBadge')}</span>
            </div>

            <div className="card-body">
              <h3 className="card-title">{t('home.roomTitle')}</h3>
              <p className="card-description">
                {t('home.roomDesc')}
              </p>
            </div>

            <div className="card-footer">
              <span className="card-action-link">
                {t('home.browseRoomsPgs', {
                  count: countForCategory(CATEGORIES.ROOM) + countForCategory(CATEGORIES.PG_HOSTEL),
                })}
                <svg className="rtl-flip-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </span>
            </div>
          </div>
        </div>

        {/* All 5 Marketplace Categories Strip */}
        <div className="all-categories-strip" aria-label={t('home.allCategoriesAria')}>
          {ALL_CATEGORIES.map((category) => {
            const isRentalOnly = RENTAL_ONLY_CATEGORIES.includes(category);
            const disabledForBuy = intent === TRANSACTION_TYPES.SALE && isRentalOnly;
            const catLabel = getCategoryLabel(category, t);
            return (
              <button
                key={category}
                type="button"
                className={`category-chip-card ${disabledForBuy ? 'chip-disabled' : ''}`}
                disabled={disabledForBuy}
                onClick={() => handleCategoryClick(category)}
                title={
                  disabledForBuy
                    ? t('home.pgRentOnlyTooltip')
                    : t('home.browseCategoryTooltip', { category: catLabel })
                }
              >
                <span className="chip-cat-name">{catLabel}</span>
                <span className="chip-cat-meta">
                  {disabledForBuy
                    ? t('home.rentOnlyTag')
                    : t('home.listingsCount', { count: countForCategory(category) })}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Trust & Highlights Section */}
      <section className="features-preview container">
        <div className="preview-grid">
          <div className="preview-item">
            <div className="preview-icon">📍</div>
            <div className="preview-text">
              <h4>{t('home.feature1Title')}</h4>
              <p>{t('home.feature1Desc')}</p>
            </div>
          </div>
          <div className="preview-item">
            <div className="preview-icon">💰</div>
            <div className="preview-text">
              <h4>{t('home.feature2Title')}</h4>
              <p>{t('home.feature2Desc')}</p>
            </div>
          </div>
          <div className="preview-item">
            <div className="preview-icon">📅</div>
            <div className="preview-text">
              <h4>{t('home.feature3Title')}</h4>
              <p>{t('home.feature3Desc')}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
