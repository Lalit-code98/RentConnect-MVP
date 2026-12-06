import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getProperties } from '../services/propertyService';
import { getUserFavoriteIds, removeFavorite } from '../services/favoriteService';
import PropertyCard from '../components/PropertyCard';
import OwnerContactModal from '../components/OwnerContactModal';
import './DashboardPage.css';
import './PropertiesPage.css';

function FavoritesPage() {
  const { user } = useAuth();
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
          setErrorMsg(err.message || 'Unable to load your saved properties.');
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
      setErrorMsg(err.message || 'Could not remove favorite.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="container dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Saved Properties</h1>
          <p className="dashboard-subtitle">
            Your private shortlist of rental and sale listings ({favoriteProperties.length}).
          </p>
        </div>

        <Link to="/properties" className="btn-secondary-link">
          Browse More Properties &rarr;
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
          <p>Loading your saved properties...</p>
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
          <h3>No Saved Properties Yet</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: 420 }}>
            Click the heart icon on any commercial shop, room, PG, flat, or house to save it here for quick comparison.
          </p>
          <Link to="/properties" className="btn-primary-add">
            Explore Marketplace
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
