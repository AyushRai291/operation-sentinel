import { io } from 'socket.io-client';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const TOKEN_KEY = 'sentinel_token';
const USER_KEY = 'sentinel_user';

export const getStoredSession = () => {
  try {
    return {
      token: localStorage.getItem(TOKEN_KEY),
      user: JSON.parse(localStorage.getItem(USER_KEY) || 'null'),
    };
  } catch {
    return { token: null, user: null };
  }
};

export const saveSession = ({ token, user }) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

const apiRequest = async (path, options = {}) => {
  const token = getStoredSession().token;
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error || 'Request failed');
    error.status = response.status;
    error.details = body.details;
    throw error;
  }
  return body;
};

export const sentinelApi = {
  login: (username, password) => apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  getZones: () => apiRequest('/api/zones'),
  getOfficers: () => apiRequest('/api/officers'),
  getAuditLogs: () => apiRequest('/api/audit-logs'),
  generateRoster: (days = 30) => apiRequest('/api/rosters/generate', { method: 'POST', body: JSON.stringify({ days }) }),
  updateZone: (id, changes, expectedVersion) => apiRequest(`/api/zones/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ ...changes, expectedVersion }),
  }),
  resolveIncident: (zoneId, absencePercent = 10) => apiRequest('/api/incidents/resolve', {
    method: 'POST',
    body: JSON.stringify({ zoneId, absencePercent }),
  }),
};

export const connectRealtime = (token, handlers = {}) => {
  const socket = io(API_URL, { auth: { token }, transports: ['websocket', 'polling'] });
  Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler));
  return socket;
};
