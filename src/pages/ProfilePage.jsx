import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { USER_ROLES } from '../constants/propertyConstants';
import {
  getStorageStatus,
  validateImageFile,
  uploadProfileImage,
  deletePropertyImageByPath,
  MAX_PROFILE_IMAGE_BYTES,
} from '../services/storageService';
import { isValidPhoneNumber } from '../services/visitService';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  getUserRoleLabel,
  getUserRoleDescription,
  localizeStorageError,
} from '../utils/languageUtils';
import { LockIcon, AlertIcon, CheckCircleIcon, LogOutIcon } from '../components/Icons';
import './ProfilePage.css';

function ProfilePage() {
  const { user, profile, updateProfile, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [fullName, setFullName] = useState(
    () => profile?.fullName || user?.displayName || ''
  );
  const [phoneNumber, setPhoneNumber] = useState(() => profile?.phoneNumber || '');
  const [role, setRole] = useState(() => profile?.role || 'renter');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const storageStatus = getStorageStatus();
  const currentPhoto = profile?.profileImage || user?.photoURL || '';

  const initials = (fullName || user?.email || 'RC')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!fullName.trim() || fullName.trim().length < 2) {
      setError(t('profile.errNameMin'));
      return;
    }

    if (phoneNumber.trim() && !isValidPhoneNumber(phoneNumber)) {
      setError(t('profile.errPhoneInvalid'));
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        role,
      });
      setSuccess(t('profile.saveSuccess'));
    } catch (err) {
      setError(err.message || t('profile.errSaveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setError('');
    setSuccess('');

    const check = validateImageFile(file, MAX_PROFILE_IMAGE_BYTES);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setUploadingPhoto(true);
    try {
      const uploaded = await uploadProfileImage({ file, uid: user.uid });
      await updateProfile({
        profileImage: uploaded.url,
        profileImagePath: uploaded.path,
      });
      if (profile?.profileImagePath && profile.profileImagePath !== uploaded.path) {
        await Promise.allSettled([deletePropertyImageByPath(profile.profileImagePath, user.uid)]);
      }
      setSuccess(t('profile.avatarUploaded'));
    } catch (err) {
      setError(localizeStorageError(err, t));
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleRemovePhoto = async () => {
    setError('');
    setSuccess('');
    setUploadingPhoto(true);
    try {
      const previousPath = profile?.profileImagePath;
      await updateProfile({
        profileImage: '',
        profileImagePath: '',
      });
      if (previousPath) {
        await Promise.allSettled([deletePropertyImageByPath(previousPath, user.uid)]);
      }
      setSuccess(t('profile.avatarRemoved'));
    } catch (err) {
      setError(err.message || t('profile.errRemoveFailed'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="profile-page">
      <div className="ee-container">
        <div className="profile-shell">
          <div className="profile-card">
            <div className="profile-top-bar">
              <div className="profile-identity">
                <div className="profile-avatar-box">
                  {currentPhoto ? (
                    <img src={currentPhoto} alt={fullName || t('profile.myAccountFallback')} />
                  ) : (
                    <span>{initials || 'RC'}</span>
                  )}
                </div>

                <div>
                  <span className="eyebrow-label">{t('profile.memberRoleBadge')}</span>
                  <h1 className="editorial-heading">
                    {fullName || t('profile.myAccountFallback')}
                  </h1>
                  {user?.email && <p className="profile-email ltr-isolate">{user.email}</p>}
                </div>
              </div>

              <button
                id="profile-logout-btn"
                type="button"
                className="ee-btn ee-btn-secondary profile-logout-btn"
                onClick={handleLogout}
              >
                <LogOutIcon size={15} />
                <span>{t('profile.logoutBtn')}</span>
              </button>
            </div>

            <div className="profile-photo-actions">
              <input
                id="profile-photo-input"
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only-input"
                onChange={handlePhotoChange}
              />
              <button
                type="button"
                className="ee-btn ee-btn-secondary"
                disabled={uploadingPhoto || !storageStatus.isConfigured}
                title={
                  storageStatus.isConfigured
                    ? t('profile.photoTooltipConfigured')
                    : t('profile.photoTooltipNotConfigured')
                }
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadingPhoto
                  ? t('profile.uploadingPhotoBtn')
                  : currentPhoto
                  ? t('profile.changePhotoBtn')
                  : t('profile.uploadPhotoBtn')}
              </button>

              {currentPhoto && (
                <button
                  type="button"
                  className="ee-btn ee-btn-ghost"
                  disabled={uploadingPhoto}
                  onClick={handleRemovePhoto}
                >
                  {t('profile.removePhotoBtn')}
                </button>
              )}
            </div>

            {error && (
              <div className="profile-alert profile-alert-error" role="alert">
                <AlertIcon size={16} />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="profile-alert profile-alert-success" role="status">
                <CheckCircleIcon size={16} />
                <span>{success}</span>
              </div>
            )}

            <form className="profile-form" onSubmit={handleSaveProfile}>
              <div className="profile-row-2">
                <div className="profile-field">
                  <label htmlFor="profile-name">{t('profile.fullNameLabel')}</label>
                  <input
                    id="profile-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="profile-field">
                  <label htmlFor="profile-phone">{t('profile.phoneLabel')}</label>
                  <input
                    id="profile-phone"
                    type="tel"
                    placeholder={t('profile.phonePlaceholder')}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                  />
                </div>
              </div>

              <div className="profile-field">
                <label>{t('profile.primaryRoleLabel')}</label>
                <div className="profile-role-grid">
                  {USER_ROLES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`profile-role-card${role === item.id ? ' active' : ''}`}
                      onClick={() => setRole(item.id)}
                    >
                      <strong>{getUserRoleLabel(item.id, t)}</strong>
                      <span>{getUserRoleDescription(item.id, t)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="profile-privacy-banner">
                <LockIcon size={15} className="privacy-lock-icon" />
                <p>
                  <strong>{t('profile.privacyNotePrefix')}</strong>{' '}
                  <strong>{t('profile.privacyNoteStrong')}</strong> {t('profile.privacyNoteBody')}
                </p>
              </div>

              <div className="profile-form-footer">
                <button
                  type="submit"
                  className="ee-btn ee-btn-primary"
                  disabled={saving}
                >
                  {saving ? t('profile.savingBtn') : t('profile.saveProfileBtn')}
                </button>
                <Link to="/dashboard" className="ee-btn ee-btn-ghost">
                  {t('profile.goToDashboardLink')}
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
