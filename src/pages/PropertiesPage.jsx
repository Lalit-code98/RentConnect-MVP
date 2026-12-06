import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import {
  CATEGORIES,
  ALL_CATEGORIES,
  LEGACY_RESIDENTIAL_CATEGORY,
  TRANSACTION_TYPES,
  RENTAL_ONLY_CATEGORIES,
  AVAILABILITY_STATUS,
  formatINR,
} from '../constants/propertyConstants';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getCategoryLabel } from '../utils/languageUtils';
import { getProperties } from '../services/propertyService';
import { getUserFavoriteIds, toggleFavorite } from '../services/favoriteService';
import { matchesCategoryFilter } from '../utils/propertyNormalizer';
import PropertyCard from '../components/PropertyCard';
import OwnerContactModal from '../components/OwnerContactModal';
import './PropertiesPage.css';

const RENT_BUDGET_PRESETS = [
  { key: 'properties.presetRent1', min: '5000', max: '10000' },
  { key: 'properties.presetRent2', min: '10000', max: '20000' },
  { key: 'properties.presetRent3', min: '0', max: '7000' },
];

const SALE_BUDGET_PRESETS = [
  { key: 'properties.presetSale1', min: '0', max: '2500000' },
  { key: 'properties.presetSale2', min: '2500000', max: '5000000' },
  { key: 'properties.presetSale3', min: '5000000', max: '' },
];

