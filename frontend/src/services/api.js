/**
 * Centralized API helper for communicating with the Flask REST backend.
 * Uses Vite's dev proxy (/api -> http://127.0.0.1:5000) or VITE_API_BASE_URL.
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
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

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      qs.append(key, String(value));
    }
  });
  const query = qs.toString();
  return query ? `?${query}` : '';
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

async function downloadCsv(endpoint, fallbackFilename) {
  const token = getStoredToken();
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    let msg = `Export failed (${response.status})`;
    try {
      const json = await response.json();
      if (json?.error) msg = json.error;
    } catch {
      // ignore non-JSON error
    }
    throw new Error(msg);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match ? match[1] : fallbackFilename;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export const api = {
  // Authentication & Profile
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => apiRequest('/auth/me'),
  updateProfile: (payload) =>
    apiRequest('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  updatePassword: (payload) =>
    apiRequest('/auth/password', { method: 'PUT', body: JSON.stringify(payload) }),

  // Public Club Directory & Requests
  getClubs: (params = {}) => apiRequest(`/clubs${buildQuery(params)}`),
  getClub: (id) => apiRequest(`/clubs/${id}`),
  getMyClubRequests: () => apiRequest('/clubs/my-requests'),
  requestClub: (payload) =>
    apiRequest('/clubs/request', { method: 'POST', body: JSON.stringify(payload) }),
  getMyManagedClubs: () => apiRequest('/clubs/my-club'),
  updateClubProfile: (clubId, payload) =>
    apiRequest(`/clubs/${clubId}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Events (public/student approved-only + authorized CRUD)
  getEvents: (params = {}) => apiRequest(`/events${buildQuery(params)}`),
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

  // Club Admin (strictly scoped to assigned club)
  getClubAdminDashboard: (clubId) =>
    apiRequest(`/club-admin/dashboard${buildQuery({ club_id: clubId })}`),
  getClubAdminEvents: (params = {}) =>
    apiRequest(`/club-admin/events${buildQuery(params)}`),
  updateClubEventStatus: (eventId, event_status) =>
    apiRequest(`/club-admin/events/${eventId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ event_status }),
    }),
  resubmitClubEvent: (eventId) =>
    apiRequest(`/club-admin/events/${eventId}/resubmit`, { method: 'POST' }),
  getClubAdminRegistrations: (params = {}) =>
    apiRequest(`/club-admin/registrations${buildQuery(params)}`),
  exportClubRegistrationsCsv: (params = {}) =>
    downloadCsv(`/club-admin/registrations/export${buildQuery(params)}`, 'club-registrations.csv'),

  // Super Admin (college-wide)
  getAdminDashboard: () => apiRequest('/admin/dashboard'),
  getAdminClubs: (params = {}) => apiRequest(`/admin/clubs${buildQuery(params)}`),
  createClub: (payload) =>
    apiRequest('/admin/clubs', { method: 'POST', body: JSON.stringify(payload) }),
  updateClub: (clubId, payload) =>
    apiRequest(`/admin/clubs/${clubId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteClub: (clubId) => apiRequest(`/admin/clubs/${clubId}`, { method: 'DELETE' }),
  reviewClubRequest: (clubId, decision, rejection_reason = '') =>
    apiRequest(`/admin/clubs/${clubId}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, rejection_reason }),
    }),
  assignClubAdmin: (clubId, payload) =>
    apiRequest(`/admin/clubs/${clubId}/assign-admin`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  removeClubAdmin: (clubId, userId) =>
    apiRequest(`/admin/clubs/${clubId}/admins/${userId}`, { method: 'DELETE' }),

  getAdminEvents: (params = {}) => {
    const normalized = typeof params === 'string' ? { search: params } : params;
    return apiRequest(`/admin/events${buildQuery(normalized)}`);
  },
  reviewEvent: (eventId, decision, rejection_reason = '') =>
    apiRequest(`/admin/events/${eventId}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, rejection_reason }),
    }),

  getAdminUsers: (params = {}) => apiRequest(`/admin/users${buildQuery(params)}`),
  updateUserRole: (userId, role) =>
    apiRequest(`/admin/users/${userId}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    }),

  getAdminRegistrations: (params = {}) =>
    apiRequest(`/admin/registrations${buildQuery(params)}`),
  exportAllRegistrationsCsv: (params = {}) =>
    downloadCsv(`/admin/registrations/export${buildQuery(params)}`, 'campusconnect-registrations.csv'),
};
