// src/utils/api.js — Centralised API helper
const BASE = '/api'; // CRA proxy forwards /api -> localhost:5000

/**
 * Generic fetch wrapper.
 * @param {string} endpoint  e.g. '/videos'
 * @param {RequestInit} options
 * @param {string|null} token  JWT token if needed
 */
export async function apiFetch(endpoint, options = {}, token = null) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };

  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${endpoint}`, { ...options, headers });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  return data;
}

// ── Videos ──────────────────────────────────────────────────────
export const getVideos = ({ category = 'All', sort = 'newest' } = {}) => {
  const params = new URLSearchParams();
  if (category && category !== 'All') params.set('category', category);
  if (sort && sort !== 'newest')      params.set('sort', sort);
  const qs = params.toString();
  return apiFetch(`/videos${qs ? `?${qs}` : ''}`);
};
export const getVideo   = (id)      => apiFetch(`/videos/${id}`);
export const searchVideos = (q)     => apiFetch(`/videos/search?q=${encodeURIComponent(q)}`);
export const likeVideo  = (id, tok) => apiFetch(`/videos/${id}/like`, { method: 'PATCH' }, tok);
export const deleteVideo = (id, tok) =>
  apiFetch(`/videos/${id}`, { method: 'DELETE' }, tok);

/**
 * Upload a video file with FormData.
 * Uses XMLHttpRequest for upload progress tracking.
 * @param {FormData} formData  Must contain 'video' file, 'title', and optionally 'thumbnail', 'description', 'tags', 'category'
 * @param {string} token       JWT auth token
 * @param {function} onProgress  Callback (percent: number) => void
 * @returns {Promise<object>}
 */
export function uploadVideoFile(formData, token, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE}/videos/upload`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && onProgress) {
        const percent = Math.round((e.loaded / e.total) * 100);
        onProgress(percent);
      }
    });

    xhr.addEventListener('load', () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          reject(new Error(data.message || 'Upload failed'));
        }
      } catch {
        reject(new Error('Invalid server response'));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Network error during upload')));
    xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));

    xhr.send(formData);
  });
}

// ── Comments ────────────────────────────────────────────────────
export const getComments = (videoId)      => apiFetch(`/comments?videoId=${videoId}`);
export const postComment = (body, tok)    =>
  apiFetch('/comments', { method: 'POST', body: JSON.stringify(body) }, tok);
export const deleteComment = (id, tok)   =>
  apiFetch(`/comments/${id}`, { method: 'DELETE' }, tok);

// ── Users ────────────────────────────────────────────────────────
export const signup = (body) =>
  apiFetch('/users/signup', { method: 'POST', body: JSON.stringify(body) });
export const login  = (body) =>
  apiFetch('/users/login',  { method: 'POST', body: JSON.stringify(body) });

// ── Admin API ────────────────────────────────────────────────────
export const getAdminDashboard = (tok) =>
  apiFetch('/admin/dashboard', {}, tok);

export const getAdminUsers = (tok) =>
  apiFetch('/admin/users', {}, tok);

export const getAdminUserDetail = (id, tok) =>
  apiFetch(`/admin/users/${id}`, {}, tok);

export const updateUserRole = (id, role, tok) =>
  apiFetch(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }, tok);

export const updateUserStatus = (id, status, tok) =>
  apiFetch(`/admin/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, tok);

export const adminDeleteUser = (id, tok) =>
  apiFetch(`/admin/users/${id}`, { method: 'DELETE' }, tok);

export const getAdminVideos = (tok) =>
  apiFetch('/admin/videos', {}, tok);

export const adminDeleteVideo = (id, tok) =>
  apiFetch(`/admin/videos/${id}`, { method: 'DELETE' }, tok);