function PropertiesPage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [favoriteBusyId, setFavoriteBusyId] = useState('');

  // Normalize URL transaction type parameter
  const resolveTransactionType = (param) => {
    if (!param) return 'All';
    const lower = param.toLowerCase();
    if (lower === 'rent' || lower === 'rental') return TRANSACTION_TYPES.RENT;
    if (lower === 'sale' || lower === 'buy') return TRANSACTION_TYPES.SALE;
    return 'All';
  };

  // Normalize URL category parameter (supports all 5 categories + legacy string)
  const resolveCategory = (param) => {
    if (!param || param === 'All') return 'All';
    if (ALL_CATEGORIES.includes(param)) return param;
    if (param === LEGACY_RESIDENTIAL_CATEGORY) return LEGACY_RESIDENTIAL_CATEGORY;

    const lower = param.toLowerCase();
    if (lower.includes('commercial') || lower.includes('shop')) return CATEGORIES.COMMERCIAL;
    if (lower.includes('pg') || lower.includes('hostel')) {
      return lower.includes('room') && lower.includes('residential')
        ? LEGACY_RESIDENTIAL_CATEGORY
        : CATEGORIES.PG_HOSTEL;
    }
    if (lower.includes('flat') || lower.includes('apartment')) return CATEGORIES.FLAT_APARTMENT;
    if (lower.includes('house') || lower.includes('villa')) return CATEGORIES.INDEPENDENT_HOUSE;
    if (lower.includes('room')) return CATEGORIES.ROOM;
    return 'All';
  };

  const transactionType = resolveTransactionType(searchParams.get('type'));
  const rawCategory = resolveCategory(searchParams.get('category'));
  const selectedCategory =
    transactionType === TRANSACTION_TYPES.SALE && RENTAL_ONLY_CATEGORIES.includes(rawCategory)
      ? 'All'
      : rawCategory;
  const locationSearch = searchParams.get('location') || '';
  const minRent = searchParams.get('min') || searchParams.get('minRent') || '';
  const maxRent = searchParams.get('max') || searchParams.get('maxRent') || '';
  const availabilityFilter = searchParams.get('availability') || 'All';

  // Properties Data State
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dataInfo, setDataInfo] = useState({
    source: 'local',
    isLive: false,
    reason: '',
  });

  const [selectedPropertyForContact, setSelectedPropertyForContact] = useState(null);

  // Fetch normalized properties from propertyService on mount
  useEffect(() => {
    let isMounted = true;
    async function loadPropertiesData() {
      setLoading(true);
      try {
        const result = await getProperties();
        if (isMounted) {
          setProperties(result.data || []);
          setDataInfo({
            source: result.source,
            isLive: result.isLive,
            reason: result.reason || '',
          });
        }
      } catch (err) {
        console.error('Failed to load properties:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadPropertiesData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Load user's favorites when signed in
  useEffect(() => {
    let isMounted = true;
    async function loadFavs() {
      if (!isAuthenticated || !user?.uid) {
        if (isMounted) setFavoriteIds(new Set());
        return;
      }
      try {
        const ids = await getUserFavoriteIds(user.uid);
        if (isMounted) setFavoriteIds(ids);
      } catch (err) {
        console.warn('Could not load favorites:', err.message);
      }
    }
    loadFavs();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user?.uid]);

  const handleToggleFavorite = async (property) => {
    if (!isAuthenticated || !user?.uid) {
      navigate('/login', { state: { from: routerLocation } });
      return;
    }
    const currentlyFav = favoriteIds.has(property.id);
    setFavoriteBusyId(property.id);
    try {
      const nextState = await toggleFavorite(user.uid, property.id, currentlyFav);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (nextState) next.add(property.id);
        else next.delete(property.id);
        return next;
      });
    } catch (err) {
      console.error('Failed to update favorite:', err);
    } finally {
      setFavoriteBusyId('');
    }
  };

  // Derived validation error from URL-synced budget bounds
  const parsedMin = parseFloat(minRent);
  const parsedMax = parseFloat(maxRent);
  let validationError = '';
  if (minRent !== '' && parsedMin < 0) {
    validationError = t('properties.errMinNegative');
  } else if (maxRent !== '' && parsedMax < 0) {
    validationError = t('properties.errMaxNegative');
  } else if (minRent !== '' && maxRent !== '' && parsedMin > parsedMax) {
    validationError = t('properties.errMinGreaterMax', {
      min: formatINR(parsedMin),
      max: formatINR(parsedMax),
    });
  }

  const updateFilterParam = (key, value, { replace = false, clearLegacyKey = null } = {}) => {
    const newParams = new URLSearchParams(searchParams);
    if (clearLegacyKey) {
      newParams.delete(clearLegacyKey);
    }
    if (!value || value === 'All') {
      newParams.delete(key);
    } else {
      newParams.set(key, value);
    }
    setSearchParams(newParams, { replace });
  };

  const handleTransactionChange = (nextType) => {
    const newParams = new URLSearchParams(searchParams);
    if (nextType === 'All') {
      newParams.delete('type');
    } else {
      newParams.set('type', nextType);
    }

    // PG / Hostel is strictly rental-only
    if (nextType === TRANSACTION_TYPES.SALE && RENTAL_ONLY_CATEGORIES.includes(selectedCategory)) {
      newParams.delete('category');
    }

    // Clear mismatched budget presets when toggling between Rent and Sale
    newParams.delete('min');
    newParams.delete('max');
    newParams.delete('minRent');
    newParams.delete('maxRent');
    setSearchParams(newParams);
  };

  const handleCategorySelect = (category) => {
    if (transactionType === TRANSACTION_TYPES.SALE && RENTAL_ONLY_CATEGORIES.includes(category)) {
      return;
    }
    const newParams = new URLSearchParams(searchParams);
    if (category === 'All') {
      newParams.delete('category');
    } else {
      newParams.set('category', category);
    }
    setSearchParams(newParams);
  };

  const handleBudgetPreset = (min, max) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('minRent');
    newParams.delete('maxRent');
    if (min !== '') newParams.set('min', min);
    else newParams.delete('min');
    if (max !== '') newParams.set('max', max);
    else newParams.delete('max');
    setSearchParams(newParams);
  };

  const handleResetFilters = () => {
    setSearchParams({});
  };

  // COMBINED FILTERING LOGIC
  const filteredProperties = properties.filter((property) => {
    if (validationError) return false;

    // 1. Transaction Type (Rent vs Sale)
    if (transactionType !== 'All' && property.transactionType !== transactionType) {
      return false;
    }

    // 2. Category Filter (with legacy Residential Room / PG support)
    if (!matchesCategoryFilter(property, selectedCategory)) {
      return false;
    }

    // 3. Availability Filter
    if (
      availabilityFilter === AVAILABILITY_STATUS.AVAILABLE &&
      property.availability !== AVAILABILITY_STATUS.AVAILABLE
    ) {
      return false;
    }

    // 4. Location Search Filter (city, locality, full address, pincode, and title)
    if (locationSearch.trim()) {
      const query = locationSearch.toLowerCase().trim();
      const locMatch = property.locationData?.searchText?.includes(query) ||
        property.location?.toLowerCase().includes(query);
      const titleMatch = property.title?.toLowerCase().includes(query);
      if (!locMatch && !titleMatch) {
        return false;
      }
    }

    // 5. Minimum & Maximum Budget Filter
    const numericPrice = Number(property.price ?? property.rent ?? 0);
    if (minRent !== '' && !isNaN(Number(minRent)) && numericPrice < Number(minRent)) {
      return false;
    }
    if (maxRent !== '' && !isNaN(Number(maxRent)) && numericPrice > Number(maxRent)) {
      return false;
    }

    return true;
  });

  const isSaleView = transactionType === TRANSACTION_TYPES.SALE;
  const presets = isSaleView ? SALE_BUDGET_PRESETS : RENT_BUDGET_PRESETS;

  const isAnyFilterActive =
    transactionType !== 'All' ||
    selectedCategory !== 'All' ||
    locationSearch.trim() !== '' ||
    minRent !== '' ||
    maxRent !== '' ||
    availabilityFilter !== 'All';

  const countByCat = (cat) =>
    properties.filter(
      (p) =>
        (transactionType === 'All' || p.transactionType === transactionType) &&
        matchesCategoryFilter(p, cat)
    ).length;

  return (
    <div className="properties-page container">
      {/* Top Filter Panel */}
      <section className="filter-panel">
        <div className="filter-header">
          <div>
            <h1 className="page-title">
              {selectedCategory === 'All'
                ? transactionType === TRANSACTION_TYPES.SALE
                  ? t('properties.titleSale')
                  : transactionType === TRANSACTION_TYPES.RENT
                    ? t('properties.titleRent')
                    : t('properties.titleAll')
                : getCategoryLabel(selectedCategory, t)}
            </h1>
            <p className="page-subtitle">
              {t('properties.showingCount', {
                shown: filteredProperties.length,
                total: properties.length,
              })}
              {dataInfo.isLive ? (
                <span className="data-source-badge live" title={t('properties.connectedFirestoreTitle')}>
                  <span className="badge-dot live-dot"></span>
                  {t('common.liveFirestore')}
                </span>
              ) : (
                <span className="data-source-badge local" title={t('properties.fallbackLocalTitle')}>
                  <span className="badge-dot local-dot"></span>
                  {t('common.localMockDemo')}
                </span>
              )}
            </p>
          </div>

          {isAnyFilterActive && (
            <button
              type="button"
              className="reset-header-btn"
              onClick={handleResetFilters}
              title={t('properties.resetFiltersTitle')}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              {t('properties.resetFiltersBtn')}
            </button>
          )}
        </div>

        {/* 1. Transaction Mode Switch (All / For Rent / For Sale) */}
        <div className="transaction-filter-row">
          <div className="transaction-segmented" role="group" aria-label={t('properties.transactionTypeAria')}>
            <button
              type="button"
              id="tx-filter-all"
              className={`tx-seg-btn ${transactionType === 'All' ? 'active' : ''}`}
              onClick={() => handleTransactionChange('All')}
            >
              {t('properties.allCount', { count: properties.length })}
            </button>
            <button
              type="button"
              id="tx-filter-rent"
              className={`tx-seg-btn ${transactionType === TRANSACTION_TYPES.RENT ? 'active' : ''}`}
              onClick={() => handleTransactionChange(TRANSACTION_TYPES.RENT)}
            >
              {t('properties.forRentCount', {
                count: properties.filter((p) => p.transactionType === TRANSACTION_TYPES.RENT).length,
              })}
            </button>
            <button
              type="button"
              id="tx-filter-sale"
              className={`tx-seg-btn ${transactionType === TRANSACTION_TYPES.SALE ? 'active' : ''}`}
              onClick={() => handleTransactionChange(TRANSACTION_TYPES.SALE)}
            >
              {t('properties.forSaleBuyCount', {
                count: properties.filter((p) => p.transactionType === TRANSACTION_TYPES.SALE).length,
              })}
            </button>
          </div>

          <div className="availability-select-wrap">
            <label htmlFor="availability-filter">{t('properties.availabilityLabel')}</label>
            <select
              id="availability-filter"
              value={availabilityFilter}
              onChange={(e) => updateFilterParam('availability', e.target.value)}
            >
              <option value="All">{t('properties.allStatuses')}</option>
              <option value={AVAILABILITY_STATUS.AVAILABLE}>{t('properties.availableOnly')}</option>
            </select>
          </div>
        </div>

        {/* 2. All 5 Category Filter Tabs */}
        <div className="category-filter-bar">
          <button
            type="button"
            className={`filter-pill ${selectedCategory === 'All' ? 'pill-active' : ''}`}
            onClick={() => handleCategorySelect('All')}
          >
            {t('properties.allCategories')}
          </button>

          {ALL_CATEGORIES.map((category) => {
            const disabled =
              isSaleView && RENTAL_ONLY_CATEGORIES.includes(category);
            const active = selectedCategory === category;
            const slug = category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            const catLabel = getCategoryLabel(category, t);
            return (
              <button
                key={category}
                type="button"
                id={`filter-btn-${slug}`}
                disabled={disabled}
                className={`filter-pill ${active ? 'pill-active' : ''} ${disabled ? 'pill-disabled' : ''}`}
                onClick={() => handleCategorySelect(category)}
                title={disabled ? t('properties.pgRentOnlyTooltip') : catLabel}
              >
                {catLabel} ({countByCat(category)})
                {RENTAL_ONLY_CATEGORIES.includes(category) && (
                  <span className="pill-sub-tag">{t('properties.rentOnlySubTag')}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* 3. Location Search & Budget Filters */}
        <div className="filter-inputs-grid">
          <div className="input-group location-group">
            <label htmlFor="prop-location">{t('properties.locationLabel')}</label>
            <div className="input-with-icon">
              <span className="field-icon">📍</span>
              <input
                id="prop-location"
                type="text"
                placeholder={t('properties.locationPlaceholder')}
                value={locationSearch}
                onChange={(e) => updateFilterParam('location', e.target.value, { replace: true })}
              />
              {locationSearch && (
                <button
                  type="button"
                  className="clear-input-btn"
                  onClick={() => updateFilterParam('location', '', { replace: true })}
                  aria-label={t('properties.clearLocationAria')}
                >
                  &times;
                </button>
              )}
            </div>
          </div>

          <div className="input-group budget-input-group">
            <label htmlFor="min-rent">
              {isSaleView
                ? t('properties.minPriceLabel')
                : transactionType === TRANSACTION_TYPES.RENT
                  ? t('properties.minRentLabel')
                  : t('properties.minBudgetLabel')}
            </label>
            <div className="input-with-currency">
              <span className="currency-symbol">₹</span>
              <input
                id="min-rent"
                type="number"
                min="0"
                step={isSaleView ? '50000' : '500'}
                placeholder="0"
                value={minRent}
                onChange={(e) =>
                  updateFilterParam('min', e.target.value, { replace: true, clearLegacyKey: 'minRent' })
                }
              />
              {minRent && (
                <button
                  type="button"
                  className="clear-input-btn"
                  onClick={() =>
                    updateFilterParam('min', '', { replace: true, clearLegacyKey: 'minRent' })
                  }
                  aria-label={t('properties.clearMinAria')}
                >
                  &times;
                </button>
              )}
            </div>
          </div>

          <div className="input-group budget-input-group">
            <label htmlFor="max-rent">
              {isSaleView
                ? t('properties.maxPriceLabel')
                : transactionType === TRANSACTION_TYPES.RENT
                  ? t('properties.maxRentLabel')
                  : t('properties.maxBudgetLabel')}
            </label>
            <div className="input-with-currency">
              <span className="currency-symbol">₹</span>
              <input
                id="max-rent"
                type="number"
                min="0"
                step={isSaleView ? '50000' : '500'}
                placeholder={isSaleView ? t('properties.maxPlaceholderSale') : t('properties.maxPlaceholderRent')}
                value={maxRent}
                onChange={(e) =>
                  updateFilterParam('max', e.target.value, { replace: true, clearLegacyKey: 'maxRent' })
                }
              />
              {maxRent && (
                <button
                  type="button"
                  className="clear-input-btn"
                  onClick={() =>
                    updateFilterParam('max', '', { replace: true, clearLegacyKey: 'maxRent' })
                  }
                  aria-label={t('properties.clearMaxAria')}
                >
                  &times;
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Quick Budget Presets */}
        <div className="budget-presets-row">
          <span className="presets-label">
            {isSaleView ? t('properties.purchaseBudgetsLabel') : t('properties.popularRentBudgetsLabel')}
          </span>
          {presets.map((preset) => (
            <button
              key={preset.key}
              type="button"
              className={`preset-btn ${minRent === preset.min && maxRent === preset.max ? 'preset-active' : ''}`}
              onClick={() => handleBudgetPreset(preset.min, preset.max)}
            >
              {t(preset.key)}
            </button>
          ))}
          {(minRent || maxRent) && (
            <button
              type="button"
              className="clear-budget-link"
              onClick={() => handleBudgetPreset('', '')}
            >
              {t('properties.clearBudget')}
            </button>
          )}
        </div>

        {validationError && (
          <div className="validation-error-box" role="alert">
            <span className="error-icon">⚠️</span>
            <span className="error-text">{validationError}</span>
          </div>
        )}
      </section>

      {/* Property Listings Grid */}
      <section className="listings-grid-section">
        {loading ? (
          <div className="properties-loading-state">
            <div className="spinner"></div>
            <p>{t('properties.loadingSpaces')}</p>
          </div>
        ) : filteredProperties.length > 0 ? (
          <div className="listings-grid">
            {filteredProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                isFavorite={favoriteIds.has(property.id)}
                favoriteBusy={favoriteBusyId === property.id}
                onToggleFavorite={handleToggleFavorite}
                onContactClick={(prop) => setSelectedPropertyForContact(prop)}
              />
            ))}
          </div>
        ) : (
          <div className="empty-listings-state">
            <div className="empty-icon">🔍</div>
            <h3>{t('properties.emptyTitle')}</h3>
            <p>
              {validationError
                ? t('properties.emptyFixBudget')
                : t('properties.emptyNoMatch')}
            </p>
            <div className="empty-state-actions">
              <button
                type="button"
                className="reset-filters-btn"
                onClick={handleResetFilters}
              >
                {t('properties.resetAllFilters')}
              </button>
            </div>
          </div>
        )}
      </section>

      {selectedPropertyForContact && (
        <OwnerContactModal
          property={selectedPropertyForContact}
          onClose={() => setSelectedPropertyForContact(null)}
        />
      )}
    </div>
  );
}

export default PropertiesPage;
