import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProperties } from '../services/propertyService';
import { getUserFavoriteIds, removeFavorite } from '../services/favoriteService';
import { normalizeProperty } from '../utils/propertyNormalizer';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import PropertyCard from '../components/PropertyCard';
import OwnerContactModal from '../components/OwnerContactModal';
import { EmptyStateIllustration } from '../components/Illustrations';
import { AlertIcon, ArrowRightIcon } from '../components/Icons';
import './DashboardPage.css';

function FavoritesPage() {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [savedProperties, setSavedProperties] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedProperty, setSelectedProperty] = useState(null);

  useEffect(() => {
    if (!user?.uid) return undefined;
    let isMounted = true;

    Promise.all([
      getUserFavoriteIds(user.uid),
      getProperties(),
    ])
      .then(([idsSet, { data: properties }]) => {
        if (!isMounted) return;
        setFavoriteIds(idsSet);

        const normalizedMap = new Map(
          (properties || []).map((p) => {
            const norm = normalizeProperty(p);
            return [norm.id, norm];
          })
        );

        const savedList = [...idsSet]
          .map((id) => normalizedMap.get(id))
          .filter(Boolean);
        setSavedProperties(savedList);
        setLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || t('favorites.errLoad'));
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [user?.uid, t]);

  const handleRemoveFavorite = async (propertyId) => {
    if (!user) return;
    try {
      await removeFavorite(user.uid, propertyId);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        next.delete(propertyId);
        return next;
      });
      setSavedProperties((prev) => prev.filter((item) => item.id !== propertyId));
    } catch (err) {
      setError(err.message || t('favorites.errRemove'));
    }
  };

  return (
    <div className="dashboard-page">
      <div className="ee-container">
        <div className="dashboard-header">
          <div>
            <h1 className="editorial-heading">{t('favorites.title')}</h1>
            <p className="dashboard-subtitle">{t('favorites.subtitle')}</p>
          </div>
          <Link to="/properties" className="ee-btn ee-btn-secondary">
            <span>{t('favorites.browseMoreLink')}</span>
            <ArrowRightIcon size={15} />
          </Link>
        </div>

        {error && (
          <div className="dashboard-error" role="alert">
            <AlertIcon size={16} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="loading-state-panel">
            <div className="loading-spinner" />
            <p>{t('favorites.loading')}</p>
          </div>
        ) : savedProperties.length > 0 ? (
          <div className="favorites-grid">
            {savedProperties.map((prop) => (
              <PropertyCard
                key={prop.id}
                property={prop}
                isSaved={favoriteIds.has(prop.id)}
                onToggleSave={handleRemoveFavorite}
                onContactClick={(item) => setSelectedProperty(item)}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state-panel">
            <EmptyStateIllustration variant="favorites" />
            <h3 className="editorial-heading">{t('favorites.emptyTitle')}</h3>
            <p>{t('favorites.emptyDesc')}</p>
            <Link to="/properties" className="ee-btn ee-btn-primary">
              {t('favorites.exploreBtn')}
            </Link>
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

export default FavoritesPage;
