import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getUserRoleLabel, localizeStorageError } from '../utils/languageUtils';
import { USER_ROLES } from '../constants/propertyConstants';
import {
  uploadProfileImage,
  deletePropertyImageByPath,
  validateImageFile,
  MAX_PROFILE_IMAGE_BYTES,
  getStorageStatus,
} from '../services/storageService';
import './AuthPages.css';
import './ProfilePage.css';

function ProfileFormContent({ user, profile, updateProfile, logout }) {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [fullName, setFullName] = useState(
    () => profile?.fullName || user?.displayName || ''
  );
  const [phoneNumber, setPhoneNumber] = useState(() => profile?.phoneNumber || '');
  const [role, setRole] = useState(() => profile?.role || 'renter');
  const [profileImage, setProfileImage] = useState(() => profile?.profileImage || '');
  const [profileImagePath, setProfileImagePath] = useState(() => profile?.profileImagePath || '');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const storageStatus = getStorageStatus();

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user?.uid) return;

    setStatusMsg({ type: '', text: '' });
    const validation = validateImageFile(file, MAX_PROFILE_IMAGE_BYTES);
    if (!validation.valid) {
      setStatusMsg({ type: 'error', text: validation.error });
      return;
    }

    setPhotoBusy(true);
    try {
      const uploaded = await uploadProfileImage({ file, uid: user.uid });
      const oldPath = profileImagePath;

      await updateProfile({
        profileImage: uploaded.url,
        profileImagePath: uploaded.path,
      });

      if (oldPath && oldPath !== uploaded.path) {
        await deletePropertyImageByPath(oldPath, user.uid).catch(() => {});
      }

      setProfileImage(uploaded.url);
      setProfileImagePath(uploaded.path);
      setStatusMsg({ type: 'success', text: t('profile.avatarUploaded') });
    } catch (err) {
      setStatusMsg({ type: 'error', text: localizeStorageError(err, t) || t('profile.errUploadFailed') });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!user?.uid) return;
    setPhotoBusy(true);
    setStatusMsg({ type: '', text: '' });
    const oldPath = profileImagePath;

    try {
      await updateProfile({ profileImage: '', profileImagePath: '' });
      if (oldPath) {
        await deletePropertyImageByPath(oldPath, user.uid).catch(() => {});
      }
      setProfileImage('');
      setProfileImagePath('');
      setStatusMsg({ type: 'success', text: t('profile.avatarRemoved') });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || t('profile.errRemoveFailed') });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });

    if (!fullName.trim() || fullName.trim().length < 2) {
      setStatusMsg({ type: 'error', text: t('profile.errNameMin') });
      return;
    }

    const digits = phoneNumber.replace(/[^0-9]/g, '');
    if (phoneNumber.trim() && digits.length < 10) {
      setStatusMsg({ type: 'error', text: t('profile.errPhoneInvalid') });
      return;
    }

    setSaving(true);
    try {
      await updateProfile({ fullName, phoneNumber, role });
      setStatusMsg({ type: 'success', text: t('profile.saveSuccess') });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || t('profile.errSaveFailed') });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const displayInitial = (fullName || user?.email || 'U').charAt(0).toUpperCase();

  return (
    <div className="container profile-page">
      <div className="profile-card">
        <div className="profile-header">
          <div className="profile-identity">
            <div className="profile-avatar" aria-hidden="true">
              {profileImage ? (
                <img src={profileImage} alt={fullName || 'Profile'} />
              ) : (
                displayInitial
              )}
            </div>
            <div>
              <h1 className="profile-title">{fullName || t('profile.myAccountFallback')}</h1>
              <p className="profile-email" dir="ltr">{user?.email}</p>
              <div className="profile-photo-controls">
                <label
                  htmlFor="profile-photo-input"
                  className="profile-photo-btn"
                  title={
                    storageStatus.isConfigured
                      ? t('profile.photoTooltipConfigured')
                      : t('profile.photoTooltipNotConfigured')
                  }
                >
                  {photoBusy
                    ? t('profile.uploadingPhotoBtn')
                    : profileImage
                      ? t('profile.changePhotoBtn')
                      : t('profile.uploadPhotoBtn')}
                </label>
                <input
                  id="profile-photo-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  disabled={photoBusy}
                  style={{ display: 'none' }}
                />
                {profileImage && (
                  <button
                    type="button"
                    className="profile-photo-remove"
                    onClick={handleRemovePhoto}
                    disabled={photoBusy}
                  >
                    {t('profile.removePhotoBtn')}
                  </button>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="profile-logout-btn"
            id="profile-logout-btn"
            onClick={handleLogout}
          >
            {t('profile.logoutBtn')}
          </button>
        </div>

        {statusMsg.text && (
          <div
            className={`auth-alert ${statusMsg.type === 'error' ? 'auth-alert-error' : 'auth-alert-success'}`}
            role="status"
          >
            <span>{statusMsg.type === 'error' ? '⚠️' : '✅'}</span>
            <span>{statusMsg.text}</span>
          </div>
        )}

        <form className="profile-form" onSubmit={handleSave}>
          <div className="auth-field">
            <label htmlFor="profile-name">{t('profile.fullNameLabel')}</label>
            <input
              id="profile-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="profile-phone">{t('profile.phoneLabel')}</label>
            <input
              id="profile-phone"
              type="tel"
              dir="ltr"
              placeholder={t('profile.phonePlaceholder')}
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
          </div>

          <div className="auth-field">
            <label>{t('profile.primaryRoleLabel')}</label>
            <div className="role-selector-grid">
              {USER_ROLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`role-option-btn ${role === item.id ? 'selected' : ''}`}
                  onClick={() => setRole(item.id)}
                >
                  {getUserRoleLabel(item.id, t)}
                </button>
              ))}
            </div>
          </div>

          <p className="profile-note">
            {t('profile.privacyNotePrefix')} <strong>{t('profile.privacyNoteStrong')}</strong>{' '}
            {t('profile.privacyNoteBody')}
          </p>

          <div className="profile-actions">
            <button type="submit" className="profile-save-btn" disabled={saving}>
              {saving ? t('profile.savingBtn') : t('profile.saveProfileBtn')}
            </button>
            <Link to="/dashboard" className="profile-back-link">
              {t('profile.goToDashboardLink')} <span className="rtl-flip-icon" aria-hidden="true">→</span>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

function ProfilePage() {
  const { user, profile, updateProfile, logout } = useAuth();
  return (
    <ProfileFormContent
      key={`${user?.uid || 'guest'}-${Boolean(profile)}`}
      user={user}
      profile={profile}
      updateProfile={updateProfile}
      logout={logout}
    />
  );
}

export default ProfilePage;
