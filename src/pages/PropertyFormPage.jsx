import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CATEGORIES,
  ALL_CATEGORIES,
  TRANSACTION_TYPES,
  AVAILABILITY_STATUS,
  FURNISHING_OPTIONS,
  RENTAL_ONLY_CATEGORIES,
  MAX_IMAGES_PER_PROPERTY,
} from '../constants/propertyConstants';
import {
  getPropertyById,
  buildPropertyPayload,
  createProperty,
  updateProperty,
} from '../services/propertyService';
import {
  getStorageStatus,
  validateImageFile,
  uploadImagesWithRollback,
  deletePropertyImageByPath,
} from '../services/storageService';
import { isValidPhoneNumber } from '../services/visitService';
import { normalizeProperty } from '../utils/propertyNormalizer';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  getCategoryLabel,
  getAvailabilityLabel,
  getFurnishingLabel,
  localizeStorageError,
} from '../utils/languageUtils';
import PropertyCard from '../components/PropertyCard';
import {
  ArrowLeftIcon,
  AlertIcon,
  CloseIcon,
  PlusIcon,
  LockIcon,
} from '../components/Icons';
import './PropertyFormPage.css';

function PropertyFormPage() {
  const { id: editId } = useParams();
  const isEditMode = Boolean(editId);
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { t } = useLanguage();
  const fileInputRef = useRef(null);

  const storageStatus = getStorageStatus();

  const [loadingExisting, setLoadingExisting] = useState(() => Boolean(editId));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [showMobilePreview, setShowMobilePreview] = useState(false);

  // Form fields
  const [transactionType, setTransactionType] = useState(TRANSACTION_TYPES.RENT);
  const [category, setCategory] = useState(CATEGORIES.COMMERCIAL);
  const [availability, setAvailability] = useState(AVAILABILITY_STATUS.AVAILABLE);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [securityDeposit, setSecurityDeposit] = useState('');
  const [city, setCity] = useState('');
  const [locality, setLocality] = useState('');
  const [pincode, setPincode] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [sizeSqFt, setSizeSqFt] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [roomType, setRoomType] = useState('');
  const [furnishing, setFurnishing] = useState('Unfurnished');
  const [floor, setFloor] = useState('');
  const [parking, setParking] = useState('');
  const [suitableFor, setSuitableFor] = useState('');
  const [availableFor, setAvailableFor] = useState('');
  const [amenitiesInput, setAmenitiesInput] = useState('');
  const [description, setDescription] = useState('');

  // Media & contact privacy
  const [savedImages, setSavedImages] = useState([]); // { url, path }
  const [removedSavedPaths, setRemovedSavedPaths] = useState([]);
  const [pendingFiles, setPendingFiles] = useState([]); // { id, file, previewUrl }
  const [manualImageUrl, setManualImageUrl] = useState('');
  const [showDirectPhone, setShowDirectPhone] = useState(false);
  const [publicOwnerPhone, setPublicOwnerPhone] = useState(() => profile?.phoneNumber || '');

  useEffect(() => {
    if (!isEditMode || !editId) return undefined;
    let mounted = true;

    getPropertyById(editId)
      .then(({ data: existing }) => {
        if (!mounted) return;
        if (!existing) {
          setError(t('form.errNotFound'));
          setLoadingExisting(false);
          return;
        }
        if (!existing.ownerId || existing.ownerId !== user?.uid) {
          setError(t('form.errAccessDenied'));
          setLoadingExisting(false);
          return;
        }

        setTransactionType(existing.transactionType || TRANSACTION_TYPES.RENT);
        setCategory(existing.category || CATEGORIES.COMMERCIAL);
        setAvailability(existing.availability || AVAILABILITY_STATUS.AVAILABLE);
        setTitle(existing.title || '');
        setPrice(existing.price ? String(existing.price) : '');
        setSecurityDeposit(
          existing.securityDeposit != null ? String(existing.securityDeposit) : ''
        );
        setCity(existing.locationData?.city || '');
        setLocality(existing.locationData?.locality || '');
        setPincode(existing.locationData?.pincode || '');
        setFullAddress(existing.locationData?.fullAddress || '');
        setSizeSqFt(existing.sizeSqFt ? String(existing.sizeSqFt) : '');
        setBedrooms(existing.bedrooms ? String(existing.bedrooms) : '');
        setBathrooms(existing.bathrooms ? String(existing.bathrooms) : '');
        setRoomType(existing.roomType || '');
        setFurnishing(existing.furnishing || 'Unfurnished');
        setFloor(existing.floor || '');
        setParking(existing.parking || '');
        setSuitableFor(existing.suitableFor || '');
        setAvailableFor(existing.availableFor || '');
        setAmenitiesInput((existing.amenities || []).join(', '));
        setDescription(existing.description || '');

        const existingPaths = Array.isArray(existing.imagePaths) ? existing.imagePaths.filter(Boolean) : [];
        const rawImages = existing.images || [];
        const imgs = rawImages.map((url, idx) => {
          const matchedPath =
            existingPaths.find((p) => url.includes(encodeURIComponent(p))) ||
            (existingPaths.length === rawImages.length ? existingPaths[idx] : '');
          return {
            url,
            path: matchedPath || '',
          };
        });
        setSavedImages(imgs);
        setShowDirectPhone(Boolean(existing.showDirectPhone));
        setPublicOwnerPhone(existing.directPhone || profile?.phoneNumber || '');
        setLoadingExisting(false);
      })
      .catch((err) => {
        if (mounted) {
          setError(err.message || t('form.errLoadListing'));
          setLoadingExisting(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [isEditMode, editId, user?.uid, profile?.phoneNumber, t]);

  const isCommercial = category === CATEGORIES.COMMERCIAL;
  const isSale = transactionType === TRANSACTION_TYPES.SALE;
  const isPgCategory = RENTAL_ONLY_CATEGORIES.includes(category);
  const totalImagesCount = savedImages.length + pendingFiles.length;

  const handleTransactionToggle = (nextTx) => {
    if (nextTx === TRANSACTION_TYPES.SALE && isPgCategory) {
      setError(t('form.errStrictRentOnly'));
      return;
    }
    setError('');
    setTransactionType(nextTx);
  };

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    if (RENTAL_ONLY_CATEGORIES.includes(nextCategory) && transactionType === TRANSACTION_TYPES.SALE) {
      setTransactionType(TRANSACTION_TYPES.RENT);
      setError(t('form.errStrictRentOnly'));
    } else {
      setError('');
    }
  };

  const handleFileSelection = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setError('');

    const remaining = MAX_IMAGES_PER_PROPERTY - totalImagesCount;
    if (remaining <= 0) {
      setError(t('form.errMaxImages', { max: MAX_IMAGES_PER_PROPERTY }));
      e.target.value = '';
      return;
    }

    const accepted = [];
    for (const file of files.slice(0, remaining)) {
      const check = validateImageFile(file);
      if (!check.valid) {
        setError(check.error);
        e.target.value = '';
        return;
      }
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setPendingFiles((prev) => [...prev, ...accepted]);
    e.target.value = '';
  };

  const handleAddManualUrl = () => {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    setError('');

    if (totalImagesCount >= MAX_IMAGES_PER_PROPERTY) {
      setError(t('form.errMaxImages', { max: MAX_IMAGES_PER_PROPERTY }));
      return;
    }

    if (!/^https:\/\/.+/i.test(trimmed)) {
      setError(t('form.errHttpsUrl'));
      return;
    }

    setSavedImages((prev) => [...prev, { url: trimmed, path: '' }]);
    setManualImageUrl('');
  };

  const handleRemoveSavedImage = (idx) => {
    setSavedImages((prev) => {
      const target = prev[idx];
      if (target?.path) {
        setRemovedSavedPaths((paths) => [...paths, target.path]);
      }
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleRemovePendingFile = (itemId) => {
    setPendingFiles((prev) => {
      const target = prev.find((f) => f.id === itemId);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((f) => f.id !== itemId);
    });
  };

  const ownerDisplayName =
    profile?.fullName || user?.displayName || user?.email?.split('@')[0] || t('common.ownerFallback');

  const previewProperty = useMemo(() => {
    const allPreviewUrls = [
      ...savedImages.map((img) => img.url),
      ...pendingFiles.map((f) => f.previewUrl),
    ];
    return normalizeProperty({
      id: editId || 'preview-draft',
      schemaVersion: 2,
      ownerId: user?.uid || 'preview-owner',
      title: title.trim() || t('form.previewSampleTitle'),
      category,
      transactionType,
      price: Number(price) || 0,
      securityDeposit: securityDeposit ? Number(securityDeposit) : null,
      location: {
        city: city.trim() || t('form.previewDefaultCity'),
        locality: locality.trim() || t('form.previewDefaultLocality'),
        fullAddress: fullAddress.trim(),
        pincode: pincode.trim(),
      },
      sizeSqFt: sizeSqFt ? Number(sizeSqFt) : null,
      bedrooms: bedrooms ? Number(bedrooms) : null,
      bathrooms: bathrooms ? Number(bathrooms) : null,
      roomType,
      furnishing,
      floor,
      parking,
      suitableFor,
      availableFor,
      amenities: amenitiesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      description: description.trim() || t('form.previewDefaultDesc'),
      images: allPreviewUrls,
      availability,
      publicOwnerName: ownerDisplayName,
      showDirectPhone,
      publicOwnerPhone,
    });
  }, [
    editId,
    user?.uid,
    title,
    category,
    transactionType,
    price,
    securityDeposit,
    city,
    locality,
    fullAddress,
    pincode,
    sizeSqFt,
    bedrooms,
    bathrooms,
    roomType,
    furnishing,
    floor,
    parking,
    suitableFor,
    availableFor,
    amenitiesInput,
    description,
    savedImages,
    pendingFiles,
    availability,
    ownerDisplayName,
    showDirectPhone,
    publicOwnerPhone,
    t,
  ]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!user?.uid) {
      setError(t('form.errSignInRequired'));
      return;
    }

    if (title.trim().length < 5) {
      setError(t('form.errTitleMin'));
      return;
    }

    if (isSale && isPgCategory) {
      setError(t('form.errCategoryRestricted', { category: getCategoryLabel(category, t) }));
      return;
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError(isSale ? t('form.errValidSalePrice') : t('form.errValidRentPrice'));
      return;
    }

    if (city.trim().length < 2) {
      setError(t('form.errCityRequired'));
      return;
    }

    if (locality.trim().length < 2) {
      setError(t('form.errLocalityRequired'));
      return;
    }

    if (pincode.trim() && !/^\d{6}$/.test(pincode.trim())) {
      setError(t('form.errPincodeDigits'));
      return;
    }

    if (isCommercial && (!sizeSqFt || Number(sizeSqFt) <= 0)) {
      setError(t('form.errCommercialSize'));
      return;
    }

    if (
      (category === CATEGORIES.FLAT_APARTMENT || category === CATEGORIES.INDEPENDENT_HOUSE) &&
      (!bedrooms || Number(bedrooms) <= 0)
    ) {
      setError(t('form.errBedroomsRequired'));
      return;
    }

    if (description.trim().length < 20) {
      setError(t('form.errDescriptionMin'));
      return;
    }

    if (showDirectPhone && !isValidPhoneNumber(publicOwnerPhone)) {
      setError(t('form.errPublicPhoneInvalid'));
      return;
    }

    if (totalImagesCount > MAX_IMAGES_PER_PROPERTY) {
      setError(t('form.errMaxImagesAllowed', { max: MAX_IMAGES_PER_PROPERTY }));
      return;
    }

    setSubmitting(true);
    let newlyUploaded = [];

    try {
      if (pendingFiles.length > 0) {
        const propertyKey = editId || `draft-${Date.now()}`;
        newlyUploaded = await uploadImagesWithRollback({
          pendingItems: pendingFiles,
          uid: user.uid,
          propertyKey,
          onItemProgress: ({ current, total, percent }) => {
            setUploadProgress({ current, total, percent });
          },
        });
      }

      const combinedImages = [
        ...savedImages.map((img) => img.url),
        ...newlyUploaded.map((rec) => rec.url),
      ];
      const combinedPaths = [
        ...savedImages.map((img) => img.path),
        ...newlyUploaded.map((rec) => rec.path),
      ].filter(Boolean);

      const formPayload = {
        transactionType,
        category,
        availability,
        title: title.trim(),
        price: numericPrice,
        securityDeposit: !isSale && securityDeposit ? Number(securityDeposit) : null,
        city: city.trim(),
        locality: locality.trim(),
        pincode: pincode.trim(),
        fullAddress: fullAddress.trim(),
        sizeSqFt: sizeSqFt ? Number(sizeSqFt) : null,
        bedrooms: bedrooms ? Number(bedrooms) : null,
        bathrooms: bathrooms ? Number(bathrooms) : null,
        roomType: roomType.trim(),
        furnishing,
        floor: floor.trim(),
        parking: parking.trim(),
        suitableFor: suitableFor.trim(),
        availableFor: availableFor.trim(),
        amenities: amenitiesInput,
        description: description.trim(),
        images: combinedImages,
        imagePaths: combinedPaths,
        showDirectPhone,
        publicOwnerPhone: showDirectPhone ? publicOwnerPhone.trim() : '',
      };

      buildPropertyPayload(formPayload, user.uid, ownerDisplayName);

      if (isEditMode && editId) {
        await updateProperty(editId, formPayload, user.uid, ownerDisplayName);
        if (removedSavedPaths.length > 0) {
          await Promise.allSettled(
            removedSavedPaths.map((storagePath) => deletePropertyImageByPath(storagePath, user.uid))
          );
        }
        navigate(`/property/${editId}`);
      } else {
        const created = await createProperty(formPayload, user.uid, ownerDisplayName);
        navigate(`/property/${created.id}`);
      }
    } catch (err) {
      if (newlyUploaded.length > 0) {
        await Promise.allSettled(
          newlyUploaded.map((rec) => deletePropertyImageByPath(rec.path, user.uid))
        );
      }
      setError(
        err.code?.startsWith('storage/')
          ? localizeStorageError(err, t)
          : err.message || t('form.errSaveListing')
      );
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  if (loadingExisting) {
    return (
      <div className="property-form-page">
        <div className="ee-container">
          <div className="loading-state-panel">
            <div className="loading-spinner" />
            <p>{t('form.loadingListing')}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="property-form-page">
      <div className="ee-container">
        <div className="form-top-bar">
          <div>
            <Link to="/dashboard" className="back-link">
              <ArrowLeftIcon size={16} />
              <span>{t('form.backToDashboard')}</span>
            </Link>
            <h1 className="editorial-heading">
              {isEditMode ? t('form.editTitle') : t('form.addTitle')}
            </h1>
            <p className="form-owner-note">
              {t('form.ownerAutoNote')} <strong>{ownerDisplayName}</strong>
            </p>
          </div>

          <button
            type="button"
            className="ee-btn ee-btn-secondary mobile-preview-toggle"
            onClick={() => setShowMobilePreview((prev) => !prev)}
          >
            {showMobilePreview ? t('form.hidePreviewMobile') : t('form.showPreviewMobile')}
          </button>
        </div>

        {showMobilePreview && previewProperty && (
          <div className="mobile-preview-drawer">
            <PropertyCard property={previewProperty} />
          </div>
        )}

        {error && (
          <div className="form-error-banner" role="alert">
            <AlertIcon size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="form-workspace-grid">
          <form className="listing-editor-form" onSubmit={handleSubmit}>
            {/* Section 01: Core Classification */}
            <section className="form-section-card">
              <div className="form-section-header">
                <span className="section-num tabular-nums">01</span>
                <h2>{t('form.section1Title')}</h2>
              </div>

              <div className="form-field">
                <label>{t('form.transactionTypeLabel')}</label>
                <div className="tx-toggle-row">
                  <button
                    id="form-tx-rent"
                    type="button"
                    className={`tx-choice-btn${!isSale ? ' active' : ''}`}
                    onClick={() => handleTransactionToggle(TRANSACTION_TYPES.RENT)}
                  >
                    {t('form.forRentBtn')}
                  </button>
                  <button
                    id="form-tx-sale"
                    type="button"
                    className={`tx-choice-btn${isSale ? ' active' : ''}${
                      isPgCategory ? ' restricted' : ''
                    }`}
                    onClick={() => handleTransactionToggle(TRANSACTION_TYPES.SALE)}
                  >
                    {t('form.forSaleBtn')}
                  </button>
                </div>
                {isPgCategory && (
                  <span className="field-hint-text">{t('form.pgRentHint')}</span>
                )}
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label htmlFor="prop-category">{t('form.categoryLabel')}</label>
                  <select
                    id="prop-category"
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                  >
                    {ALL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {getCategoryLabel(cat, t)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="prop-availability">{t('form.availabilityLabel')}</label>
                  <select
                    id="prop-availability"
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                  >
                    <option value={AVAILABILITY_STATUS.AVAILABLE}>
                      {getAvailabilityLabel(AVAILABILITY_STATUS.AVAILABLE, t)}
                    </option>
                    <option value={AVAILABILITY_STATUS.UNAVAILABLE}>
                      {getAvailabilityLabel(AVAILABILITY_STATUS.UNAVAILABLE, t)}
                    </option>
                  </select>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="prop-title">{t('form.listingTitleLabel')}</label>
                <input
                  id="prop-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t('form.listingTitlePlaceholder')}
                  required
                />
              </div>
            </section>

            {/* Section 02: Pricing */}
            <section className="form-section-card">
              <div className="form-section-header">
                <span className="section-num tabular-nums">02</span>
                <h2>{t('form.section2Title')}</h2>
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label htmlFor="prop-price">
                    {isSale ? t('form.askingPriceLabel') : t('form.monthlyRentLabel')}
                  </label>
                  <input
                    id="prop-price"
                    type="number"
                    min="1"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder={
                      isSale ? t('form.askingPricePlaceholder') : t('form.monthlyRentPlaceholder')
                    }
                    required
                  />
                </div>

                {!isSale && (
                  <div className="form-field">
                    <label htmlFor="prop-deposit">{t('form.depositLabel')}</label>
                    <input
                      id="prop-deposit"
                      type="number"
                      min="0"
                      value={securityDeposit}
                      onChange={(e) => setSecurityDeposit(e.target.value)}
                      placeholder={t('form.depositPlaceholder')}
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Section 03: Location */}
            <section className="form-section-card">
              <div className="form-section-header">
                <span className="section-num tabular-nums">03</span>
                <h2>{t('form.section3Title')}</h2>
              </div>

              <div className="form-row-3">
                <div className="form-field">
                  <label htmlFor="prop-city">{t('form.cityLabel')}</label>
                  <input
                    id="prop-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={t('form.cityPlaceholder')}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="prop-locality">{t('form.localityLabel')}</label>
                  <input
                    id="prop-locality"
                    type="text"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder={t('form.localityPlaceholder')}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="prop-pincode">{t('form.pincodeLabel')}</label>
                  <input
                    id="prop-pincode"
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder={t('form.pincodePlaceholder')}
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="prop-address">{t('form.addressLabel')}</label>
                <input
                  id="prop-address"
                  type="text"
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder={t('form.addressPlaceholder')}
                />
              </div>
            </section>

            {/* Section 04: Specifications & Description */}
            <section className="form-section-card">
              <div className="form-section-header">
                <span className="section-num tabular-nums">04</span>
                <h2>{t('form.section4Title')}</h2>
              </div>

              <div className="form-row-3">
                <div className="form-field">
                  <label htmlFor="prop-size">{t('form.areaSizeLabel')}</label>
                  <input
                    id="prop-size"
                    type="number"
                    min="1"
                    value={sizeSqFt}
                    onChange={(e) => setSizeSqFt(e.target.value)}
                    placeholder={t('form.areaPlaceholder')}
                    required={isCommercial}
                  />
                </div>

                {!isCommercial && (
                  <div className="form-field">
                    <label htmlFor="prop-bedrooms">{t('form.bedroomsLabel')}</label>
                    <input
                      id="prop-bedrooms"
                      type="number"
                      min="1"
                      value={bedrooms}
                      onChange={(e) => setBedrooms(e.target.value)}
                      placeholder={t('form.bedroomsPlaceholder')}
                    />
                  </div>
                )}

                <div className="form-field">
                  <label htmlFor="prop-bathrooms">{t('form.bathroomsLabel')}</label>
                  <input
                    id="prop-bathrooms"
                    type="number"
                    min="0"
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    placeholder={t('form.bathroomsPlaceholder')}
                  />
                </div>
              </div>

              <div className="form-row-3">
                {!isCommercial && (
                  <div className="form-field">
                    <label htmlFor="prop-roomtype">{t('form.roomTypeLabel')}</label>
                    <input
                      id="prop-roomtype"
                      type="text"
                      value={roomType}
                      onChange={(e) => setRoomType(e.target.value)}
                      placeholder={t('form.roomTypePlaceholder')}
                    />
                  </div>
                )}

                <div className="form-field">
                  <label htmlFor="prop-furnishing">{t('form.furnishingLabel')}</label>
                  <select
                    id="prop-furnishing"
                    value={furnishing}
                    onChange={(e) => setFurnishing(e.target.value)}
                  >
                    {FURNISHING_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {getFurnishingLabel(opt, t)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="prop-floor">{t('form.floorLabel')}</label>
                  <input
                    id="prop-floor"
                    type="text"
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    placeholder={t('form.floorPlaceholder')}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label htmlFor="prop-parking">{t('form.parkingLabel')}</label>
                  <input
                    id="prop-parking"
                    type="text"
                    value={parking}
                    onChange={(e) => setParking(e.target.value)}
                    placeholder={t('form.parkingPlaceholder')}
                  />
                </div>

                {isCommercial ? (
                  <div className="form-field">
                    <label htmlFor="prop-suitable">{t('form.suitableBusinessesLabel')}</label>
                    <input
                      id="prop-suitable"
                      type="text"
                      value={suitableFor}
                      onChange={(e) => setSuitableFor(e.target.value)}
                      placeholder={t('form.suitablePlaceholder')}
                    />
                  </div>
                ) : (
                  <div className="form-field">
                    <label htmlFor="prop-available-for">{t('form.preferredOccupantsLabel')}</label>
                    <input
                      id="prop-available-for"
                      type="text"
                      value={availableFor}
                      onChange={(e) => setAvailableFor(e.target.value)}
                      placeholder={t('form.preferredOccupantsPlaceholder')}
                    />
                  </div>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="prop-amenities">{t('form.amenitiesLabel')}</label>
                <input
                  id="prop-amenities"
                  type="text"
                  value={amenitiesInput}
                  onChange={(e) => setAmenitiesInput(e.target.value)}
                  placeholder={t('form.amenitiesPlaceholder')}
                />
              </div>

              <div className="form-field">
                <label htmlFor="prop-description">{t('form.descriptionLabel')}</label>
                <textarea
                  id="prop-description"
                  rows="4"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('form.descriptionPlaceholder')}
                  required
                />
              </div>
            </section>

            {/* Section 05: Photos & Media */}
            <section className="form-section-card">
              <div className="form-section-header">
                <span className="section-num tabular-nums">05</span>
                <h2>{t('form.section5Title')}</h2>
              </div>

              <div className="upload-drop-panel">
                <p>{t('form.uploadPhotosHint')}</p>
                <input
                  id="property-photo-input"
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="sr-only-input"
                  onChange={handleFileSelection}
                />
                <button
                  type="button"
                  className="ee-btn ee-btn-secondary"
                  disabled={!storageStatus.isConfigured || totalImagesCount >= MAX_IMAGES_PER_PROPERTY}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <PlusIcon size={15} />
                  <span>{t('form.selectPhotosBtn')}</span>
                </button>
                {!storageStatus.isConfigured && (
                  <p className="field-hint-text">{t('form.storageNotConfiguredHint')}</p>
                )}
              </div>

              {uploadProgress && (
                <div className="upload-progress-note tabular-nums">
                  {t('form.uploadingProgress', uploadProgress)}
                </div>
              )}

              {(savedImages.length > 0 || pendingFiles.length > 0) && (
                <div className="media-preview-grid">
                  {savedImages.map((img, idx) => (
                    <div key={`${img.url}-${idx}`} className="media-thumb-card">
                      <img src={img.url} alt="" />
                      <span className="media-tag">{t('form.savedTag')}</span>
                      <button
                        type="button"
                        className="media-remove-btn"
                        aria-label={t('form.removeImageAria', { num: idx + 1 })}
                        onClick={() => handleRemoveSavedImage(idx)}
                      >
                        <CloseIcon size={13} />
                      </button>
                    </div>
                  ))}

                  {pendingFiles.map((item, idx) => (
                    <div key={item.id} className="media-thumb-card">
                      <img src={item.previewUrl} alt="" />
                      <span className="media-tag pending">{t('form.readyTag')}</span>
                      <button
                        type="button"
                        className="media-remove-btn"
                        aria-label={t('form.removePendingImageAria', { num: idx + 1 })}
                        onClick={() => handleRemovePendingFile(item.id)}
                      >
                        <CloseIcon size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="form-field manual-url-block">
                <label htmlFor="manual-image-url">{t('form.externalUrlLabel')}</label>
                <div className="manual-url-row">
                  <input
                    id="manual-image-url"
                    type="url"
                    value={manualImageUrl}
                    onChange={(e) => setManualImageUrl(e.target.value)}
                    placeholder={t('form.externalUrlPlaceholder')}
                  />
                  <button
                    type="button"
                    className="ee-btn ee-btn-secondary"
                    onClick={handleAddManualUrl}
                  >
                    {t('form.addUrlBtn')}
                  </button>
                </div>
              </div>
            </section>

            {/* Section 06: Contact Privacy */}
            <section className="form-section-card">
              <div className="form-section-header">
                <span className="section-num tabular-nums">06</span>
                <h2>{t('form.section6Title')}</h2>
              </div>

              <label className="privacy-checkbox-row" htmlFor="prop-show-phone">
                <input
                  id="prop-show-phone"
                  type="checkbox"
                  checked={showDirectPhone}
                  onChange={(e) => setShowDirectPhone(e.target.checked)}
                />
                <span>
                  <strong>{t('form.showPhoneHeading')}</strong>
                  <small>{t('form.showPhoneHint')}</small>
                </span>
              </label>

              {showDirectPhone ? (
                <div className="form-field">
                  <label htmlFor="prop-public-phone">{t('form.publicPhoneLabel')}</label>
                  <input
                    id="prop-public-phone"
                    type="tel"
                    value={publicOwnerPhone}
                    onChange={(e) => setPublicOwnerPhone(e.target.value)}
                    placeholder={t('form.publicPhonePlaceholder')}
                    required
                  />
                </div>
              ) : (
                <div className="form-privacy-note">
                  <LockIcon size={15} />
                  <span>{t('profile.privacyNoteBody')}</span>
                </div>
              )}
            </section>

            <div className="form-submit-footer">
              <Link to="/dashboard" className="ee-btn ee-btn-secondary">
                {t('common.cancel')}
              </Link>
              <button
                id="submit-property-btn"
                type="submit"
                className="ee-btn ee-btn-primary form-submit-btn"
                disabled={submitting}
              >
                {submitting
                  ? uploadProgress
                    ? t('form.uploadingPhotosBtn')
                    : t('form.savingListingBtn')
                  : isEditMode
                  ? t('form.saveChangesBtn')
                  : t('form.publishPropertyBtn')}
              </button>
            </div>
          </form>

          {/* Desktop Live Preview Rail */}
          <aside className="form-preview-rail">
            <div className="preview-sticky-box">
              <span className="eyebrow-label">{t('form.livePreviewHeading')}</span>
              <div className="preview-card-wrap">
                {previewProperty && <PropertyCard property={previewProperty} />}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default PropertyFormPage;
