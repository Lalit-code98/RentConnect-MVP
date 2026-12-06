import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CATEGORIES,
  ALL_CATEGORIES,
  TRANSACTION_TYPES,
  RENTAL_ONLY_CATEGORIES,
} from '../constants/propertyConstants';
import { getProperties } from '../services/propertyService';
import { getUserFavoriteIds, toggleFavorite } from '../services/favoriteService';
import { normalizeProperty } from '../utils/propertyNormalizer';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getCategoryLabel } from '../utils/languageUtils';
import PropertyCard from '../components/PropertyCard';
import OwnerContactModal from '../components/OwnerContactModal';
import {
  SearchIcon,
  BuildingIcon,
  BedIcon,
  HomeIcon,
  LayersIcon,
  UsersIcon,
  MapPinIcon,
  RupeeBadgeIcon,
  CalendarIcon,
  ArrowRightIcon,
} from '../components/Icons';
import './HomePage.css';

function HomePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [locationQuery, setLocationQuery] = useState('');
  const [transactionIntent, setTransactionIntent] = useState(TRANSACTION_TYPES.RENT);
  const [properties, setProperties] = useState([]);
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [favoriteIds, setFavoriteIds] = useState(() => new Set());
  const [selectedProperty, setSelectedProperty] = useState(null);

  useEffect(() => {
    let mounted = true;
    getProperties()
      .then(({ data: list }) => {
        if (mounted) {
          setProperties(list || []);
          setLoadingProperties(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setLoadingProperties(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!user?.uid) return undefined;
    let mounted = true;
    getUserFavoriteIds(user.uid)
      .then((ids) => {
        if (mounted) setFavoriteIds(ids);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [user?.uid]);

  const activeFavoriteIds = user?.uid ? favoriteIds : new Set();

  const categoryCounts = useMemo(() => {
    const counts = {
      [CATEGORIES.COMMERCIAL]: 0,
      [CATEGORIES.ROOM]: 0,
      [CATEGORIES.PG_HOSTEL]: 0,
      [CATEGORIES.FLAT_APARTMENT]: 0,
      [CATEGORIES.INDEPENDENT_HOUSE]: 0,
    };

    for (const raw of properties) {
      const p = normalizeProperty(raw);
      if (p && counts[p.category] !== undefined) {
        counts[p.category] += 1;
      }
    }
    return counts;
  }, [properties]);

  const featuredListings = useMemo(() => {
    if (!properties.length) return [];
    const normalizedList = properties.map((item) => normalizeProperty(item)).filter(Boolean);
    const availableFirst = normalizedList.filter((item) => item.availability === 'available');
    const source = availableFirst.length >= 3 ? availableFirst : normalizedList;
    return source.slice(0, 3);
  }, [properties]);

  const handleToggleFavorite = async (propertyId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const isCurrentlyFavorite = favoriteIds.has(propertyId);
    try {
      const nowSaved = await toggleFavorite(user.uid, propertyId, isCurrentlyFavorite);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (nowSaved) next.add(propertyId);
        else next.delete(propertyId);
        return next;
      });
    } catch {
      // Keep current list on failure
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set('transactionType', transactionIntent);
    if (locationQuery.trim()) {
      params.set('location', locationQuery.trim());
    }
    navigate(`/properties?${params.toString()}`);
  };

  const renderCategoryIcon = (category) => {
    switch (category) {
      case CATEGORIES.COMMERCIAL:
        return <BuildingIcon size={20} />;
      case CATEGORIES.ROOM:
        return <BedIcon size={20} />;
      case CATEGORIES.PG_HOSTEL:
        return <UsersIcon size={20} />;
      case CATEGORIES.FLAT_APARTMENT:
        return <LayersIcon size={20} />;
      default:
        return <HomeIcon size={20} />;
    }
  };

  return (
    <div className="home-page">
      {/* Editorial Hero Section */}
      <section className="hero-section">
        <div className="ee-container hero-container">
          <div className="hero-content">
            <span className="eyebrow-label hero-eyebrow">
              <span>{t('auth.editorialEyebrow')}</span>
            </span>

            <h1 className="editorial-heading hero-title">
              {t('home.heroPrefix')} <span className="hero-highlight">{t('home.heroHighlight')}</span>
            </h1>

            <p className="hero-subtitle">{t('home.heroSubtitle')}</p>

            <div className="hero-intent-tabs" role="tablist" aria-label={t('home.intentAria')}>
              <button
                id="home-intent-rent"
                type="button"
                role="tab"
                aria-selected={transactionIntent === TRANSACTION_TYPES.RENT}
                className={`intent-tab-btn${transactionIntent === TRANSACTION_TYPES.RENT ? ' active' : ''}`}
                onClick={() => setTransactionIntent(TRANSACTION_TYPES.RENT)}
              >
                {t('home.forRent')}
              </button>
              <button
                id="home-intent-sale"
                type="button"
                role="tab"
                aria-selected={transactionIntent === TRANSACTION_TYPES.SALE}
                className={`intent-tab-btn${transactionIntent === TRANSACTION_TYPES.SALE ? ' active' : ''}`}
                onClick={() => setTransactionIntent(TRANSACTION_TYPES.SALE)}
              >
                {t('home.forSaleBuy')}
              </button>
            </div>

            <form className="hero-search-form" onSubmit={handleSearch}>
              <div className="hero-search-input-wrap">
                <SearchIcon size={18} className="hero-search-icon" />
                <input
                  id="location-search"
                  type="text"
                  className="hero-search-input"
                  placeholder={t('home.shortLocationPlaceholder')}
                  aria-label={t('home.locationPlaceholder')}
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                />
              </div>
              <button type="submit" className="ee-btn ee-btn-primary hero-search-btn">
                <span>{t('home.searchProperty')}</span>
                <ArrowRightIcon size={16} />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Featured Curated Spaces */}
      {!loadingProperties && featuredListings.length > 0 && (
        <section className="featured-section">
          <div className="ee-container">
            <div className="featured-header">
              <div>
                <span className="eyebrow-label">{t('home.featuredTag')}</span>
                <h2 className="editorial-heading section-heading">{t('home.featuredTitle')}</h2>
                <p className="section-subtext">{t('home.featuredDesc')}</p>
              </div>
              <Link to="/properties" className="ee-btn ee-btn-secondary featured-all-btn">
                <span>{t('home.viewAllListings')}</span>
                <ArrowRightIcon size={15} />
              </Link>
            </div>

            <div className="featured-grid">
              {featuredListings.map((prop) => (
                <PropertyCard
                  key={prop.id}
                  property={prop}
                  isSaved={activeFavoriteIds.has(prop.id)}
                  onToggleSave={handleToggleFavorite}
                  onContactClick={(item) => setSelectedProperty(item)}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Primary Entry Categories */}
      <section className="categories-section">
        <div className="ee-container">
          <div className="section-header-block">
            <span className="eyebrow-label">{t('home.sectionTag')}</span>
            <h2 className="editorial-heading section-heading">{t('home.sectionTitle')}</h2>
            <p className="section-subtext">{t('home.sectionDesc')}</p>
          </div>

          <div className="entry-cards-grid">
            <div className="entry-card">
              <div className="entry-card-top">
                <div className="entry-icon-box">
                  <BuildingIcon size={24} />
                </div>
                <span className="entry-badge">{t('home.commercialBadge')}</span>
              </div>
              <h3 className="editorial-heading">{t('home.commercialTitle')}</h3>
              <p>{t('home.commercialDesc')}</p>
              <Link
                id="category-commercial-shop"
                to={`/properties?category=${encodeURIComponent(CATEGORIES.COMMERCIAL)}&transactionType=${transactionIntent}`}
                className="entry-card-link"
              >
                <span>{t('home.browseCommercial')}</span>
                <ArrowRightIcon size={15} />
              </Link>
            </div>

            <div className="entry-card">
              <div className="entry-card-top">
                <div className="entry-icon-box">
                  <BedIcon size={24} />
                </div>
                <span className="entry-badge">{t('home.roomBadge')}</span>
              </div>
              <h3 className="editorial-heading">{t('home.roomTitle')}</h3>
              <p>{t('home.roomDesc')}</p>
              <Link
                id="category-room-pg"
                to={`/properties?category=${encodeURIComponent(CATEGORIES.ROOM)}&transactionType=${transactionIntent}`}
                className="entry-card-link"
              >
                <span>{t('home.browseRoomsPgs')}</span>
                <ArrowRightIcon size={15} />
              </Link>
            </div>
          </div>

          <div className="all-categories-grid" aria-label={t('home.allCategoriesAria')}>
            {ALL_CATEGORIES.map((category) => {
              const isPgSaleDisabled =
                transactionIntent === TRANSACTION_TYPES.SALE &&
                RENTAL_ONLY_CATEGORIES.includes(category);
              const targetTransaction = isPgSaleDisabled
                ? TRANSACTION_TYPES.RENT
                : transactionIntent;
              const categoryLabel = getCategoryLabel(category, t);

              return (
                <Link
                  key={category}
                  to={`/properties?category=${encodeURIComponent(category)}&transactionType=${targetTransaction}`}
                  className={`category-tile${isPgSaleDisabled ? ' category-tile-note' : ''}`}
                  title={
                    isPgSaleDisabled
                      ? t('home.pgRentOnlyTooltip')
                      : t('home.browseCategoryTooltip', { category: categoryLabel })
                  }
                >
                  <span className="category-tile-icon">{renderCategoryIcon(category)}</span>
                  <span className="category-tile-body">
                    <span className="category-tile-name">{categoryLabel}</span>
                    <span className="category-tile-meta tabular-nums">
                      {isPgSaleDisabled
                        ? t('home.rentOnlyTag')
                        : t('home.listingsCount', { count: categoryCounts[category] || 0 })}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Value Proposition Strip */}
      <section className="trust-section">
        <div className="ee-container">
          <div className="trust-grid">
            <div className="trust-item">
              <div className="trust-icon-box">
                <MapPinIcon size={20} />
              </div>
              <h3>{t('home.feature1Title')}</h3>
              <p>{t('home.feature1Desc')}</p>
            </div>

            <div className="trust-item">
              <div className="trust-icon-box">
                <RupeeBadgeIcon size={20} />
              </div>
              <h3>{t('home.feature2Title')}</h3>
              <p>{t('home.feature2Desc')}</p>
            </div>

            <div className="trust-item">
              <div className="trust-icon-box">
                <CalendarIcon size={20} />
              </div>
              <h3>{t('home.feature3Title')}</h3>
              <p>{t('home.feature3Desc')}</p>
            </div>
          </div>
        </div>
      </section>

      {selectedProperty && (
        <OwnerContactModal
          property={selectedProperty}
          onClose={() => setSelectedProperty(null)}
        />
      )}
    </div>
  );
}

export default HomePage;
