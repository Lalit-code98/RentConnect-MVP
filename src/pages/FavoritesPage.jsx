import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getProperties } from '../services/propertyService';
import { getUserFavoriteIds, removeFavorite } from '../services/favoriteService';
import PropertyCard from '../components/PropertyCard';
import OwnerContactModal from '../components/OwnerContactModal';
import './DashboardPage.css';
import './PropertiesPage.css';

function FavoritesPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  const [favoriteProperties, setFavoriteProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [busyId, setBusyId] = useState('');
  const [selectedPropertyForContact, setSelectedPropertyForContact] = useState(null);

  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    let isMounted = true;

    async function loadFavorites() {
      setLoading(true);
      setErrorMsg('');
      try {
        const [favIds, propsResult] = await Promise.all([
          getUserFavoriteIds(uid),
          getProperties(),
        ]);
        if (isMounted) {
          const matched = (propsResult.data || []).filter((p) => favIds.has(p.id));
          setFavoriteProperties(matched);
        }
      } catch (err) {
        if (isMounted) {
          setErrorMsg(err.message || tRef.current('favorites.errLoad'));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadFavorites();
    return () => {
      isMounted = false;
    };
  }, [uid]);

  const handleRemoveFavorite = async (property) => {
    if (!user?.uid) return;
    setBusyId(property.id);
    setErrorMsg('');
    try {
      await removeFavorite(user.uid, property.id);
      setFavoriteProperties((prev) => prev.filter((item) => item.id !== property.id));
    } catch (err) {
      setErrorMsg(err.message || t('favorites.errRemove'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="container dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">{t('favorites.title')}</h1>
          <p className="dashboard-subtitle">
            {t('favorites.subtitle', { count: favoriteProperties.length })}
          </p>
        </div>

        <Link to="/properties" className="btn-secondary-link">
          {t('favorites.browseMoreLink')} <span className="rtl-flip-icon" aria-hidden="true">→</span>
        </Link>
      </div>

      {errorMsg && (
        <div className="validation-error-box" role="alert">
          <span>⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="properties-loading-state">
          <div className="spinner"></div>
          <p>{t('favorites.loading')}</p>
        </div>
      ) : favoriteProperties.length > 0 ? (
        <div className="listings-grid">
          {favoriteProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              isFavorite={true}
              favoriteBusy={busyId === property.id}
              onToggleFavorite={handleRemoveFavorite}
              onContactClick={(prop) => setSelectedPropertyForContact(prop)}
            />
          ))}
        </div>
      ) : (
        <div className="dashboard-empty">
          <h3>{t('favorites.emptyTitle')}</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: 420 }}>
            {t('favorites.emptyDesc')}
          </p>
          <Link to="/properties" className="btn-primary-add">
            {t('favorites.exploreBtn')}
          </Link>
        </div>
      )}

      {selectedPropertyForContact && (
        <OwnerContactModal
          property={selectedPropertyForContact}
          onClose={() => setSelectedPropertyForContact(null)}
        />
      )}
    </div>
  );
}

export default FavoritesPage;
