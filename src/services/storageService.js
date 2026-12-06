// Firebase Storage Service for Property & Profile Photos
// ------------------------------------------------------------------
// Enforces JPEG, PNG, and WebP file types and file size limits.
// Property photos: propertyImages/{uid}/{propertyKey}/{filename} (max 5 MB)
// Profile photos: profileImages/{uid}/{filename} (max 2 MB)

import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage, isStorageConfigured } from './firebase.js';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from '../constants/propertyConstants.js';

export const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const ALLOWED_IMAGE_EXTENSION_REGEX = /\.(jpe?g|png|webp)$/i;

export function hasAllowedImageExtension(fileName = '') {
  return typeof fileName === 'string' && ALLOWED_IMAGE_EXTENSION_REGEX.test(fileName.trim());
}

export function getStorageStatus() {
  return {
    isConfigured: isStorageConfigured,
    hasStorageInstance: Boolean(storage),
  };
}

/**
 * Validate a single image File against type and size limit.
 */
export function validateImageFile(file, maxSizeBytes = MAX_IMAGE_SIZE_BYTES) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `"${file.name}" has unsupported format (${file.type || 'unknown'}). Allowed: JPEG, PNG, WebP.`,
    };
  }
  if (!hasAllowedImageExtension(file.name)) {
    return {
      valid: false,
      error: `"${file.name || 'Unnamed file'}" must use a supported image extension (.jpg, .jpeg, .png, .webp).`,
    };
  }
  if (file.size > maxSizeBytes) {
    const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return {
      valid: false,
      error: `"${file.name}" is ${sizeMb} MB, which exceeds the ${maxMb} MB maximum per image.`,
    };
  }
  return { valid: true };
}

/**
 * Translate Firebase Storage errors into actionable messages.
 */
export function formatStorageError(error) {
  const code = error?.code || '';
  if (code === 'storage/unauthorized') {
    return 'Storage permission denied. Check Firebase Storage rules and ensure you are uploading to your own folder.';
  }
  if (code === 'storage/canceled') {
    return 'Image upload was cancelled.';
  }
  if (code === 'storage/quota-exceeded') {
    return 'Firebase Storage quota exceeded.';
  }
  if (code === 'storage/unknown' || code === 'storage/bucket-not-found') {
    return 'Firebase Storage is not provisioned or reachable in Firebase Console yet. Enable Storage in Firebase Console -> Build -> Storage, or add HTTPS image URLs below.';
  }
  return error?.message || 'Failed to upload image to Firebase Storage.';
}

function uploadFileToPath({ file, storagePath, onProgress }) {
  return new Promise((resolve, reject) => {
    const storageRef = ref(storage, storagePath);
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && typeof onProgress === 'function') {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (err) => {
        reject(new Error(formatStorageError(err)));
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          resolve({
            url: downloadUrl,
            path: storagePath,
            name: file.name,
            size: file.size,
          });
        } catch (urlErr) {
          reject(new Error(formatStorageError(urlErr)));
        }
      }
    );
  });
}

/**
 * Upload one validated property image file to propertyImages/{uid}/{propertyKey}/{filename}.
 */
export function uploadPropertyImage({ file, uid, propertyKey = 'drafts', onProgress }) {
  if (!isStorageConfigured || !storage) {
    return Promise.reject(new Error('Firebase Storage is not configured in .env.local.'));
  }
  if (!uid) {
    return Promise.reject(new Error('You must be signed in to upload property images.'));
  }

  const validation = validateImageFile(file, MAX_IMAGE_SIZE_BYTES);
  if (!validation.valid) {
    return Promise.reject(new Error(validation.error));
  }

  const cleanName = file.name.trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `propertyImages/${uid}/${propertyKey}/${Date.now()}_${cleanName}`;
  return uploadFileToPath({ file, storagePath, onProgress });
}

/**
 * Upload one validated profile image file to profileImages/{uid}/{filename} (max 2 MB).
 */
export function uploadProfileImage({ file, uid, onProgress }) {
  if (!isStorageConfigured || !storage) {
    return Promise.reject(new Error('Firebase Storage is not configured in .env.local.'));
  }
  if (!uid) {
    return Promise.reject(new Error('You must be signed in to upload a profile photo.'));
  }

  const validation = validateImageFile(file, MAX_PROFILE_IMAGE_BYTES);
  if (!validation.valid) {
    return Promise.reject(new Error(validation.error));
  }

  const cleanName = file.name.trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `profileImages/${uid}/${Date.now()}_${cleanName}`;
  return uploadFileToPath({ file, storagePath, onProgress });
}

/**
 * Upload multiple pending files cleanly with automatic rollback of newly uploaded
 * orphan files if any upload or subsequent persistence step fails.
 * Never touches previously saved images.
 */
export async function uploadImagesWithRollback({
  pendingItems,
  uid,
  propertyKey,
  uploader = uploadPropertyImage,
  cleanupFn = deletePropertyImageByPath,
  onItemProgress,
}) {
  const uploadedRecords = [];

  try {
    for (let i = 0; i < pendingItems.length; i += 1) {
      const item = pendingItems[i];
      if (typeof onItemProgress === 'function') {
        onItemProgress({ current: i + 1, total: pendingItems.length, percent: 0 });
      }

      const uploaded = await uploader({
        file: item.file,
        uid,
        propertyKey,
        onProgress: (pct) => {
          if (typeof onItemProgress === 'function') {
            onItemProgress({ current: i + 1, total: pendingItems.length, percent: pct });
          }
        },
      });
      uploadedRecords.push(uploaded);
    }

    return uploadedRecords;
  } catch (err) {
    // Roll back only the newly uploaded files from this failed attempt
    if (uploadedRecords.length > 0) {
      await Promise.allSettled(
        uploadedRecords.map((rec) => cleanupFn(rec.path, uid))
      );
    }
    throw err;
  }
}

/**
 * Delete a Storage image strictly inside the current user's own folder.
 */
export async function deletePropertyImageByPath(storagePath, uid) {
  if (!isStorageConfigured || !storage || !storagePath || !uid) return false;

  const allowedPropertyPrefix = `propertyImages/${uid}/`;
  const allowedProfilePrefix = `profileImages/${uid}/`;
  if (
    !storagePath.startsWith(allowedPropertyPrefix) &&
    !storagePath.startsWith(allowedProfilePrefix)
  ) {
    throw new Error('Cannot delete an image outside your own Storage directory.');
  }

  const fileRef = ref(storage, storagePath);
  await deleteObject(fileRef);
  return true;
}
