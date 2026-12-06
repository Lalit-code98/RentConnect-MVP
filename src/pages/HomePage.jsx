import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CATEGORIES,
  ALL_CATEGORIES,
  TRANSACTION_TYPES,
  RENTAL_ONLY_CATEGORIES,
} from '../constants/propertyConstants';
import { getProperties, mockProperties } from '../services/propertyService';
import { normalizeProperty, matchesCategoryFilter } from '../utils/propertyNormalizer';
import './HomePage.css';

function HomePage() {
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
            Find the Right <span className="highlight">Space for You</span>
          </h1>

          <p className="hero-subtitle">
            RentConnect connects property owners directly with individuals and businesses looking
            to rent or buy commercial shops, rooms, PGs, flats, and houses with zero middlemen.
          </p>

          {/* Rent / Buy Intent Toggle */}
          <div className="hero-intent-tabs" role="tablist" aria-label="Property transaction type">
            <button
              type="button"
              id="home-intent-rent"
              role="tab"
              aria-selected={intent === TRANSACTION_TYPES.RENT}
              className={`intent-tab-btn ${intent === TRANSACTION_TYPES.RENT ? 'active' : ''}`}
              onClick={() => setIntent(TRANSACTION_TYPES.RENT)}
            >
              For Rent
            </button>
            <button
              type="button"
              id="home-intent-sale"
              role="tab"
              aria-selected={intent === TRANSACTION_TYPES.SALE}
              className={`intent-tab-btn ${intent === TRANSACTION_TYPES.SALE ? 'active' : ''}`}
              onClick={() => setIntent(TRANSACTION_TYPES.SALE)}
            >
              For Sale (Buy)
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
                placeholder="Search city, locality, or pincode (e.g. Adajan, Vesu, Surat, 395009)..."
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
              />
            </div>
            <button type="submit" className="search-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              Search Property
            </button>
          </form>
        </div>
      </section>

      {/* Primary Category Cards (Preserving Core Commercial & Room/PG Entrypoints + Full Category Strip) */}
      <section className="categories-section container">
        <div className="section-header">
          <span className="section-tag">Rental & Sale Categories</span>
          <h2 className="section-title">What type of space are you looking for?</h2>
          <p className="section-desc">
            Select a category to browse verified spaces for rent or purchase across every budget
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
              <span className="category-badge shop-badge">Commercial • Rent / Buy</span>
            </div>

            <div className="card-body">
              <h3 className="card-title">Find a Commercial Shop</h3>
              <p className="card-description">
                Explore retail shops, showrooms, boutique stores, clinics, and offices available for rent or sale.
              </p>
            </div>

            <div className="card-footer">
              <span className="card-action-link">
                Browse Commercial Shops ({countForCategory(CATEGORIES.COMMERCIAL)})
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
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
              <span className="category-badge room-badge">Residential • Rent Only (PG)</span>
            </div>

            <div className="card-body">
              <h3 className="card-title">Find a Room / PG</h3>
              <p className="card-description">
                Discover furnished single & shared rooms, student hostels, and PG accommodations with meals and WiFi.
              </p>
            </div>

            <div className="card-footer">
              <span className="card-action-link">
                Browse Rooms & PGs ({countForCategory(CATEGORIES.ROOM) + countForCategory(CATEGORIES.PG_HOSTEL)})
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </span>
            </div>
          </div>
        </div>

        {/* All 5 Marketplace Categories Strip */}
        <div className="all-categories-strip" aria-label="Browse all five property categories">
          {ALL_CATEGORIES.map((category) => {
            const isRentalOnly = RENTAL_ONLY_CATEGORIES.includes(category);
            const disabledForBuy = intent === TRANSACTION_TYPES.SALE && isRentalOnly;
            return (
              <button
                key={category}
                type="button"
                className={`category-chip-card ${disabledForBuy ? 'chip-disabled' : ''}`}
                disabled={disabledForBuy}
                onClick={() => handleCategoryClick(category)}
                title={disabledForBuy ? 'PG / Hostel is available for rent only' : `Browse ${category}`}
              >
                <span className="chip-cat-name">{category}</span>
                <span className="chip-cat-meta">
                  {disabledForBuy ? 'Rent Only' : `${countForCategory(category)} listings`}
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
              <h4>City, Locality & Pincode Search</h4>
              <p>Filter properties by city, neighborhood, full address, or 6-digit pincode</p>
            </div>
          </div>
          <div className="preview-item">
            <div className="preview-icon">💰</div>
            <div className="preview-text">
              <h4>Rent & Purchase Budgets</h4>
              <p>Switch seamlessly between monthly rent budgets and property purchase prices</p>
            </div>
          </div>
          <div className="preview-item">
            <div className="preview-icon">📅</div>
            <div className="preview-text">
              <h4>Verified Visit Requests</h4>
              <p>Save favorites, book on-site visits, and track owner confirmations in real time</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
