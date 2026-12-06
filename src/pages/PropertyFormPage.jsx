import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  getAvailabilityLabel,
  getCategoryLabel,
  getFurnishingLabel,
  localizeStorageError,
} from '../utils/languageUtils';
import {
  CATEGORIES,
  ALL_CATEGORIES,
  TRANSACTION_TYPES,
  AVAILABILITY_STATUS,
  RENTAL_ONLY_CATEGORIES,
  FURNISHING_OPTIONS,
  MAX_IMAGES_PER_PROPERTY,
  isCategoryAllowedForTransaction,
} from '../constants/propertyConstants';
import {
  createProperty,
  updateProperty,
  getPropertyById,
} from '../services/propertyService';
import {
  validateImageFile,
  uploadImagesWithRollback,
  deletePropertyImageByPath,
  getStorageStatus,
} from '../services/storageService';
import { normalizeProperty } from '../utils/propertyNormalizer';
import PropertyCard from '../components/PropertyCard';
import './PropertyFormPage.css';

function PropertyFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const { user, profile } = useAuth();
  const { t } = useLanguage();
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  const navigate = useNavigate();

  const [loadingInitial, setLoadingInitial] = useState(isEditMode);
  const [ownershipError, setOwnershipError] = useState('');

  // Form Fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES.COMMERCIAL);
  const [transactionType, setTransactionType] = useState(TRANSACTION_TYPES.RENT);
  const [price, setPrice] = useState('');
  const [securityDeposit, setSecurityDeposit] = useState('');
  const [city, setCity] = useState('Surat');
  const [locality, setLocality] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [sizeSqFt, setSizeSqFt] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [furnishing, setFurnishing] = useState('Semi-Furnished');
  const [floor, setFloor] = useState('');
  const [parking, setParking] = useState('');
  const [roomType, setRoomType] = useState('');
  const [suitableFor, setSuitableFor] = useState('');
  const [availableFor, setAvailableFor] = useState('');
  const [amenities, setAmenities] = useState('');
  const [description, setDescription] = useState('');
  const [availability, setAvailability] = useState(AVAILABILITY_STATUS.AVAILABLE);

  // Privacy opt-in for direct phone display
  const [showDirectPhone, setShowDirectPhone] = useState(false);
  const [publicOwnerPhoneInput, setPublicOwnerPhoneInput] = useState(null);
  const publicOwnerPhone =
    publicOwnerPhoneInput !== null
      ? publicOwnerPhoneInput
      : !isEditMode
        ? profile?.phoneNumber || ''
        : '';

  // Images State:
  // savedImages: { url, path? }
  // pendingFiles: { id, file, previewUrl }
  const [savedImages, setSavedImages] = useState([]);
  const [pendingFiles, setPendingFiles] = useState([]);
  const pendingFilesRef = useRef([]);
  const [removedStoragePaths, setRemovedStoragePaths] = useState([]);
  const [manualImageUrl, setManualImageUrl] = useState('');
  const [imageError, setImageError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const storageStatus = getStorageStatus();

  // Load existing listing in Edit Mode and verify ownership
  useEffect(() => {
    if (!isEditMode || !id) return;
    let isMounted = true;

    async function loadExisting() {
      setLoadingInitial(true);
      setOwnershipError('');
      try {
        const res = await getPropertyById(id);
        if (!isMounted) return;
        const prop = res.data;
        if (!prop) {
          setOwnershipError(tRef.current('form.errNotFound'));
          return;
        }
        if (prop.isLegacy || !prop.ownerId || prop.ownerId !== user?.uid) {
          setOwnershipError(tRef.current('form.errAccessDenied'));
          return;
        }

        setTitle(prop.title || '');
        setCategory(prop.category || CATEGORIES.COMMERCIAL);
        setTransactionType(prop.transactionType || TRANSACTION_TYPES.RENT);
        setPrice(prop.price != null ? String(prop.price) : '');
        setSecurityDeposit(prop.securityDeposit != null ? String(prop.securityDeposit) : '');
        setCity(prop.locationData?.city || '');
        setLocality(prop.locationData?.locality || '');
        setFullAddress(prop.locationData?.fullAddress || '');
        setPincode(prop.locationData?.pincode || '');
        setSizeSqFt(prop.sizeSqFt != null ? String(prop.sizeSqFt) : '');
        setBedrooms(prop.bedrooms != null ? String(prop.bedrooms) : '');
        setBathrooms(prop.bathrooms != null ? String(prop.bathrooms) : '');
        setFurnishing(prop.furnishing || 'Semi-Furnished');
        setFloor(prop.floor || '');
        setParking(prop.parking || '');
        setRoomType(prop.roomType || '');
        setSuitableFor(prop.suitableFor || '');
        setAvailableFor(prop.availableFor || '');
        setAmenities(Array.isArray(prop.amenities) ? prop.amenities.join(', ') : '');
        setDescription(prop.description || '');
        setAvailability(prop.availability || AVAILABILITY_STATUS.AVAILABLE);
        setShowDirectPhone(Boolean(prop.showDirectPhone));
        setPublicOwnerPhoneInput(prop.directPhone || profile?.phoneNumber || '');

        const imgs = (prop.images || []).map((url, idx) => ({
          url,
          path: prop.imagePaths?.[idx] || '',
        }));
        setSavedImages(imgs);
      } catch (err) {
        if (isMounted) setOwnershipError(err.message || tRef.current('form.errLoadListing'));
      } finally {
        if (isMounted) setLoadingInitial(false);
      }
    }

    loadExisting();
    return () => {
      isMounted = false;
    };
  }, [id, isEditMode, user?.uid, profile?.phoneNumber]);

  // Keep ref in sync and revoke blob preview URLs ONLY on component unmount
  useEffect(() => {
    pendingFilesRef.current = pendingFiles;
  }, [pendingFiles]);

  useEffect(() => {
    return () => {
      pendingFilesRef.current.forEach((pf) => {
        if (pf?.previewUrl) URL.revokeObjectURL(pf.previewUrl);
      });
    };
  }, []);

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    if (RENTAL_ONLY_CATEGORIES.includes(nextCategory)) {
      setTransactionType(TRANSACTION_TYPES.RENT);
    }
  };

  const handleTransactionTypeChange = (nextType) => {
    if (!isCategoryAllowedForTransaction(category, nextType)) {
      setSubmitError(t('form.errStrictRentOnly', { category: getCategoryLabel(category, t) }));
      return;
    }
    setSubmitError('');
    setTransactionType(nextType);
    if (nextType === TRANSACTION_TYPES.SALE) {
      setSecurityDeposit('');
    }
  };

  const handleFileSelection = (e) => {
    setImageError('');
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const currentTotal = savedImages.length + pendingFiles.length;
    if (currentTotal + files.length > MAX_IMAGES_PER_PROPERTY) {
      setImageError(t('form.errMaxImages', { max: MAX_IMAGES_PER_PROPERTY }));
      return;
    }

    const validNext = [];
    for (const file of files) {
      const check = validateImageFile(file);
      if (!check.valid) {
        setImageError(localizeStorageError(check.error, t));
        return;
      }
      validNext.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setPendingFiles((prev) => [...prev, ...validNext]);
  };

  const handleRemovePendingFile = (fileId) => {
    setPendingFiles((prev) => {
      const target = prev.find((item) => item.id === fileId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== fileId);
    });
  };

  const handleRemoveSavedImage = (index) => {
    const target = savedImages[index];
    if (target?.path) {
      setRemovedStoragePaths((prev) => [...prev, target.path]);
    }
    setSavedImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAddManualUrl = () => {
    setImageError('');
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    if (!/^https:\/\/.+/i.test(trimmed)) {
      setImageError(t('form.errHttpsUrl'));
      return;
    }
    if (savedImages.length + pendingFiles.length >= MAX_IMAGES_PER_PROPERTY) {
      setImageError(t('form.errMaxImagesAllowed', { max: MAX_IMAGES_PER_PROPERTY }));
      return;
    }
    setSavedImages((prev) => [...prev, { url: trimmed, path: '' }]);
    setManualImageUrl('');
  };

  const validateForm = () => {
    const errs = {};
    if (!title.trim() || title.trim().length < 5) {
      errs.title = t('form.errTitleMin');
    }
    if (!isCategoryAllowedForTransaction(category, transactionType)) {
      errs.transactionType = t('form.errCategoryRestricted', {
        category: getCategoryLabel(category, t),
      });
    }
    const numPrice = Number(price);
    if (!price || !Number.isFinite(numPrice) || numPrice <= 0) {
      errs.price =
        transactionType === TRANSACTION_TYPES.SALE
          ? t('form.errValidSalePrice')
          : t('form.errValidRentPrice');
    }
    if (!city.trim()) {
      errs.city = t('form.errCityRequired');
    }
    if (!locality.trim()) {
      errs.locality = t('form.errLocalityRequired');
    }
    if (pincode.trim() && !/^\d{6}$/.test(pincode.trim())) {
      errs.pincode = t('form.errPincodeDigits');
    }
    if (category === CATEGORIES.COMMERCIAL && (!sizeSqFt || Number(sizeSqFt) <= 0)) {
      errs.sizeSqFt = t('form.errCommercialSize');
    }
    if (
      (category === CATEGORIES.FLAT_APARTMENT || category === CATEGORIES.INDEPENDENT_HOUSE) &&
      (bedrooms === '' || Number(bedrooms) < 0)
    ) {
      errs.bedrooms = t('form.errBedroomsRequired');
    }
    if (!description.trim() || description.trim().length < 15) {
      errs.description = t('form.errDescriptionMin');
    }
    if (showDirectPhone) {
      const digits = publicOwnerPhone.replace(/[^0-9]/g, '');
      if (digits.length < 10) {
        errs.publicOwnerPhone = t('form.errPublicPhoneInvalid');
      }
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setImageError('');

    if (!validateForm()) return;
    if (!user?.uid) {
      setSubmitError(t('form.errSignInRequired'));
      return;
    }

    setSubmitting(true);
    let newlyUploadedRecords = [];
    try {
      const propertyKey = id || `prop_${Date.now()}`;

      if (pendingFiles.length > 0) {
        newlyUploadedRecords = await uploadImagesWithRollback({
          pendingItems: pendingFiles,
          uid: user.uid,
          propertyKey,
          onItemProgress: (progress) => setUploadProgress(progress),
        });
      }

      const combinedImages = [...savedImages, ...newlyUploadedRecords];
      const imageUrls = combinedImages.map((img) => img.url);
      const imagePaths = combinedImages.map((img) => img.path || '');

      const formPayload = {
        title,
        category,
        transactionType,
        price,
        securityDeposit: transactionType === TRANSACTION_TYPES.RENT ? securityDeposit : '',
        city,
        locality,
        fullAddress,
        pincode,
        sizeSqFt,
        bedrooms,
        bathrooms,
        furnishing,
        floor,
        parking,
        roomType,
        suitableFor,
        availableFor,
        amenities,
        description,
        availability,
        showDirectPhone,
        publicOwnerPhone,
        images: imageUrls,
        imagePaths,
      };

      const ownerDisplayName = profile?.fullName || user.displayName || t('common.ownerFallback');

      if (isEditMode) {
        await updateProperty(id, formPayload, user.uid, ownerDisplayName);
        if (removedStoragePaths.length > 0) {
          await Promise.allSettled(
            removedStoragePaths.map((p) => deletePropertyImageByPath(p, user.uid))
          );
        }
      } else {
        await createProperty(formPayload, user.uid, ownerDisplayName);
      }

      // Revoke pending preview URLs cleanly after successful persistence
      pendingFiles.forEach((pf) => {
        if (pf?.previewUrl) URL.revokeObjectURL(pf.previewUrl);
      });
      setPendingFiles([]);
      navigate('/dashboard');
    } catch (err) {
      // If images uploaded but Firestore write failed, roll back ONLY newly uploaded orphan files;
      // previously savedImages are never deleted during rollback.
      if (newlyUploadedRecords.length > 0 && user?.uid) {
        await Promise.allSettled(
          newlyUploadedRecords.map((rec) => deletePropertyImageByPath(rec.path, user.uid))
        );
      }
      setSubmitError(localizeStorageError(err, t) || t('form.errSaveListing'));
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  // Build live preview card model
  const previewProperty = normalizeProperty(
    {
      id: id || 'preview',
      schemaVersion: 2,
      ownerId: user?.uid || 'preview-owner',
      title: title || t('form.previewSampleTitle'),
      category,
      transactionType,
      price: Number(price) || 0,
      securityDeposit: securityDeposit ? Number(securityDeposit) : null,
      location: {
        city: city || t('form.previewDefaultCity'),
        locality: locality || t('form.previewDefaultLocality'),
        fullAddress,
        pincode,
      },
      sizeSqFt: sizeSqFt ? Number(sizeSqFt) : null,
      bedrooms: bedrooms !== '' ? Number(bedrooms) : null,
      bathrooms: bathrooms !== '' ? Number(bathrooms) : null,
      furnishing,
      roomType,
      amenities: amenities.split(',').map((a) => a.trim()).filter(Boolean),
      description: description || t('form.previewDefaultDesc'),
      availability,
      images: [
        ...savedImages.map((s) => s.url),
        ...pendingFiles.map((p) => p.previewUrl),
      ],
      publicOwnerName: profile?.fullName || user?.displayName || t('common.ownerFallback'),
      showDirectPhone,
      publicOwnerPhone,
    },
    'preview'
  );

  if (loadingInitial) {
    return (
      <div className="container property-form-page">
        <div className="properties-loading-state">
          <div className="spinner"></div>
          <p>{t('form.loadingListing')}</p>
        </div>
      </div>
    );
  }

  if (ownershipError) {
    return (
      <div className="container property-form-page">
        <div className="validation-error-box" role="alert">
          <span>⚠️</span>
          <span>{ownershipError}</span>
        </div>
        <div style={{ marginTop: '1rem' }}>
          <Link to="/dashboard" className="btn-secondary-link">
            <span aria-hidden="true">←</span> {t('form.backToDashboard')}
          </Link>
        </div>
      </div>
    );
  }

  const isCommercial = category === CATEGORIES.COMMERCIAL;
  const isRoomOrPg = category === CATEGORIES.ROOM || category === CATEGORIES.PG_HOSTEL;
  const isHome = category === CATEGORIES.FLAT_APARTMENT || category === CATEGORIES.INDEPENDENT_HOUSE;

  return (
    <div className="container property-form-page">
      <div className="form-page-header">
        <div>
          <h1 className="form-page-title">
            {isEditMode ? t('form.editTitle') : t('form.addTitle')}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            {t('form.ownerAutoNote')}
          </p>
        </div>
        <Link to="/dashboard" className="btn-secondary-link">
          <span aria-hidden="true">←</span> {t('form.backToDashboard')}
        </Link>
      </div>

      {submitError && (
        <div className="validation-error-box" style={{ marginBottom: '1.25rem' }} role="alert">
          <span>⚠️</span>
          <span>{submitError}</span>
        </div>
      )}

      <div className="form-layout-grid">
        <form className="property-form-card" onSubmit={handleSubmit} noValidate>
          {/* Section 1: Transaction & Category */}
          <div className="form-section-block">
            <h2 className="form-section-title">{t('form.section1Title')}</h2>

            <div className="form-control-group">
              <label>{t('form.transactionTypeLabel')}</label>
              <div className="tx-toggle-group">
                <button
                  type="button"
                  id="form-tx-rent"
                  className={`tx-toggle-btn ${transactionType === TRANSACTION_TYPES.RENT ? 'active' : ''}`}
                  onClick={() => handleTransactionTypeChange(TRANSACTION_TYPES.RENT)}
                >
                  {t('form.forRentBtn')}
                </button>
                <button
                  type="button"
                  id="form-tx-sale"
                  disabled={RENTAL_ONLY_CATEGORIES.includes(category)}
                  className={`tx-toggle-btn ${transactionType === TRANSACTION_TYPES.SALE ? 'active' : ''}`}
                  onClick={() => handleTransactionTypeChange(TRANSACTION_TYPES.SALE)}
                >
                  {t('form.forSaleBtn')}
                </button>
              </div>
              {RENTAL_ONLY_CATEGORIES.includes(category) && (
                <span className="field-hint">
                  {t('form.pgRentHint')}
                </span>
              )}
              {fieldErrors.transactionType && (
                <span className="field-error-text">{fieldErrors.transactionType}</span>
              )}
            </div>

            <div className="form-row-2">
              <div className="form-control-group">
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

              <div className="form-control-group">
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

            <div className="form-control-group">
              <label htmlFor="prop-title">{t('form.listingTitleLabel')}</label>
              <input
                id="prop-title"
                type="text"
                placeholder={t('form.listingTitlePlaceholder')}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              {fieldErrors.title && <span className="field-error-text">{fieldErrors.title}</span>}
            </div>
          </div>

          {/* Section 2: Pricing */}
          <div className="form-section-block">
            <h2 className="form-section-title">{t('form.section2Title')}</h2>
            <div className="form-row-2">
              <div className="form-control-group">
                <label htmlFor="prop-price">
                  {transactionType === TRANSACTION_TYPES.SALE
                    ? t('form.askingPriceLabel')
                    : t('form.monthlyRentLabel')}
                </label>
                <input
                  id="prop-price"
                  type="number"
                  min="1"
                  placeholder={
                    transactionType === TRANSACTION_TYPES.SALE
                      ? t('form.askingPricePlaceholder')
                      : t('form.monthlyRentPlaceholder')
                  }
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
                {fieldErrors.price && <span className="field-error-text">{fieldErrors.price}</span>}
              </div>

              {transactionType === TRANSACTION_TYPES.RENT && (
                <div className="form-control-group">
                  <label htmlFor="prop-deposit">{t('form.depositLabel')}</label>
                  <input
                    id="prop-deposit"
                    type="number"
                    min="0"
                    placeholder={t('form.depositPlaceholder')}
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Location */}
          <div className="form-section-block">
            <h2 className="form-section-title">{t('form.section3Title')}</h2>
            <div className="form-row-3">
              <div className="form-control-group">
                <label htmlFor="prop-city">{t('form.cityLabel')}</label>
                <input
                  id="prop-city"
                  type="text"
                  placeholder={t('form.cityPlaceholder')}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
                {fieldErrors.city && <span className="field-error-text">{fieldErrors.city}</span>}
              </div>
              <div className="form-control-group">
                <label htmlFor="prop-locality">{t('form.localityLabel')}</label>
                <input
                  id="prop-locality"
                  type="text"
                  placeholder={t('form.localityPlaceholder')}
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                />
                {fieldErrors.locality && <span className="field-error-text">{fieldErrors.locality}</span>}
              </div>
              <div className="form-control-group">
                <label htmlFor="prop-pincode">{t('form.pincodeLabel')}</label>
                <input
                  id="prop-pincode"
                  type="text"
                  maxLength={6}
                  placeholder={t('form.pincodePlaceholder')}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                />
                {fieldErrors.pincode && <span className="field-error-text">{fieldErrors.pincode}</span>}
              </div>
            </div>

            <div className="form-control-group">
              <label htmlFor="prop-address">{t('form.addressLabel')}</label>
              <input
                id="prop-address"
                type="text"
                placeholder={t('form.addressPlaceholder')}
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
              />
            </div>
          </div>

          {/* Section 4: Category-Specific Specifications */}
          <div className="form-section-block">
            <h2 className="form-section-title">
              {t('form.section4Title', { category: getCategoryLabel(category, t) })}
            </h2>

            <div className="form-row-3">
              {(isCommercial || isHome) && (
                <div className="form-control-group">
                  <label htmlFor="prop-size">
                    {t('form.areaSizeLabel')} {isCommercial ? '*' : ''}
                  </label>
                  <input
                    id="prop-size"
                    type="number"
                    min="1"
                    placeholder={t('form.areaPlaceholder')}
                    value={sizeSqFt}
                    onChange={(e) => setSizeSqFt(e.target.value)}
                  />
                  {fieldErrors.sizeSqFt && <span className="field-error-text">{fieldErrors.sizeSqFt}</span>}
                </div>
              )}

              {isHome && (
                <>
                  <div className="form-control-group">
                    <label htmlFor="prop-bedrooms">{t('form.bedroomsLabel')}</label>
                    <input
                      id="prop-bedrooms"
                      type="number"
                      min="0"
                      placeholder={t('form.bedroomsPlaceholder')}
                      value={bedrooms}
                      onChange={(e) => setBedrooms(e.target.value)}
                    />
                    {fieldErrors.bedrooms && <span className="field-error-text">{fieldErrors.bedrooms}</span>}
                  </div>

                  <div className="form-control-group">
                    <label htmlFor="prop-bathrooms">{t('form.bathroomsLabel')}</label>
                    <input
                      id="prop-bathrooms"
                      type="number"
                      min="0"
                      placeholder={t('form.bathroomsPlaceholder')}
                      value={bathrooms}
                      onChange={(e) => setBathrooms(e.target.value)}
                    />
                  </div>
                </>
              )}

              {isRoomOrPg && (
                <div className="form-control-group">
                  <label htmlFor="prop-roomtype">{t('form.roomTypeLabel')}</label>
                  <input
                    id="prop-roomtype"
                    type="text"
                    placeholder={t('form.roomTypePlaceholder')}
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value)}
                  />
                </div>
              )}

              <div className="form-control-group">
                <label htmlFor="prop-furnishing">{t('form.furnishingLabel')}</label>
                <select
                  id="prop-furnishing"
                  value={furnishing}
                  onChange={(e) => setFurnishing(e.target.value)}
                >
                  {FURNISHING_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{getFurnishingLabel(opt, t)}</option>
                  ))}
                </select>
              </div>

              {(isCommercial || category === CATEGORIES.FLAT_APARTMENT) && (
                <div className="form-control-group">
                  <label htmlFor="prop-floor">{t('form.floorLabel')}</label>
                  <input
                    id="prop-floor"
                    type="text"
                    placeholder={t('form.floorPlaceholder')}
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                  />
                </div>
              )}

              {(isCommercial || isHome) && (
                <div className="form-control-group">
                  <label htmlFor="prop-parking">{t('form.parkingLabel')}</label>
                  <input
                    id="prop-parking"
                    type="text"
                    placeholder={t('form.parkingPlaceholder')}
                    value={parking}
                    onChange={(e) => setParking(e.target.value)}
                  />
                </div>
              )}
            </div>

            {isCommercial && (
              <div className="form-control-group">
                <label htmlFor="prop-suitable">{t('form.suitableBusinessesLabel')}</label>
                <input
                  id="prop-suitable"
                  type="text"
                  placeholder={t('form.suitablePlaceholder')}
                  value={suitableFor}
                  onChange={(e) => setSuitableFor(e.target.value)}
                />
              </div>
            )}

            {isRoomOrPg && (
              <div className="form-control-group">
                <label htmlFor="prop-available-for">{t('form.preferredOccupantsLabel')}</label>
                <input
                  id="prop-available-for"
                  type="text"
                  placeholder={t('form.preferredOccupantsPlaceholder')}
                  value={availableFor}
                  onChange={(e) => setAvailableFor(e.target.value)}
                />
              </div>
            )}

            <div className="form-control-group">
              <label htmlFor="prop-amenities">{t('form.amenitiesLabel')}</label>
              <input
                id="prop-amenities"
                type="text"
                placeholder={t('form.amenitiesPlaceholder')}
                value={amenities}
                onChange={(e) => setAmenities(e.target.value)}
              />
            </div>

            <div className="form-control-group">
              <label htmlFor="prop-description">{t('form.descriptionLabel')}</label>
              <textarea
                id="prop-description"
                rows={4}
                placeholder={t('form.descriptionPlaceholder')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              {fieldErrors.description && (
                <span className="field-error-text">{fieldErrors.description}</span>
              )}
            </div>
          </div>

          {/* Section 5: Firebase Storage Photos */}
          <div className="form-section-block">
            <h2 className="form-section-title">{t('form.section5Title')}</h2>

            <div className="image-upload-box">
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {t('form.uploadPhotosHint', { max: MAX_IMAGES_PER_PROPERTY })}
              </p>
              <label htmlFor="property-photo-input" className="upload-select-label">
                {t('form.selectPhotosBtn')}
              </label>
              <input
                id="property-photo-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileSelection}
                style={{ display: 'none' }}
              />
              {!storageStatus.isConfigured && (
                <span className="field-hint">
                  {t('form.storageNotConfiguredHint')}
                </span>
              )}
            </div>

            {uploadProgress && (
              <div>
                <p className="field-hint" style={{ marginBottom: '0.35rem' }}>
                  {t('form.uploadingProgress', {
                    current: uploadProgress.current,
                    total: uploadProgress.total,
                    percent: uploadProgress.percent,
                  })}
                </p>
                <div className="upload-progress-bar">
                  <div
                    className="upload-progress-fill"
                    style={{ width: `${uploadProgress.percent}%` }}
                  />
                </div>
              </div>
            )}

            {imageError && <span className="field-error-text">{imageError}</span>}

            {(savedImages.length > 0 || pendingFiles.length > 0) && (
              <div className="image-preview-grid">
                {savedImages.map((img, idx) => (
                  <div className="image-preview-tile" key={`saved-${idx}`}>
                    <img src={img.url} alt={`${t('form.savedTag')} ${idx + 1}`} />
                    <span className="img-tag-badge">{t('form.savedTag')}</span>
                    <button
                      type="button"
                      className="remove-img-btn"
                      onClick={() => handleRemoveSavedImage(idx)}
                      aria-label={t('form.removeImageAria')}
                    >
                      &times;
                    </button>
                  </div>
                ))}
                {pendingFiles.map((pf) => (
                  <div className="image-preview-tile" key={pf.id}>
                    <img src={pf.previewUrl} alt={pf.file.name} />
                    <span className="img-tag-badge">{t('form.readyTag')}</span>
                    <button
                      type="button"
                      className="remove-img-btn"
                      onClick={() => handleRemovePendingFile(pf.id)}
                      aria-label={t('form.removePendingImageAria')}
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Optional HTTPS URL input if Storage isn't provisioned yet */}
            <div className="form-control-group">
              <label htmlFor="manual-image-url">{t('form.externalUrlLabel')}</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="manual-image-url"
                  type="url"
                  dir="ltr"
                  placeholder={t('form.externalUrlPlaceholder')}
                  value={manualImageUrl}
                  onChange={(e) => setManualImageUrl(e.target.value)}
                />
                <button
                  type="button"
                  className="card-action-btn"
                  onClick={handleAddManualUrl}
                >
                  {t('form.addUrlBtn')}
                </button>
              </div>
            </div>
          </div>

          {/* Section 6: Owner Privacy Preference */}
          <div className="form-section-block">
            <h2 className="form-section-title">{t('form.section6Title')}</h2>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={showDirectPhone}
                onChange={(e) => setShowDirectPhone(e.target.checked)}
                id="prop-show-phone"
              />
              <span>
                <strong>{t('form.showPhoneHeading')}</strong>
                <br />
                <span className="field-hint">
                  {t('form.showPhoneHint')}
                </span>
              </span>
            </label>

            {showDirectPhone && (
              <div className="form-control-group">
                <label htmlFor="prop-public-phone">{t('form.publicPhoneLabel')}</label>
                <input
                  id="prop-public-phone"
                  type="tel"
                  dir="ltr"
                  placeholder={t('form.publicPhonePlaceholder')}
                  value={publicOwnerPhone}
                  onChange={(e) => setPublicOwnerPhoneInput(e.target.value)}
                />
                {fieldErrors.publicOwnerPhone && (
                  <span className="field-error-text">{fieldErrors.publicOwnerPhone}</span>
                )}
              </div>
            )}
          </div>

          <div className="form-submit-row">
            <button
              type="submit"
              className="submit-property-btn"
              id="submit-property-btn"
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
            <Link to="/dashboard" className="btn-secondary-link">
              {t('common.cancel')}
            </Link>
          </div>
        </form>

        {/* Live Card Preview */}
        <aside className="preview-sticky-column">
          <span className="preview-panel-heading">{t('form.livePreviewHeading')}</span>
          {previewProperty && <PropertyCard property={previewProperty} />}
        </aside>
      </div>
    </div>
  );
}

export default PropertyFormPage;
