import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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
      setStatusMsg({ type: 'success', text: 'Profile photo updated securely.' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Unable to upload profile photo.' });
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
      setStatusMsg({ type: 'success', text: 'Profile photo removed.' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Unable to remove profile photo.' });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });

    if (!fullName.trim() || fullName.trim().length < 2) {
      setStatusMsg({ type: 'error', text: 'Full Name must be at least 2 characters.' });
      return;
    }

    const digits = phoneNumber.replace(/[^0-9]/g, '');
    if (phoneNumber.trim() && digits.length < 10) {
      setStatusMsg({ type: 'error', text: 'Please enter a valid 10-digit phone number.' });
      return;
    }

    setSaving(true);
    try {
      await updateProfile({ fullName, phoneNumber, role });
      setStatusMsg({ type: 'success', text: 'Your profile has been updated securely.' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Could not update profile.' });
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
              <h1 className="profile-title">{fullName || 'My Account'}</h1>
              <p className="profile-email">{user?.email}</p>
              <div className="profile-photo-controls">
                <label
                  htmlFor="profile-photo-input"
                  className="profile-photo-btn"
                  title={
                    storageStatus.isConfigured
                      ? 'Upload JPEG, PNG, or WebP (max 2 MB)'
                      : 'Storage bucket not configured'
                  }
                >
                  {photoBusy ? 'Uploading...' : profileImage ? 'Change Photo' : 'Upload Photo'}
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
                    Remove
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
            Log Out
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
            <label htmlFor="profile-name">Full Name</label>
            <input
              id="profile-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="profile-phone">Private Phone Number</label>
            <input
              id="profile-phone"
              type="tel"
              placeholder="+91 98765 43210"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
          </div>

          <div className="auth-field">
            <label>Primary Role Focus</label>
            <div className="role-selector-grid">
              {USER_ROLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`role-option-btn ${role === item.id ? 'selected' : ''}`}
                  onClick={() => setRole(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <p className="profile-note">
            🔒 <strong>Privacy Guarantee:</strong> Your profile email, phone number, and profile photo are stored privately under <code>users/{user?.uid}</code> and <code>profileImages/{user?.uid}</code>. They are never exposed publicly unless you opt in on a specific listing.
          </p>

          <div className="profile-actions">
            <button type="submit" className="profile-save-btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
            <Link to="/dashboard" className="profile-back-link">
              Go to Dashboard &rarr;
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
