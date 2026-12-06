import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { CATEGORIES, TRANSACTION_TYPES, AVAILABILITY_STATUS } from '../constants/propertyConstants';
import { getPropertyById } from '../services/propertyService';
import { getUserFavoriteIds, toggleFavorite } from '../services/favoriteService';
import { normalizeProperty } from '../utils/propertyNormalizer';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  getCategoryLabel,
  getTransactionLabel,
  getAvailabilityLabel,
  getFurnishingLabel,
  formatLocalizedListingPrice,
} from '../utils/languageUtils';
import { formatINR } from '../constants/propertyConstants';
import ContactOwnerSection from '../components/ContactOwnerSection';
import BookVisitModal from '../components/BookVisitModal';
import { EmptyStateIllustration } from '../components/Illustrations';
import {
  ArrowLeftIcon,
  MapPinIcon,
  HeartIcon,
  EditIcon,
  CalendarIcon,
  LockIcon,
  MaximizeIcon,
  BedIcon,
  BathIcon,
  SofaIcon,
  LayersIcon,
  CarIcon,
  RupeeBadgeIcon,
  UsersIcon,
  BriefcaseIcon,
  CheckCircleIcon,
} from '../components/Icons';
import './PropertyDetailsPage.css';

function PropertyDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState('firestore');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState(() => new Set());

  useEffect(() => {
    let isMounted = true;
    getPropertyById(id)
      .then(({ data: fetched, source: fetchedSource }) => {
        if (isMounted) {
          setProperty(fetched);
          setSource(fetchedSource);
          setSelectedImageIndex(0);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    if (!user?.uid) return undefined;
    let isMounted = true;
    getUserFavoriteIds(user.uid)
      .then((ids) => {
        if (isMounted) setFavoriteIds(ids);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [user?.uid]);

  if (loading) {
    return (
      <div className="property-details-page">
        <div className="ee-container">
          <div className="loading-state-panel">
            <div className="loading-spinner" />
            <p>{t('details.loadingDetails')}</p>
          </div>
        </div>
      </div>
    );
  }

  const normalized = property ? normalizeProperty(property) : null;

  if (!normalized) {
    return (
      <div className="property-details-page">
        <div className="ee-container">
          <div className="empty-state-panel">
            <EmptyStateIllustration variant="notFound" />
            <h2 className="editorial-heading">{t('details.notFoundTitle')}</h2>
            <p>{t('details.notFoundDesc')}</p>
            <Link to="/properties" className="ee-btn ee-btn-primary">
              {t('details.browseAllAvailable')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isCommercial = normalized.category === CATEGORIES.COMMERCIAL;
  const isSale = normalized.transactionType === TRANSACTION_TYPES.SALE;
  const isUnavailable = normalized.availability === AVAILABILITY_STATUS.UNAVAILABLE;
  const isOwnerOfListing = Boolean(user && normalized.ownerId && user.uid === normalized.ownerId);
  const isSaved = user?.uid ? favoriteIds.has(normalized.id) : false;

  const fallbackImage = isCommercial
    ? '/images/shop-placeholder.svg'
    : '/images/room-placeholder.svg';

  const galleryImages = normalized.images.length > 0 ? normalized.images : [fallbackImage];
  const activeImage = galleryImages[selectedImageIndex] || galleryImages[0];

  const handleToggleFavorite = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    const isCurrentlyFavorite = favoriteIds.has(normalized.id);
    try {
      const nowSaved = await toggleFavorite(user.uid, normalized.id, isCurrentlyFavorite);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (nowSaved) next.add(normalized.id);
        else next.delete(normalized.id);
        return next;
      });
    } catch {
      // ignore failure safely
    }
  };

  return (
    <div className="property-details-page">
      <div className="ee-container">
        <Link to="/properties" className="back-link">
          <ArrowLeftIcon size={16} />
          <span>{t('details.backToListings')}</span>
        </Link>

        {/* Top Header */}
        <div className="details-top-header">
          <div className="details-title-block">
            <div className="details-eyebrow-bar">
              <span className="details-badge details-badge-tx">
                {getTransactionLabel(normalized.transactionType, t)}
              </span>
              <span className="details-badge details-badge-cat">
                {getCategoryLabel(normalized.category, t)}
              </span>
              <span
                className={`details-badge details-badge-status${
                  isUnavailable ? ' status-unavailable' : ' status-available'
                }`}
              >
                {getAvailabilityLabel(normalized.availability, t)}
              </span>
              <span
                className="details-source-tag"
                title={
                  source === 'firestore'
                    ? t('details.loadedFirestoreTitle')
                    : t('details.loadedLocalTitle')
                }
              >
                {source === 'firestore' ? t('common.liveFirestore') : t('common.localDemoData')}
              </span>
            </div>

            <h1 className="editorial-heading details-title">{normalized.title}</h1>

            <p className="details-location-line">
              <MapPinIcon size={16} className="details-loc-icon" />
              <span>{normalized.locationData?.fullAddress || normalized.location}</span>
              {normalized.locationData?.pincode && (
                <span className="tabular-nums">· {normalized.locationData.pincode}</span>
              )}
            </p>
          </div>

          <div className="details-header-actions">
            <button
              id="details-favorite-btn"
              type="button"
              className={`ee-btn ee-btn-secondary save-prop-btn${isSaved ? ' saved' : ''}`}
              onClick={handleToggleFavorite}
            >
              <HeartIcon filled={isSaved} size={17} />
              <span>{isSaved ? t('details.savedBtn') : t('details.savePropertyBtn')}</span>
            </button>

            {isOwnerOfListing && (
              <Link
                to={`/dashboard/edit/${normalized.id}`}
                className="ee-btn ee-btn-secondary"
              >
                <EditIcon size={16} />
                <span>{t('details.editMyListingBtn')}</span>
              </Link>
            )}
          </div>
        </div>

        {/* Main 2fr / 1fr Editorial Layout */}
        <div className="details-grid">
          <div className="details-main-col">
            {/* Media Showcase */}
            <div className="details-gallery">
              <div className="gallery-main-frame">
                <img
                  src={activeImage}
                  alt={t('details.photoAlt', { title: normalized.title })}
                  className="gallery-main-img"
                  onError={(e) => {
                    if (e.currentTarget.src !== fallbackImage) {
                      e.currentTarget.src = fallbackImage;
                    }
                  }}
                />
              </div>

              {galleryImages.length > 1 && (
                <div className="gallery-thumbs">
                  {galleryImages.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      className={`gallery-thumb-btn${idx === selectedImageIndex ? ' active' : ''}`}
                      onClick={() => setSelectedImageIndex(idx)}
                      aria-label={t('details.showPhotoAria', { num: idx + 1 })}
                    >
                      <img
                        src={imgUrl}
                        alt={t('details.thumbnailAlt', { num: idx + 1 })}
                        onError={(e) => {
                          e.currentTarget.src = fallbackImage;
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Specifications Grid */}
            <section className="details-section-card">
              <span className="eyebrow-label">{t('details.specsAndFeatures')}</span>
              <h2 className="editorial-heading">
                {isCommercial ? t('details.specsCommercialTitle') : t('details.specsResidentialTitle')}
              </h2>

              <div className="specs-grid">
                {normalized.sizeSqFt ? (
                  <div className="spec-item">
                    <div className="spec-icon-box">
                      <MaximizeIcon size={18} />
                    </div>
                    <div>
                      <span className="spec-label">{t('details.areaSize')}</span>
                      <strong className="spec-val tabular-nums">
                        {normalized.sizeSqFt} {t('common.sqFt')}
                      </strong>
                      <span className="spec-sub">{t('details.areaNote')}</span>
                    </div>
                  </div>
                ) : null}

                {!isCommercial && normalized.roomType && (
                  <div className="spec-item">
                    <div className="spec-icon-box">
                      <BedIcon size={18} />
                    </div>
                    <div>
                      <span className="spec-label">{t('details.roomType')}</span>
                      <strong className="spec-val">{normalized.roomType}</strong>
                      <span className="spec-sub">{t('details.occupancyNote')}</span>
                    </div>
                  </div>
                )}

                {!isCommercial && normalized.bedrooms ? (
                  <div className="spec-item">
                    <div className="spec-icon-box">
                      <BedIcon size={18} />
                    </div>
                    <div>
                      <span className="spec-label">{t('details.bedrooms')}</span>
                      <strong className="spec-val tabular-nums">
                        {normalized.bedrooms} {t('common.bhk')}
                      </strong>
                      <span className="spec-sub">{t('details.configNote')}</span>
                    </div>
                  </div>
                ) : null}

                {normalized.bathrooms ? (
                  <div className="spec-item">
                    <div className="spec-icon-box">
                      <BathIcon size={18} />
                    </div>
                    <div>
                      <span className="spec-label">{t('details.bathrooms')}</span>
                      <strong className="spec-val tabular-nums">{normalized.bathrooms}</strong>
                      <span className="spec-sub">{t('details.washroomsNote')}</span>
                    </div>
                  </div>
                ) : null}

                {normalized.furnishing && (
                  <div className="spec-item">
                    <div className="spec-icon-box">
                      <SofaIcon size={18} />
                    </div>
                    <div>
                      <span className="spec-label">{t('details.furnishingStatus')}</span>
                      <strong className="spec-val">
                        {getFurnishingLabel(normalized.furnishing, t)}
                      </strong>
                      <span className="spec-sub">{t('details.interiorSetup')}</span>
                    </div>
                  </div>
                )}

                {normalized.floor && (
                  <div className="spec-item">
                    <div className="spec-icon-box">
                      <LayersIcon size={18} />
                    </div>
                    <div>
                      <span className="spec-label">{t('details.floorPosition')}</span>
                      <strong className="spec-val">{normalized.floor}</strong>
                      <span className="spec-sub">{t('details.levelNote')}</span>
                    </div>
                  </div>
                )}

                {normalized.parking && (
                  <div className="spec-item">
                    <div className="spec-icon-box">
                      <CarIcon size={18} />
                    </div>
                    <div>
                      <span className="spec-label">{t('details.parking')}</span>
                      <strong className="spec-val">{normalized.parking}</strong>
                      <span className="spec-sub">{t('details.vehicleSpace')}</span>
                    </div>
                  </div>
                )}

                {!isSale && normalized.securityDeposit != null && (
                  <div className="spec-item">
                    <div className="spec-icon-box">
                      <RupeeBadgeIcon size={18} />
                    </div>
                    <div>
                      <span className="spec-label">{t('details.securityDeposit')}</span>
                      <strong className="spec-val tabular-nums ltr-isolate">
                        {formatINR(normalized.securityDeposit)}
                      </strong>
                      <span className="spec-sub">{t('details.refundableDeposit')}</span>
                    </div>
                  </div>
                )}

                {(normalized.suitableFor || normalized.availableFor) && (
                  <div className="spec-item">
                    <div className="spec-icon-box">
                      {isCommercial ? <BriefcaseIcon size={18} /> : <UsersIcon size={18} />}
                    </div>
                    <div>
                      <span className="spec-label">{t('details.suitableFor')}</span>
                      <strong className="spec-val">
                        {normalized.suitableFor || normalized.availableFor}
                      </strong>
                      <span className="spec-sub">{t('details.preferredOccupants')}</span>
                    </div>
                  </div>
                )}
              </div>

              {normalized.amenities.length > 0 && (
                <div className="details-amenities-block">
                  <h3>{t('details.includedAmenities')}</h3>
                  <div className="amenities-chips">
                    {normalized.amenities.map((amenity) => (
                      <span key={amenity} className="amenity-chip">
                        <CheckCircleIcon size={13} />
                        <span>{amenity}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Description */}
            {normalized.description && (
              <section className="details-section-card">
                <h2 className="editorial-heading">{t('details.descriptionHeading')}</h2>
                <p className="details-description-text">{normalized.description}</p>
              </section>
            )}
          </div>

          {/* Right Sticky Pricing & Inquiry Rail */}
          <aside className="details-sidebar">
            <div className="sidebar-inquiry-card">
              <span className="sidebar-price-eyebrow">
                {isSale ? t('details.askingSalePrice') : t('details.monthlyRent')}
              </span>

              <div className="sidebar-price-row">
                <span className="sidebar-price tabular-nums ltr-isolate">
                  {formatLocalizedListingPrice(
                    normalized.price,
                    normalized.transactionType,
                    normalized.rentPeriod,
                    t
                  )}
                </span>
              </div>

              {!isSale && normalized.securityDeposit != null && (
                <p className="sidebar-deposit-note tabular-nums">
                  {t('details.depositShort', {
                    amount: formatINR(normalized.securityDeposit),
                  })}
                </p>
              )}

              <p className="sidebar-deal-note">
                {isSale ? t('details.directSaleNote') : t('details.directRentNote')}
              </p>

              <div className="sidebar-cta-stack">
                {isOwnerOfListing ? (
                  <>
                    <div id="owner-self-listing-note" className="owner-self-box">
                      <p>
                        {t('details.ownListingNotePrefix')}{' '}
                        <strong>{t('details.ownListingNoteStrong')}</strong>
                        {t('details.ownListingNoteSuffix')}
                      </p>
                    </div>
                    <Link
                      id="owner-edit-listing-sidebar"
                      to={`/dashboard/edit/${normalized.id}`}
                      className="ee-btn ee-btn-primary sidebar-primary-btn"
                    >
                      <EditIcon size={16} />
                      <span>{t('details.manageYourListingBtn')}</span>
                    </Link>
                  </>
                ) : (
                  <button
                    id="book-visit-btn-sidebar"
                    type="button"
                    className="ee-btn ee-btn-primary sidebar-primary-btn"
                    onClick={() => setIsBookModalOpen(true)}
                    disabled={isUnavailable}
                  >
                    <CalendarIcon size={16} />
                    <span>
                      {isUnavailable
                        ? t('details.currentlyUnavailableBtn')
                        : t('details.bookVisitBtn')}
                    </span>
                  </button>
                )}

                {!normalized.showDirectPhone && (
                  <div className="sidebar-privacy-note">
                    <LockIcon size={15} className="privacy-icon" />
                    <p>
                      <strong>{normalized.publicOwnerName}</strong>{' '}
                      {t('details.privacyNotePrefix')}
                    </p>
                  </div>
                )}
              </div>

              <ContactOwnerSection
                propertyTitle={normalized.title}
                ownerName={normalized.publicOwnerName}
                ownerPhone={normalized.directPhone}
                showDirectPhone={normalized.showDirectPhone}
              />
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Sticky Action Bar */}
      <div className="mobile-sticky-bar">
        <div className="mobile-sticky-price">
          <span className="mobile-sticky-label">
            {isSale ? t('details.askingSalePrice') : t('details.monthlyRent')}
          </span>
          <strong className="tabular-nums ltr-isolate">
            {formatLocalizedListingPrice(
              normalized.price,
              normalized.transactionType,
              normalized.rentPeriod,
              t
            )}
          </strong>
        </div>

        {isOwnerOfListing ? (
          <Link
            to={`/dashboard/edit/${normalized.id}`}
            className="ee-btn ee-btn-primary mobile-sticky-cta"
          >
            {t('details.editMyListingBtn')}
          </Link>
        ) : (
          <button
            id="book-visit-btn-mobile"
            type="button"
            className="ee-btn ee-btn-primary mobile-sticky-cta"
            onClick={() => setIsBookModalOpen(true)}
            disabled={isUnavailable}
          >
            {isUnavailable ? t('details.unavailableShort') : t('details.bookVisitBtn')}
          </button>
        )}
      </div>

      {isBookModalOpen && (
        <BookVisitModal
          property={normalized}
          isOpen={isBookModalOpen}
          onClose={() => setIsBookModalOpen(false)}
        />
      )}
    </div>
  );
}

export default PropertyDetailsPage;
