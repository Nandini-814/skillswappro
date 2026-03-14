// Central API configuration
// All API base URLs and socket URLs use this single source of truth

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const getImageUrl = (path) => {
  if (!path) return '/default-avatar.svg';
  if (path.startsWith('http')) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};

export const getProfilePicUrl = (filename) => {
  if (!filename) return '/default-avatar.svg';
  if (filename.startsWith('http')) return filename;
  return `${API_BASE_URL}/uploads/profile-pictures/${filename}`;
};

export const getUploadUrl = (filename) => {
  if (!filename) return '';
  if (filename.startsWith('http')) return filename;
  return `${API_BASE_URL}/uploads/${filename}`;
};
