import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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
          setOwnershipError('Property listing was not found.');
          return;
        }
        if (prop.isLegacy || !prop.ownerId || prop.ownerId !== user?.uid) {
          setOwnershipError(
            'Access denied: you can only edit property listings that you created.'
          );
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
        if (isMounted) setOwnershipError(err.message || 'Could not load listing.');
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
      setSubmitError(`${category} is strictly rental-only and cannot be listed for sale.`);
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
      setImageError(`You can attach up to ${MAX_IMAGES_PER_PROPERTY} images per property.`);
      return;
    }

    const validNext = [];
    for (const file of files) {
      const check = validateImageFile(file);
      if (!check.valid) {
        setImageError(check.error);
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
      setImageError('Please enter a valid https:// image URL.');
      return;
    }
    if (savedImages.length + pendingFiles.length >= MAX_IMAGES_PER_PROPERTY) {
      setImageError(`Maximum ${MAX_IMAGES_PER_PROPERTY} images allowed.`);
      return;
    }
    setSavedImages((prev) => [...prev, { url: trimmed, path: '' }]);
    setManualImageUrl('');
  };

  const validateForm = () => {
    const errs = {};
    if (!title.trim() || title.trim().length < 5) {
      errs.title = 'Property title must be at least 5 characters.';
    }
    if (!isCategoryAllowedForTransaction(category, transactionType)) {
      errs.transactionType = `${category} listings are restricted to For Rent only.`;
    }
    const numPrice = Number(price);
    if (!price || !Number.isFinite(numPrice) || numPrice <= 0) {
      errs.price =
        transactionType === TRANSACTION_TYPES.SALE
          ? 'Please enter a valid sale price in INR.'
          : 'Please enter a valid monthly rent in INR.';
    }
    if (!city.trim()) {
      errs.city = 'City is required.';
    }
    if (!locality.trim()) {
      errs.locality = 'Locality / area is required.';
    }
    if (pincode.trim() && !/^\d{6}$/.test(pincode.trim())) {
      errs.pincode = 'Pincode must be 6 digits.';
    }
    if (category === CATEGORIES.COMMERCIAL && (!sizeSqFt || Number(sizeSqFt) <= 0)) {
      errs.sizeSqFt = 'Commercial shops require size in sq.ft.';
    }
    if (
      (category === CATEGORIES.FLAT_APARTMENT || category === CATEGORIES.INDEPENDENT_HOUSE) &&
      (bedrooms === '' || Number(bedrooms) < 0)
    ) {
      errs.bedrooms = 'Please specify bedrooms (BHK) for flats and houses.';
    }
    if (!description.trim() || description.trim().length < 15) {
      errs.description = 'Description must be at least 15 characters.';
    }
    if (showDirectPhone) {
      const digits = publicOwnerPhone.replace(/[^0-9]/g, '');
      if (digits.length < 10) {
        errs.publicOwnerPhone = 'Enter a valid 10-digit phone number or disable direct phone display.';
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
      setSubmitError('You must be signed in to publish a property.');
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

      const ownerDisplayName = profile?.fullName || user.displayName || 'Property Owner';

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
      setSubmitError(err.message || 'Could not save property listing.');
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
      title: title || 'Sample Property Title',
      category,
      transactionType,
      price: Number(price) || 0,
      securityDeposit: securityDeposit ? Number(securityDeposit) : null,
      location: {
        city: city || 'Surat',
        locality: locality || 'Locality',
        fullAddress,
        pincode,
      },
      sizeSqFt: sizeSqFt ? Number(sizeSqFt) : null,
      bedrooms: bedrooms !== '' ? Number(bedrooms) : null,
      bathrooms: bathrooms !== '' ? Number(bathrooms) : null,
      furnishing,
      roomType,
      amenities: amenities.split(',').map((a) => a.trim()).filter(Boolean),
      description: description || 'Your property description preview will appear here.',
      availability,
      images: [
        ...savedImages.map((s) => s.url),
        ...pendingFiles.map((p) => p.previewUrl),
      ],
      publicOwnerName: profile?.fullName || user?.displayName || 'Property Owner',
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
          <p>Loading property details...</p>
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
            &larr; Back to Dashboard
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
            {isEditMode ? 'Edit Property Listing' : 'Add New Property Listing'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Owner ID is assigned automatically to your authenticated account.
          </p>
        </div>
        <Link to="/dashboard" className="btn-secondary-link">
          &larr; Back to Dashboard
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
            <h2 className="form-section-title">1. Listing Type & Category</h2>

            <div className="form-control-group">
              <label>Transaction Type</label>
              <div className="tx-toggle-group">
                <button
                  type="button"
                  id="form-tx-rent"
                  className={`tx-toggle-btn ${transactionType === TRANSACTION_TYPES.RENT ? 'active' : ''}`}
                  onClick={() => handleTransactionTypeChange(TRANSACTION_TYPES.RENT)}
                >
                  For Rent
                </button>
                <button
                  type="button"
                  id="form-tx-sale"
                  disabled={RENTAL_ONLY_CATEGORIES.includes(category)}
                  className={`tx-toggle-btn ${transactionType === TRANSACTION_TYPES.SALE ? 'active' : ''}`}
                  onClick={() => handleTransactionTypeChange(TRANSACTION_TYPES.SALE)}
                >
                  For Sale (Sell)
                </button>
              </div>
              {RENTAL_ONLY_CATEGORIES.includes(category) && (
                <span className="field-hint">
                  PG / Hostel listings are supported for rent only.
                </span>
              )}
              {fieldErrors.transactionType && (
                <span className="field-error-text">{fieldErrors.transactionType}</span>
              )}
            </div>

            <div className="form-row-2">
              <div className="form-control-group">
                <label htmlFor="prop-category">Property Category *</label>
                <select
                  id="prop-category"
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                >
                  {ALL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-control-group">
                <label htmlFor="prop-availability">Availability Status</label>
                <select
                  id="prop-availability"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                >
                  <option value={AVAILABILITY_STATUS.AVAILABLE}>Available</option>
                  <option value={AVAILABILITY_STATUS.UNAVAILABLE}>Unavailable</option>
                </select>
              </div>
            </div>

            <div className="form-control-group">
              <label htmlFor="prop-title">Listing Title *</label>
              <input
                id="prop-title"
                type="text"
                placeholder="e.g. Spacious 2 BHK Flat in Vesu or Corner Shop in Adajan"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              {fieldErrors.title && <span className="field-error-text">{fieldErrors.title}</span>}
            </div>
          </div>

          {/* Section 2: Pricing */}
          <div className="form-section-block">
            <h2 className="form-section-title">2. Pricing (INR)</h2>
            <div className="form-row-2">
              <div className="form-control-group">
                <label htmlFor="prop-price">
                  {transactionType === TRANSACTION_TYPES.SALE ? 'Asking Sale Price (₹) *' : 'Monthly Rent (₹) *'}
                </label>
                <input
                  id="prop-price"
                  type="number"
                  min="1"
                  placeholder={transactionType === TRANSACTION_TYPES.SALE ? 'e.g. 2500000' : 'e.g. 15000'}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
                {fieldErrors.price && <span className="field-error-text">{fieldErrors.price}</span>}
              </div>

              {transactionType === TRANSACTION_TYPES.RENT && (
                <div className="form-control-group">
                  <label htmlFor="prop-deposit">Security Deposit (₹) (Optional)</label>
                  <input
                    id="prop-deposit"
                    type="number"
                    min="0"
                    placeholder="e.g. 30000"
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Location */}
          <div className="form-section-block">
            <h2 className="form-section-title">3. Location Details</h2>
            <div className="form-row-3">
              <div className="form-control-group">
                <label htmlFor="prop-city">City *</label>
                <input
                  id="prop-city"
                  type="text"
                  placeholder="e.g. Surat"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
                {fieldErrors.city && <span className="field-error-text">{fieldErrors.city}</span>}
              </div>
              <div className="form-control-group">
                <label htmlFor="prop-locality">Locality / Area *</label>
                <input
                  id="prop-locality"
                  type="text"
                  placeholder="e.g. Vesu"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                />
                {fieldErrors.locality && <span className="field-error-text">{fieldErrors.locality}</span>}
              </div>
              <div className="form-control-group">
                <label htmlFor="prop-pincode">Pincode</label>
                <input
                  id="prop-pincode"
                  type="text"
                  maxLength={6}
                  placeholder="e.g. 395007"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                />
                {fieldErrors.pincode && <span className="field-error-text">{fieldErrors.pincode}</span>}
              </div>
            </div>

            <div className="form-control-group">
              <label htmlFor="prop-address">Full Street Address / Landmark</label>
              <input
                id="prop-address"
                type="text"
                placeholder="Building name, road, near landmark"
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
              />
            </div>
          </div>

          {/* Section 4: Category-Specific Specifications */}
          <div className="form-section-block">
            <h2 className="form-section-title">4. Property Specifications ({category})</h2>

            <div className="form-row-3">
              {(isCommercial || isHome) && (
                <div className="form-control-group">
                  <label htmlFor="prop-size">
                    Area Size (sq.ft) {isCommercial ? '*' : ''}
                  </label>
                  <input
                    id="prop-size"
                    type="number"
                    min="1"
                    placeholder="e.g. 850"
                    value={sizeSqFt}
                    onChange={(e) => setSizeSqFt(e.target.value)}
                  />
                  {fieldErrors.sizeSqFt && <span className="field-error-text">{fieldErrors.sizeSqFt}</span>}
                </div>
              )}

              {isHome && (
                <>
                  <div className="form-control-group">
                    <label htmlFor="prop-bedrooms">Bedrooms (BHK) *</label>
                    <input
                      id="prop-bedrooms"
                      type="number"
                      min="0"
                      placeholder="e.g. 2"
                      value={bedrooms}
                      onChange={(e) => setBedrooms(e.target.value)}
                    />
                    {fieldErrors.bedrooms && <span className="field-error-text">{fieldErrors.bedrooms}</span>}
                  </div>

                  <div className="form-control-group">
                    <label htmlFor="prop-bathrooms">Bathrooms</label>
                    <input
                      id="prop-bathrooms"
                      type="number"
                      min="0"
                      placeholder="e.g. 2"
                      value={bathrooms}
                      onChange={(e) => setBathrooms(e.target.value)}
                    />
                  </div>
                </>
              )}

              {isRoomOrPg && (
                <div className="form-control-group">
                  <label htmlFor="prop-roomtype">Room / Sharing Type</label>
                  <input
                    id="prop-roomtype"
                    type="text"
                    placeholder="e.g. Private Room, Twin Sharing PG"
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value)}
                  />
                </div>
              )}

              <div className="form-control-group">
                <label htmlFor="prop-furnishing">Furnishing</label>
                <select
                  id="prop-furnishing"
                  value={furnishing}
                  onChange={(e) => setFurnishing(e.target.value)}
                >
                  {FURNISHING_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              {(isCommercial || category === CATEGORIES.FLAT_APARTMENT) && (
                <div className="form-control-group">
                  <label htmlFor="prop-floor">Floor</label>
                  <input
                    id="prop-floor"
                    type="text"
                    placeholder="e.g. Ground Floor, 3rd Floor"
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                  />
                </div>
              )}

              {(isCommercial || isHome) && (
                <div className="form-control-group">
                  <label htmlFor="prop-parking">Parking</label>
                  <input
                    id="prop-parking"
                    type="text"
                    placeholder="e.g. Covered 2W & 4W"
                    value={parking}
                    onChange={(e) => setParking(e.target.value)}
                  />
                </div>
              )}
            </div>

            {isCommercial && (
              <div className="form-control-group">
                <label htmlFor="prop-suitable">Suitable Businesses</label>
                <input
                  id="prop-suitable"
                  type="text"
                  placeholder="e.g. Pharmacy, Office, Retail Boutique, Cafe"
                  value={suitableFor}
                  onChange={(e) => setSuitableFor(e.target.value)}
                />
              </div>
            )}

            {isRoomOrPg && (
              <div className="form-control-group">
                <label htmlFor="prop-available-for">Preferred Occupants</label>
                <input
                  id="prop-available-for"
                  type="text"
                  placeholder="e.g. Students & Working Professionals"
                  value={availableFor}
                  onChange={(e) => setAvailableFor(e.target.value)}
                />
              </div>
            )}

            <div className="form-control-group">
              <label htmlFor="prop-amenities">Amenities (comma-separated)</label>
              <input
                id="prop-amenities"
                type="text"
                placeholder="e.g. WiFi, Power Backup, Lift, CCTV, RO Water"
                value={amenities}
                onChange={(e) => setAmenities(e.target.value)}
              />
            </div>

            <div className="form-control-group">
              <label htmlFor="prop-description">Property Description *</label>
              <textarea
                id="prop-description"
                rows={4}
                placeholder="Describe highlights, nearby landmarks, rules, and condition..."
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
            <h2 className="form-section-title">5. Property Photos</h2>

            <div className="image-upload-box">
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Upload JPEG, PNG, or WebP photos (max 5 MB each, up to {MAX_IMAGES_PER_PROPERTY} images).
              </p>
              <label htmlFor="property-photo-input" className="upload-select-label">
                Select Photos to Upload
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
                  Storage bucket is not configured in .env.local.
                </span>
              )}
            </div>

            {uploadProgress && (
              <div>
                <p className="field-hint" style={{ marginBottom: '0.35rem' }}>
                  Uploading image {uploadProgress.current} of {uploadProgress.total} ({uploadProgress.percent}%)...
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
                    <img src={img.url} alt={`Saved ${idx + 1}`} />
                    <span className="img-tag-badge">Saved</span>
                    <button
                      type="button"
                      className="remove-img-btn"
                      onClick={() => handleRemoveSavedImage(idx)}
                      aria-label="Remove image"
                    >
                      &times;
                    </button>
                  </div>
                ))}
                {pendingFiles.map((pf) => (
                  <div className="image-preview-tile" key={pf.id}>
                    <img src={pf.previewUrl} alt={pf.file.name} />
                    <span className="img-tag-badge">Ready</span>
                    <button
                      type="button"
                      className="remove-img-btn"
                      onClick={() => handleRemovePendingFile(pf.id)}
                      aria-label="Remove pending image"
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Optional HTTPS URL input if Storage isn't provisioned yet */}
            <div className="form-control-group">
              <label htmlFor="manual-image-url">Or Attach External Image URL (Optional)</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="manual-image-url"
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={manualImageUrl}
                  onChange={(e) => setManualImageUrl(e.target.value)}
                />
                <button
                  type="button"
                  className="card-action-btn"
                  onClick={handleAddManualUrl}
                >
                  Add URL
                </button>
              </div>
            </div>
          </div>

          {/* Section 6: Owner Privacy Preference */}
          <div className="form-section-block">
            <h2 className="form-section-title">6. Contact Privacy</h2>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={showDirectPhone}
                onChange={(e) => setShowDirectPhone(e.target.checked)}
                id="prop-show-phone"
              />
              <span>
                <strong>Display my phone number publicly on this listing (Opt-in)</strong>
                <br />
                <span className="field-hint">
                  When unchecked, interested renters/buyers must submit an authenticated visit request instead of seeing your personal phone number.
                </span>
              </span>
            </label>

            {showDirectPhone && (
              <div className="form-control-group">
                <label htmlFor="prop-public-phone">Public Contact Number *</label>
                <input
                  id="prop-public-phone"
                  type="tel"
                  placeholder="+91 98765 43210"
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
                  ? 'Uploading Photos...'
                  : 'Saving Listing...'
                : isEditMode
                  ? 'Save Changes'
                  : 'Publish Property'}
            </button>
            <Link to="/dashboard" className="btn-secondary-link">
              Cancel
            </Link>
          </div>
        </form>

        {/* Live Card Preview */}
        <aside className="preview-sticky-column">
          <span className="preview-panel-heading">Live Marketplace Card Preview</span>
          {previewProperty && <PropertyCard property={previewProperty} />}
        </aside>
      </div>
    </div>
  );
}

export default PropertyFormPage;
