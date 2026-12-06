import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  CATEGORIES,
  TRANSACTION_TYPES,
  AVAILABILITY_STATUS,
  formatINR,
} from '../constants/propertyConstants';
import { useAuth } from '../context/AuthContext';
import { getPropertyById } from '../services/propertyService';
import { getUserFavoriteIds, toggleFavorite } from '../services/favoriteService';
import ContactOwnerSection from '../components/ContactOwnerSection';
import BookVisitModal from '../components/BookVisitModal';
import './PropertyDetailsPage.css';

function PropertyDetailsContent({ id }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dataInfo, setDataInfo] = useState({ source: 'local', isLive: false });
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteBusy, setFavoriteBusy] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadPropertyDetails() {
      setLoading(true);
      try {
        const result = await getPropertyById(id);
        if (isMounted) {
          setProperty(result.data);
          setDataInfo({
            source: result.source,
            isLive: result.isLive,
          });
        }
      } catch (err) {
        console.error('Error fetching property details:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadPropertyDetails();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const uid = user?.uid;
  const displayFavorite = Boolean(isAuthenticated && uid && isFavorite);

  useEffect(() => {
    if (!isAuthenticated || !uid || !id) return;
    let isMounted = true;
    async function loadFav() {
      try {
        const ids = await getUserFavoriteIds(uid);
        if (isMounted) setIsFavorite(ids.has(id));
      } catch (err) {
        console.warn('Could not check favorite:', err.message);
      }
    }
    loadFav();
    return () => {
      isMounted = false;
    };
  }, [id, isAuthenticated, uid]);

  const handleToggleFavorite = async () => {
    if (!isAuthenticated || !uid) {
      navigate('/login', { state: { from: routerLocation } });
      return;
    }
    setFavoriteBusy(true);
    try {
      const next = await toggleFavorite(uid, id, displayFavorite);
      setIsFavorite(next);
    } catch (err) {
      console.error('Could not toggle favorite:', err);
    } finally {
      setFavoriteBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="property-details-page container">
        <Link to="/properties" className="back-link">&larr; Back to all listings</Link>
        <div className="details-loading-card">
          <div className="spinner"></div>
          <p>Loading property details...</p>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="property-details-page container">
        <Link to="/properties" className="back-link">&larr; Back to all listings</Link>
        <div className="not-found-card">
          <div className="not-found-icon">🏢</div>
          <h2>Property Listing Not Found</h2>
          <p>The property you are looking for does not exist or has been removed.</p>
          <Link to="/properties" className="primary-action-btn">
            Browse All Available Properties
          </Link>
        </div>
      </div>
    );
  }

  const {
    title,
    category,
    transactionType = TRANSACTION_TYPES.RENT,
    price,
    rent,
    securityDeposit,
    location,
    locationData,
    availability,
    availabilityNote,
    description,
    image,
    images = [],
    sizeSqFt,
    bedrooms,
    bathrooms,
    furnishing,
    parking,
    floor,
    roomType,
    suitableFor,
    availableFor,
    amenities = [],
    details,
    publicOwnerName,
    showDirectPhone,
    directPhone,
  } = property;

  const numericPrice = price ?? rent ?? 0;
  const isSale = transactionType === TRANSACTION_TYPES.SALE;
  const isCommercial = category === CATEGORIES.COMMERCIAL;
  const isRoomOrPg = category === CATEGORIES.ROOM || category === CATEGORIES.PG_HOSTEL;
  const isAvailable = availability !== AVAILABILITY_STATUS.UNAVAILABLE;
  const isOwnListing = Boolean(user?.uid && property.ownerId && property.ownerId === user.uid);

  const fallbackImg = isCommercial ? '/images/shop-placeholder.svg' : '/images/room-placeholder.svg';
  const imageGallery = images && images.length > 0 ? images : image ? [image] : [fallbackImg];
  const activeImage = imageGallery[activeImageIndex] || fallbackImg;

  const displayName = publicOwnerName || 'Property Owner';
  const displayAmenities =
    Array.isArray(amenities) && amenities.length > 0
      ? amenities
      : details?.amenities
        ? details.amenities.split(',').map((item) => item.trim()).filter(Boolean)
        : [];

  return (
    <div className="property-details-page container">
      {/* Breadcrumb Navigation */}
      <nav className="details-navigation" aria-label="Breadcrumb">
        <Link to="/properties" className="back-link">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Back to all listings
        </Link>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">{title}</span>
      </nav>

      <div className="details-layout-grid">
        {/* Main Column */}
        <div className="details-main-column">
          {/* Property Image Gallery */}
          <div className="gallery-card">
            <div className="hero-image-wrapper">
              <img
                src={activeImage}
                alt={`${title} - view ${activeImageIndex + 1}`}
                className="hero-display-image"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = fallbackImg;
                }}
              />
              <div className="details-top-badges">
                <span className={`details-category-badge ${isCommercial ? 'badge-commercial' : 'badge-residential'}`}>
                  {category}
                </span>
                <span className={`details-tx-badge ${isSale ? 'tx-sale' : 'tx-rent'}`}>
                  {isSale ? 'For Sale' : 'For Rent'}
                </span>
              </div>
              <div className="image-counter">
                {activeImageIndex + 1} / {imageGallery.length}
              </div>
            </div>

            {imageGallery.length > 1 && (
              <div className="thumbnails-strip">
                {imageGallery.map((imgUrl, index) => (
                  <button
                    key={index}
                    type="button"
                    className={`thumb-btn ${activeImageIndex === index ? 'thumb-active' : ''}`}
                    onClick={() => setActiveImageIndex(index)}
                    aria-label={`Show photo ${index + 1}`}
                  >
                    <img
                      src={imgUrl}
                      alt={`Thumbnail ${index + 1}`}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = fallbackImg;
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title, Address & Availability Header */}
          <div className="details-card header-details-card">
            <h1 className="details-title">{title}</h1>
            <p className="details-location">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>
                {locationData?.fullAddress && locationData.fullAddress !== location
                  ? `${locationData.fullAddress} (${location})`
                  : location}
                {locationData?.pincode && !location.includes(locationData.pincode)
                  ? ` — ${locationData.pincode}`
                  : ''}
              </span>
            </p>

            <div className="header-meta-row">
              <div className={`availability-tag ${isAvailable ? '' : 'tag-unavailable'}`}>
                <span className={`status-dot ${isAvailable ? '' : 'dot-unavailable'}`}></span>
                <strong>Availability:</strong> {availabilityNote || (isAvailable ? 'Available' : 'Unavailable')}
              </div>

              {dataInfo.isLive ? (
                <span className="data-source-badge live" title="Loaded from Firebase Firestore">
                  <span className="badge-dot live-dot"></span> Live Firestore
                </span>
              ) : (
                <span className="data-source-badge local" title="Loaded from local sample data fallback">
                  <span className="badge-dot local-dot"></span> Local Demo Data
                </span>
              )}

              <button
                type="button"
                className={`favorite-details-btn ${displayFavorite ? 'is-favorited' : ''}`}
                onClick={handleToggleFavorite}
                disabled={favoriteBusy}
                id="details-favorite-btn"
              >
                {displayFavorite ? '♥ Saved' : '♡ Save Property'}
              </button>

              {isOwnListing ? (
                <Link
                  to={`/dashboard/edit/${property.id}`}
                  className="book-visit-header-btn"
                  id="owner-edit-listing-main"
                  style={{ textDecoration: 'none' }}
                >
                  <span>✏️ Edit My Listing</span>
                </Link>
              ) : (
                <button
                  type="button"
                  className="book-visit-header-btn"
                  onClick={() => setIsBookingOpen(true)}
                  id="book-visit-btn-main"
                  disabled={!isAvailable}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <span>{isAvailable ? 'Book a Visit' : 'Currently Unavailable'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Property Specifications Section */}
          <div className="details-card">
            <h2 className="section-heading">
              {isCommercial ? 'Commercial Property Specifications' : 'Property & Facility Specifications'}
            </h2>

            <div className="specs-grid">
              {(sizeSqFt || details?.area) && (
                <div className="spec-tile highlight-tile">
                  <span className="spec-tile-label">Area Size</span>
                  <strong className="spec-tile-value highlight-value">
                    📐 {sizeSqFt ? `${sizeSqFt} sq.ft` : details.area}
                  </strong>
                  <span className="spec-tile-note">Carpet / Built-up Area</span>
                </div>
              )}

              {isRoomOrPg && (roomType || details?.roomType) && (
                <div className="spec-tile highlight-tile">
                  <span className="spec-tile-label">Room Type</span>
                  <strong className="spec-tile-value highlight-value">
                    🛏️ {roomType || details.roomType}
                  </strong>
                  <span className="spec-tile-note">Occupancy</span>
                </div>
              )}

              {bedrooms != null && (
                <div className="spec-tile highlight-tile">
                  <span className="spec-tile-label">Bedrooms</span>
                  <strong className="spec-tile-value highlight-value">🛏️ {bedrooms} BHK</strong>
                  <span className="spec-tile-note">Configuration</span>
                </div>
              )}

              {bathrooms != null && (
                <div className="spec-tile">
                  <span className="spec-tile-label">Bathrooms</span>
                  <strong className="spec-tile-value">🚿 {bathrooms}</strong>
                  <span className="spec-tile-note">Washrooms</span>
                </div>
              )}

              {furnishing && (
                <div className="spec-tile">
                  <span className="spec-tile-label">Furnishing Status</span>
                  <strong className="spec-tile-value">🛋️ {furnishing}</strong>
                  <span className="spec-tile-note">Interior Setup</span>
                </div>
              )}

              {floor && (
                <div className="spec-tile">
                  <span className="spec-tile-label">Floor Position</span>
                  <strong className="spec-tile-value">🏢 {floor}</strong>
                  <span className="spec-tile-note">Level</span>
                </div>
              )}

              {parking && (
                <div className="spec-tile">
                  <span className="spec-tile-label">Parking</span>
                  <strong className="spec-tile-value">🚗 {parking}</strong>
                  <span className="spec-tile-note">Vehicle Space</span>
                </div>
              )}

              {!isSale && securityDeposit != null && (
                <div className="spec-tile">
                  <span className="spec-tile-label">Security Deposit</span>
                  <strong className="spec-tile-value">{formatINR(securityDeposit)}</strong>
                  <span className="spec-tile-note">Refundable Deposit</span>
                </div>
              )}

              {suitableFor && (
                <div className="spec-tile full-width-tile">
                  <span className="spec-tile-label">Suitable For</span>
                  <strong className="spec-tile-value">💼 {suitableFor}</strong>
                </div>
              )}

              {availableFor && (
                <div className="spec-tile full-width-tile">
                  <span className="spec-tile-label">Preferred Occupants</span>
                  <strong className="spec-tile-value">👥 {availableFor}</strong>
                </div>
              )}

              {displayAmenities.length > 0 && (
                <div className="spec-tile full-width-tile">
                  <span className="spec-tile-label">Included Facilities & Amenities</span>
                  <div className="facilities-pills-list">
                    {displayAmenities.map((facility, idx) => (
                      <span key={idx} className="facility-pill">
                        ✨ {facility}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Full Description Section */}
          <div className="details-card">
            <h2 className="section-heading">Property Description</h2>
            <p className="full-description-text">{description}</p>
          </div>

          {/* Owner Contact Section */}
          <div className="details-card contact-section-card">
            <h2 className="section-heading">Owner Contact</h2>
            {showDirectPhone && directPhone ? (
              <ContactOwnerSection
                ownerName={displayName}
                ownerPhone={directPhone}
                propertyTitle={title}
              />
            ) : isOwnListing ? (
              <div className="privacy-contact-card" id="owner-self-listing-note">
                <p>
                  This is <strong>your own property listing</strong>. Manage availability, details, and incoming visitor requests from your Owner Dashboard.
                </p>
                <Link
                  to={`/dashboard/edit/${property.id}`}
                  className="book-visit-primary-btn"
                  style={{ textDecoration: 'none' }}
                >
                  Manage / Edit Listing
                </Link>
              </div>
            ) : (
              <div className="privacy-contact-card">
                <p>
                  <strong>{displayName}</strong> prefers inquiries through verified visit requests so personal contact numbers stay protected.
                </p>
                <button
                  type="button"
                  className="book-visit-primary-btn"
                  onClick={() => setIsBookingOpen(true)}
                  disabled={!isAvailable}
                >
                  Send Visit / Contact Request
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Sidebar */}
        <aside className="details-sidebar-column">
          <div className="sticky-sidebar-card">
            <div className="rent-pricing-block">
              <span className="pricing-label">{isSale ? 'Asking Sale Price' : 'Monthly Rent'}</span>
              <div className="pricing-value">
                {formatINR(numericPrice)}
                {!isSale && <small> / month</small>}
              </div>
              {!isSale && securityDeposit != null && (
                <p className="pricing-deposit">Deposit: {formatINR(securityDeposit)}</p>
              )}
              <p className="pricing-subtext">
                {isSale ? 'Direct Owner Sale • Zero Brokerage' : 'Direct from Owner • Zero Brokerage'}
              </p>

              {isOwnListing ? (
                <Link
                  to={`/dashboard/edit/${property.id}`}
                  className="book-visit-primary-btn"
                  id="owner-edit-listing-sidebar"
                  style={{ textDecoration: 'none' }}
                >
                  <span>✏️ Manage Your Listing</span>
                </Link>
              ) : (
                <button
                  type="button"
                  className="book-visit-primary-btn"
                  onClick={() => setIsBookingOpen(true)}
                  id="book-visit-btn-sidebar"
                  disabled={!isAvailable}
                  title="Schedule an in-person visit to inspect this space"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <span>{isAvailable ? 'Book a Visit' : 'Unavailable'}</span>
                </button>
              )}
            </div>

            {showDirectPhone && directPhone && (
              <div className="sidebar-contact-widget">
                <ContactOwnerSection
                  ownerName={displayName}
                  ownerPhone={directPhone}
                  propertyTitle={title}
                />
              </div>
            )}
          </div>
        </aside>
      </div>

      <BookVisitModal
        property={property}
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
      />
    </div>
  );
}

function PropertyDetailsPage() {
  const { id } = useParams();
  return <PropertyDetailsContent key={id} id={id} />;
}

export default PropertyDetailsPage;
