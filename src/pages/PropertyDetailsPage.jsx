import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  CATEGORIES,
  TRANSACTION_TYPES,
  AVAILABILITY_STATUS,
  formatINR,
} from '../constants/propertyConstants';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  getAvailabilityLabel,
  getCategoryLabel,
  getFurnishingLabel,
  getTransactionLabel,
} from '../utils/languageUtils';
import { getPropertyById } from '../services/propertyService';
import { getUserFavoriteIds, toggleFavorite } from '../services/favoriteService';
import ContactOwnerSection from '../components/ContactOwnerSection';
import BookVisitModal from '../components/BookVisitModal';
import './PropertyDetailsPage.css';

function PropertyDetailsContent({ id }) {
  const { user, isAuthenticated } = useAuth();
  const { t } = useLanguage();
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
        <Link to="/properties" className="back-link"><span aria-hidden="true">←</span> {t('details.backToListings')}</Link>
        <div className="details-loading-card">
          <div className="spinner"></div>
          <p>{t('details.loadingDetails')}</p>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="property-details-page container">
        <Link to="/properties" className="back-link"><span aria-hidden="true">←</span> {t('details.backToListings')}</Link>
        <div className="not-found-card">
          <div className="not-found-icon">🏢</div>
          <h2>{t('details.notFoundTitle')}</h2>
          <p>{t('details.notFoundDesc')}</p>
          <Link to="/properties" className="primary-action-btn">
            {t('details.browseAllAvailable')}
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

  const displayName = publicOwnerName || t('common.ownerFallback');
  const categoryLabel = getCategoryLabel(category, t);
  const transactionLabel = getTransactionLabel(transactionType, t);
  const availabilityLabel = getAvailabilityLabel(availability, t);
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
          <svg className="rtl-flip-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          {t('details.backToListings')}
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
                alt={t('details.photoAlt', { title, index: activeImageIndex + 1 })}
                className="hero-display-image"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = fallbackImg;
                }}
              />
              <div className="details-top-badges">
                <span className={`details-category-badge ${isCommercial ? 'badge-commercial' : 'badge-residential'}`}>
                  {categoryLabel}
                </span>
                <span className={`details-tx-badge ${isSale ? 'tx-sale' : 'tx-rent'}`}>
                  {transactionLabel}
                </span>
              </div>
              <div className="image-counter" dir="ltr">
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
                    aria-label={t('details.showPhotoAria', { index: index + 1 })}
                  >
                    <img
                      src={imgUrl}
                      alt={t('details.thumbnailAlt', { index: index + 1 })}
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
                <strong>{t('details.availabilityLabel')}</strong> {availabilityNote || availabilityLabel}
              </div>

              {dataInfo.isLive ? (
                <span className="data-source-badge live" title={t('details.loadedFirestoreTitle')}>
                  <span className="badge-dot live-dot"></span> {t('common.liveFirestore')}
                </span>
              ) : (
                <span className="data-source-badge local" title={t('details.loadedLocalTitle')}>
                  <span className="badge-dot local-dot"></span> {t('common.localDemoData')}
                </span>
              )}

              <button
                type="button"
                className={`favorite-details-btn ${displayFavorite ? 'is-favorited' : ''}`}
                onClick={handleToggleFavorite}
                disabled={favoriteBusy}
                id="details-favorite-btn"
              >
                {displayFavorite ? t('details.savedBtn') : t('details.savePropertyBtn')}
              </button>

              {isOwnListing ? (
                <Link
                  to={`/dashboard/edit/${property.id}`}
                  className="book-visit-header-btn"
                  id="owner-edit-listing-main"
                  style={{ textDecoration: 'none' }}
                >
                  <span>{t('details.editMyListingBtn')}</span>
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
                  <span>{isAvailable ? t('details.bookVisitBtn') : t('details.currentlyUnavailableBtn')}</span>
                </button>
              )}
            </div>
          </div>

          {/* Property Specifications Section */}
          <div className="details-card">
            <h2 className="section-heading">
              {isCommercial ? t('details.specsCommercialTitle') : t('details.specsResidentialTitle')}
            </h2>

            <div className="specs-grid">
              {(sizeSqFt || details?.area) && (
                <div className="spec-tile highlight-tile">
                  <span className="spec-tile-label">{t('details.areaSize')}</span>
                  <strong className="spec-tile-value highlight-value">
                    📐 {sizeSqFt ? `${sizeSqFt} ${t('common.sqFt')}` : details.area}
                  </strong>
                  <span className="spec-tile-note">{t('details.areaNote')}</span>
                </div>
              )}

              {isRoomOrPg && (roomType || details?.roomType) && (
                <div className="spec-tile highlight-tile">
                  <span className="spec-tile-label">{t('details.roomType')}</span>
                  <strong className="spec-tile-value highlight-value">
                    🛏️ {roomType || details.roomType}
                  </strong>
                  <span className="spec-tile-note">{t('details.occupancyNote')}</span>
                </div>
              )}

              {bedrooms != null && (
                <div className="spec-tile highlight-tile">
                  <span className="spec-tile-label">{t('details.bedrooms')}</span>
                  <strong className="spec-tile-value highlight-value">🛏️ {bedrooms} {t('common.bhk')}</strong>
                  <span className="spec-tile-note">{t('details.configNote')}</span>
                </div>
              )}

              {bathrooms != null && (
                <div className="spec-tile">
                  <span className="spec-tile-label">{t('details.bathrooms')}</span>
                  <strong className="spec-tile-value">🚿 {bathrooms}</strong>
                  <span className="spec-tile-note">{t('details.washroomsNote')}</span>
                </div>
              )}

              {furnishing && (
                <div className="spec-tile">
                  <span className="spec-tile-label">{t('details.furnishingStatus')}</span>
                  <strong className="spec-tile-value">🛋️ {getFurnishingLabel(furnishing, t)}</strong>
                  <span className="spec-tile-note">{t('details.interiorSetup')}</span>
                </div>
              )}

              {floor && (
                <div className="spec-tile">
                  <span className="spec-tile-label">{t('details.floorPosition')}</span>
                  <strong className="spec-tile-value">🏢 {floor}</strong>
                  <span className="spec-tile-note">{t('details.levelNote')}</span>
                </div>
              )}

              {parking && (
                <div className="spec-tile">
                  <span className="spec-tile-label">{t('details.parking')}</span>
                  <strong className="spec-tile-value">🚗 {parking}</strong>
                  <span className="spec-tile-note">{t('details.vehicleSpace')}</span>
                </div>
              )}

              {!isSale && securityDeposit != null && (
                <div className="spec-tile">
                  <span className="spec-tile-label">{t('details.securityDeposit')}</span>
                  <strong className="spec-tile-value ltr-isolate" dir="ltr">{formatINR(securityDeposit)}</strong>
                  <span className="spec-tile-note">{t('details.refundableDeposit')}</span>
                </div>
              )}

              {suitableFor && (
                <div className="spec-tile full-width-tile">
                  <span className="spec-tile-label">{t('details.suitableFor')}</span>
                  <strong className="spec-tile-value">💼 {suitableFor}</strong>
                </div>
              )}

              {availableFor && (
                <div className="spec-tile full-width-tile">
                  <span className="spec-tile-label">{t('details.preferredOccupants')}</span>
                  <strong className="spec-tile-value">👥 {availableFor}</strong>
                </div>
              )}

              {displayAmenities.length > 0 && (
                <div className="spec-tile full-width-tile">
                  <span className="spec-tile-label">{t('details.includedAmenities')}</span>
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
            <h2 className="section-heading">{t('details.descriptionHeading')}</h2>
            <p className="full-description-text">{description}</p>
          </div>

          {/* Owner Contact Section */}
          <div className="details-card contact-section-card">
            <h2 className="section-heading">{t('details.ownerContactHeading')}</h2>
            {showDirectPhone && directPhone ? (
              <ContactOwnerSection
                ownerName={displayName}
                ownerPhone={directPhone}
                propertyTitle={title}
              />
            ) : isOwnListing ? (
              <div className="privacy-contact-card" id="owner-self-listing-note">
                <p>
                  {t('details.ownListingNotePrefix')} <strong>{t('details.ownListingNoteStrong')}</strong>
                  {t('details.ownListingNoteSuffix')}
                </p>
                <Link
                  to={`/dashboard/edit/${property.id}`}
                  className="book-visit-primary-btn"
                  style={{ textDecoration: 'none' }}
                >
                  {t('details.manageEditListingBtn')}
                </Link>
              </div>
            ) : (
              <div className="privacy-contact-card">
                <p>
                  <strong>{displayName}</strong> {t('details.privacyNotePrefix')}
                </p>
                <button
                  type="button"
                  className="book-visit-primary-btn"
                  onClick={() => setIsBookingOpen(true)}
                  disabled={!isAvailable}
                >
                  {t('details.sendVisitRequestBtn')}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Sidebar */}
        <aside className="details-sidebar-column">
          <div className="sticky-sidebar-card">
            <div className="rent-pricing-block">
              <span className="pricing-label">{isSale ? t('details.askingSalePrice') : t('details.monthlyRent')}</span>
              <div className="pricing-value" dir="ltr">
                {formatINR(numericPrice)}
                {!isSale && <small> {t('details.perMonthText')}</small>}
              </div>
              {!isSale && securityDeposit != null && (
                <p className="pricing-deposit">{t('details.depositShort', { amount: formatINR(securityDeposit) })}</p>
              )}
              <p className="pricing-subtext">
                {isSale ? t('details.directSaleNote') : t('details.directRentNote')}
              </p>

              {isOwnListing ? (
                <Link
                  to={`/dashboard/edit/${property.id}`}
                  className="book-visit-primary-btn"
                  id="owner-edit-listing-sidebar"
                  style={{ textDecoration: 'none' }}
                >
                  <span>{t('details.manageYourListingBtn')}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  className="book-visit-primary-btn"
                  onClick={() => setIsBookingOpen(true)}
                  id="book-visit-btn-sidebar"
                  disabled={!isAvailable}
                  title={t('details.bookVisitTooltip')}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <span>{isAvailable ? t('details.bookVisitBtn') : t('details.unavailableShort')}</span>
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
