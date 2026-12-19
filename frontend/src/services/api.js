/**
 * Centralized API helper for communicating with the Flask REST backend.
 * Uses Vite's dev proxy (/api -> http://127.0.0.1:5000) or VITE_API_BASE_URL.
 */

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'campusconnect_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(endpoint, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      'Unable to reach the server. Please make sure the Flask backend is running on port 5000.'
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // Authentication
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => apiRequest('/auth/me'),

  // Events
  getEvents: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'all') {
        qs.append(key, value);
      }
    });
    const query = qs.toString();
    return apiRequest(`/events${query ? `?${query}` : ''}`);
  },
  getEvent: (id) => apiRequest(`/events/${id}`),
  createEvent: (payload) =>
    apiRequest('/events', { method: 'POST', body: JSON.stringify(payload) }),
  updateEvent: (id, payload) =>
    apiRequest(`/events/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteEvent: (id) => apiRequest(`/events/${id}`, { method: 'DELETE' }),

  // Student Registrations
  registerForEvent: (eventId) =>
    apiRequest(`/events/${eventId}/register`, { method: 'POST' }),
  getMyRegistrations: () => apiRequest('/my-registrations'),
  cancelRegistration: (registrationId) =>
    apiRequest(`/registrations/${registrationId}`, { method: 'DELETE' }),

  // Admin
  getAdminDashboard: () => apiRequest('/admin/dashboard'),
  getAdminEvents: (search = '') =>
    apiRequest(`/admin/events${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  getAdminRegistrations: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'all') {
        qs.append(key, value);
      }
    });
    const query = qs.toString();
    return apiRequest(`/admin/registrations${query ? `?${query}` : ''}`);
  },
};
