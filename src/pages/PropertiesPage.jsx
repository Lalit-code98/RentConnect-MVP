import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ALL_CATEGORIES,
  CATEGORIES,
  TRANSACTION_TYPES,
  AVAILABILITY_STATUS,
  RENTAL_ONLY_CATEGORIES,
} from '../constants/propertyConstants';
import { getProperties } from '../services/propertyService';
import { getUserFavoriteIds, toggleFavorite } from '../services/favoriteService';
import { normalizeProperty, matchesCategoryFilter } from '../utils/propertyNormalizer';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getCategoryLabel } from '../utils/languageUtils';
import PropertyCard from '../components/PropertyCard';
import OwnerContactModal from '../components/OwnerContactModal';
import { EmptyStateIllustration } from '../components/Illustrations';
import {
  SearchIcon,
  SlidersIcon,
  CloseIcon,
  AlertIcon,
} from '../components/Icons';
import './PropertiesPage.css';

function PropertiesPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryFilter = searchParams.get('category') || 'All';
  const locationFilter = searchParams.get('location') || '';
  const minPrice = searchParams.get('minPrice') || searchParams.get('minRent') || '';
  const maxPrice = searchParams.get('maxPrice') || searchParams.get('maxRent') || '';
  const transactionFilter = searchParams.get('transactionType') || 'All';
  const availabilityFilter = searchParams.get('availability') || 'All';
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [properties, setProperties] = useState([]);
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [dataSource, setDataSource] = useState('firestore');
  const [favoriteIds, setFavoriteIds] = useState(() => new Set());
  const [selectedProperty, setSelectedProperty] = useState(null);

  useEffect(() => {
    let isMounted = true;
    getProperties()
      .then(({ data: fetchedList, source }) => {
        if (isMounted) {
          setProperties(fetchedList || []);
          setDataSource(source);
          setLoadingProperties(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoadingProperties(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!user?.uid) return undefined;
    let isMounted = true;
    getUserFavoriteIds(user.uid)
      .then((ids) => {
        if (isMounted) {
          setFavoriteIds(ids);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [user?.uid]);

  const activeFavoriteIds = user?.uid ? favoriteIds : new Set();

  const syncUrlParams = useCallback(
    (overrides = {}) => {
      const nextCat = overrides.category !== undefined ? overrides.category : categoryFilter;
      const nextLoc = overrides.location !== undefined ? overrides.location : locationFilter;
      const nextMin = overrides.minPrice !== undefined ? overrides.minPrice : minPrice;
      const nextMax = overrides.maxPrice !== undefined ? overrides.maxPrice : maxPrice;
      const nextTx = overrides.transactionType !== undefined ? overrides.transactionType : transactionFilter;
      const nextAvail = overrides.availability !== undefined ? overrides.availability : availabilityFilter;

      const params = new URLSearchParams();
      if (nextTx && nextTx !== 'All') params.set('transactionType', nextTx);
      if (nextCat && nextCat !== 'All') params.set('category', nextCat);
      if (nextLoc.trim()) params.set('location', nextLoc.trim());
      if (nextMin.trim()) params.set('minPrice', nextMin.trim());
      if (nextMax.trim()) params.set('maxPrice', nextMax.trim());
      if (nextAvail && nextAvail !== 'All') params.set('availability', nextAvail);
      setSearchParams(params, { replace: true });
    },
    [categoryFilter, locationFilter, minPrice, maxPrice, transactionFilter, availabilityFilter, setSearchParams]
  );

  const normalizedProperties = useMemo(() => {
    return properties.map((item) => normalizeProperty(item)).filter(Boolean);
  }, [properties]);

  const priceError = useMemo(() => {
    const min = minPrice.trim() ? Number(minPrice) : null;
    const max = maxPrice.trim() ? Number(maxPrice) : null;
    if (min !== null && min < 0) return t('properties.errMinNegative');
    if (max !== null && max < 0) return t('properties.errMaxNegative');
    if (min !== null && max !== null && min > max) return t('properties.errMinGreaterMax');
    return '';
  }, [minPrice, maxPrice, t]);

  const counts = useMemo(() => {
    let rentCount = 0;
    let saleCount = 0;
    for (const p of normalizedProperties) {
      if (p.transactionType === TRANSACTION_TYPES.SALE) saleCount += 1;
      else rentCount += 1;
    }
    return {
      all: normalizedProperties.length,
      rent: rentCount,
      sale: saleCount,
    };
  }, [normalizedProperties]);

  const filteredProperties = useMemo(() => {
    if (priceError) return [];
    const min = minPrice.trim() ? Number(minPrice) : null;
    const max = maxPrice.trim() ? Number(maxPrice) : null;
    const loc = locationFilter.trim().toLowerCase();

    return normalizedProperties.filter((prop) => {
      if (transactionFilter !== 'All' && prop.transactionType !== transactionFilter) {
        return false;
      }

      if (!matchesCategoryFilter(prop, categoryFilter)) {
        return false;
      }

      if (availabilityFilter !== 'All' && prop.availability !== availabilityFilter) {
        return false;
      }

      if (loc) {
        const searchPool = [
          prop.locationData?.searchText || prop.location,
          prop.title,
          prop.category,
          prop.suitableFor || '',
          prop.amenities.join(' '),
        ]
          .join(' ')
          .toLowerCase();

        if (!searchPool.includes(loc)) {
          return false;
        }
      }

      if (min !== null && prop.price < min) return false;
      if (max !== null && prop.price > max) return false;

      return true;
    });
  }, [
    normalizedProperties,
    categoryFilter,
    locationFilter,
    minPrice,
    maxPrice,
    transactionFilter,
    availabilityFilter,
    priceError,
  ]);

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (transactionFilter !== 'All') n += 1;
    if (categoryFilter !== 'All') n += 1;
    if (availabilityFilter !== 'All') n += 1;
    if (locationFilter.trim()) n += 1;
    if (minPrice.trim() || maxPrice.trim()) n += 1;
    return n;
  }, [transactionFilter, categoryFilter, availabilityFilter, locationFilter, minPrice, maxPrice]);

  const handleTransactionChange = (nextTx) => {
    let nextCategory = categoryFilter;
    if (nextTx === TRANSACTION_TYPES.SALE && RENTAL_ONLY_CATEGORIES.includes(categoryFilter)) {
      nextCategory = 'All';
    }
    syncUrlParams({ transactionType: nextTx, category: nextCategory, minPrice: '', maxPrice: '' });
  };

  const handleCategoryChange = (nextCat) => {
    let nextTx = transactionFilter;
    if (nextTx === TRANSACTION_TYPES.SALE && RENTAL_ONLY_CATEGORIES.includes(nextCat)) {
      nextTx = TRANSACTION_TYPES.RENT;
    }
    syncUrlParams({ category: nextCat, transactionType: nextTx });
  };

  const handleResetFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const handleToggleSave = async (propertyId) => {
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
      // ignore toggle failure
    }
  };

  const isSaleSelected = transactionFilter === TRANSACTION_TYPES.SALE;

  const pageHeading = isSaleSelected
    ? t('properties.titleSale')
    : transactionFilter === TRANSACTION_TYPES.RENT
    ? t('properties.titleRent')
    : t('properties.titleAll');

  const toCategorySlug = (cat) =>
    cat
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  return (
    <div className="properties-page">
      <div className="ee-container">
        <div className="properties-header">
          <div>
            <h1 className="editorial-heading">{pageHeading}</h1>
            <p className="results-summary">
              {t('properties.showingCount', {
                shown: filteredProperties.length,
                total: normalizedProperties.length,
              })}{' '}
              <span
                className="source-chip"
                title={
                  dataSource === 'firestore'
                    ? t('properties.connectedFirestoreTitle')
                    : t('properties.fallbackLocalTitle')
                }
              >
                · {dataSource === 'firestore' ? t('common.liveFirestore') : t('common.localMockDemo')}
              </span>
            </p>
          </div>

          <div className="header-controls-row">
            <button
              type="button"
              className="ee-btn ee-btn-secondary mobile-filters-trigger"
              aria-expanded={mobileFiltersOpen}
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
            >
              <SlidersIcon size={16} />
              <span>{t('properties.filtersBtn')}</span>
              {activeFilterCount > 0 && (
                <span className="filter-count-pill tabular-nums">{activeFilterCount}</span>
              )}
            </button>

            {activeFilterCount > 0 && (
              <button
                type="button"
                className="ee-btn ee-btn-ghost reset-all-btn"
                onClick={handleResetFilters}
                title={t('properties.resetFiltersTitle')}
              >
                {t('properties.resetFiltersBtn')}
              </button>
            )}
          </div>
        </div>

        {/* Collapsible on mobile/tablet so property cards show near fold; always visible on desktop */}
        <section
          className={`filters-panel${mobileFiltersOpen ? ' open' : ''}`}
          aria-label={t('properties.filtersBtn')}
        >
          <div className="filters-top-bar">
            <div className="transaction-toggle" role="tablist" aria-label={t('properties.transactionTypeAria')}>
              <button
                id="tx-filter-all"
                type="button"
                role="tab"
                aria-selected={transactionFilter === 'All'}
                className={`tx-tab-btn${transactionFilter === 'All' ? ' active' : ''}`}
                onClick={() => handleTransactionChange('All')}
              >
                {t('properties.allCount', { count: counts.all })}
              </button>
              <button
                id="tx-filter-rent"
                type="button"
                role="tab"
                aria-selected={transactionFilter === TRANSACTION_TYPES.RENT}
                className={`tx-tab-btn${transactionFilter === TRANSACTION_TYPES.RENT ? ' active' : ''}`}
                onClick={() => handleTransactionChange(TRANSACTION_TYPES.RENT)}
              >
                {t('properties.forRentCount', { count: counts.rent })}
              </button>
              <button
                id="tx-filter-sale"
                type="button"
                role="tab"
                aria-selected={transactionFilter === TRANSACTION_TYPES.SALE}
                className={`tx-tab-btn${transactionFilter === TRANSACTION_TYPES.SALE ? ' active' : ''}`}
                onClick={() => handleTransactionChange(TRANSACTION_TYPES.SALE)}
              >
                {t('properties.forSaleBuyCount', { count: counts.sale })}
              </button>
            </div>

            <div className="availability-select-wrap">
              <label htmlFor="availability-filter">{t('properties.availabilityLabel')}</label>
              <select
                id="availability-filter"
                value={availabilityFilter}
                onChange={(e) => {
                  syncUrlParams({ availability: e.target.value });
                }}
              >
                <option value="All">{t('properties.allStatuses')}</option>
                <option value={AVAILABILITY_STATUS.AVAILABLE}>{t('properties.availableOnly')}</option>
              </select>
            </div>
          </div>

          <div className="category-pills">
            <button
              id="filter-btn-all"
              type="button"
              className={`filter-pill${categoryFilter === 'All' ? ' active' : ''}`}
              onClick={() => handleCategoryChange('All')}
            >
              {t('properties.allCategories')}
            </button>
            {ALL_CATEGORIES.map((cat) => {
              const isPgInSale = isSaleSelected && RENTAL_ONLY_CATEGORIES.includes(cat);
              const catLabel = getCategoryLabel(cat, t);
              return (
                <button
                  key={cat}
                  id={`filter-btn-${toCategorySlug(cat)}`}
                  type="button"
                  className={`filter-pill${categoryFilter === cat ? ' active' : ''}${
                    isPgInSale ? ' rent-only-pill' : ''
                  }`}
                  onClick={() => handleCategoryChange(cat)}
                  title={isPgInSale ? t('properties.pgRentOnlyTooltip') : catLabel}
                >
                  {catLabel}
                  {cat === CATEGORIES.PG_HOSTEL && (
                    <span className="rent-only-subtag">{t('properties.rentOnlySubTag')}</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="filter-inputs-grid">
            <div className="filter-group filter-group-location">
              <label htmlFor="prop-location">{t('properties.locationLabel')}</label>
              <div className="input-with-clear">
                <SearchIcon size={15} className="field-leading-icon" />
                <input
                  id="prop-location"
                  type="text"
                  placeholder={t('home.shortLocationPlaceholder')}
                  aria-label={t('properties.locationPlaceholder')}
                  value={locationFilter}
                  onChange={(e) => {
                    syncUrlParams({ location: e.target.value });
                  }}
                />
                {locationFilter && (
                  <button
                    type="button"
                    className="clear-input-btn"
                    onClick={() => {
                      syncUrlParams({ location: '' });
                    }}
                    aria-label={t('properties.clearLocationAria')}
                  >
                    <CloseIcon size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="filter-group">
              <label htmlFor="min-rent">
                {transactionFilter === 'All'
                  ? t('properties.minPriceLabel')
                  : isSaleSelected
                  ? t('properties.minBudgetLabel')
                  : t('properties.minRentLabel')}
              </label>
              <div className="input-with-clear">
                <input
                  id="min-rent"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={minPrice}
                  onChange={(e) => {
                    syncUrlParams({ minPrice: e.target.value });
                  }}
                />
                {minPrice && (
                  <button
                    type="button"
                    className="clear-input-btn"
                    onClick={() => {
                      syncUrlParams({ minPrice: '' });
                    }}
                    aria-label={t('properties.clearMinAria')}
                  >
                    <CloseIcon size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="filter-group">
              <label htmlFor="max-rent">
                {transactionFilter === 'All'
                  ? t('properties.maxPriceLabel')
                  : isSaleSelected
                  ? t('properties.maxBudgetLabel')
                  : t('properties.maxRentLabel')}
              </label>
              <div className="input-with-clear">
                <input
                  id="max-rent"
                  type="number"
                  min="0"
                  placeholder={
                    isSaleSelected ? t('properties.maxPlaceholderSale') : t('properties.maxPlaceholderRent')
                  }
                  value={maxPrice}
                  onChange={(e) => {
                    syncUrlParams({ maxPrice: e.target.value });
                  }}
                />
                {maxPrice && (
                  <button
                    type="button"
                    className="clear-input-btn"
                    onClick={() => {
                      syncUrlParams({ maxPrice: '' });
                    }}
                    aria-label={t('properties.clearMaxAria')}
                  >
                    <CloseIcon size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="quick-budgets">
            <span className="quick-budgets-label">
              {isSaleSelected
                ? t('properties.purchaseBudgetsLabel')
                : t('properties.popularRentBudgetsLabel')}
            </span>

            {isSaleSelected ? (
              <>
                <button
                  type="button"
                  className="budget-chip"
                  onClick={() => {
                    syncUrlParams({ minPrice: '', maxPrice: '3000000' });
                  }}
                >
                  {t('properties.presetSale1')}
                </button>
                <button
                  type="button"
                  className="budget-chip"
                  onClick={() => {
                    syncUrlParams({ minPrice: '3000000', maxPrice: '6000000' });
                  }}
                >
                  {t('properties.presetSale2')}
                </button>
                <button
                  type="button"
                  className="budget-chip"
                  onClick={() => {
                    syncUrlParams({ minPrice: '6000000', maxPrice: '' });
                  }}
                >
                  {t('properties.presetSale3')}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="budget-chip"
                  onClick={() => {
                    syncUrlParams({ minPrice: '', maxPrice: '10000' });
                  }}
                >
                  {t('properties.presetRent1')}
                </button>
                <button
                  type="button"
                  className="budget-chip"
                  onClick={() => {
                    syncUrlParams({ minPrice: '10000', maxPrice: '20000' });
                  }}
                >
                  {t('properties.presetRent2')}
                </button>
                <button
                  type="button"
                  className="budget-chip"
                  onClick={() => {
                    syncUrlParams({ minPrice: '20000', maxPrice: '' });
                  }}
                >
                  {t('properties.presetRent3')}
                </button>
              </>
            )}

            {(minPrice || maxPrice) && (
              <button
                type="button"
                className="budget-chip budget-chip-clear"
                onClick={() => {
                  syncUrlParams({ minPrice: '', maxPrice: '' });
                }}
              >
                {t('properties.clearBudget')}
              </button>
            )}
          </div>

          {priceError && (
            <div className="filter-error-banner" role="alert">
              <AlertIcon size={16} />
              <span>{priceError}</span>
            </div>
          )}

          <div className="mobile-drawer-apply">
            <button
              type="button"
              className="ee-btn ee-btn-primary"
              onClick={() => setMobileFiltersOpen(false)}
            >
              {t('properties.applyFiltersBtn')} ({filteredProperties.length})
            </button>
          </div>
        </section>

        {/* Active filter quick chips visible on all screen sizes */}
        {activeFilterCount > 0 && (
          <div className="active-filter-strip">
            {transactionFilter !== 'All' && (
              <button
                type="button"
                className="active-chip"
                onClick={() => handleTransactionChange('All')}
              >
                <span>
                  {transactionFilter === TRANSACTION_TYPES.SALE
                    ? t('enums.forSale')
                    : t('enums.forRent')}
                </span>
                <CloseIcon size={13} />
              </button>
            )}
            {categoryFilter !== 'All' && (
              <button
                type="button"
                className="active-chip"
                onClick={() => handleCategoryChange('All')}
              >
                <span>{getCategoryLabel(categoryFilter, t)}</span>
                <CloseIcon size={13} />
              </button>
            )}
            {locationFilter.trim() && (
              <button
                type="button"
                className="active-chip"
                onClick={() => {
                  syncUrlParams({ location: '' });
                }}
              >
                <span>{locationFilter.trim()}</span>
                <CloseIcon size={13} />
              </button>
            )}
            {(minPrice.trim() || maxPrice.trim()) && (
              <button
                type="button"
                className="active-chip"
                onClick={() => {
                  syncUrlParams({ minPrice: '', maxPrice: '' });
                }}
              >
                <span className="tabular-nums ltr-isolate">
                  ₹{minPrice || '0'} – ₹{maxPrice || '∞'}
                </span>
                <CloseIcon size={13} />
              </button>
            )}
          </div>
        )}

        {loadingProperties ? (
          <div className="loading-state-panel">
            <div className="loading-spinner" />
            <p>{t('properties.loadingSpaces')}</p>
          </div>
        ) : filteredProperties.length > 0 ? (
          <div className="properties-grid">
            {filteredProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                isSaved={activeFavoriteIds.has(property.id)}
                onToggleSave={handleToggleSave}
                onContactClick={(prop) => setSelectedProperty(prop)}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state-panel">
            <EmptyStateIllustration variant="search" />
            <h3 className="editorial-heading">{t('properties.emptyTitle')}</h3>
            <p>{priceError ? t('properties.emptyFixBudget') : t('properties.emptyNoMatch')}</p>
            <button
              type="button"
              className="ee-btn ee-btn-primary"
              onClick={handleResetFilters}
            >
              {t('properties.resetAllFilters')}
            </button>
          </div>
        )}
      </div>

      {selectedProperty && (
        <OwnerContactModal
          property={selectedProperty}
          onClose={() => setSelectedProperty(null)}
        />
      )}
    </div>
  );
}

export default PropertiesPage;
