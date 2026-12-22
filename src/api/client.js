export const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://backend.hfaportal.company/api';
export const BACKEND_URL = API_BASE.replace(/\/api\/?$/, '');
const CACHE_PREFIX = 'hfa_api_cache:';

export const getFileUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${BACKEND_URL}${cleanPath}`;
};

function getCacheKey(endpoint) {
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    const uid = user?.id || user?._id || 'anon';
    return `${CACHE_PREFIX}${uid}:${endpoint}`;
  } catch {
    return `${CACHE_PREFIX}anon:${endpoint}`;
  }
}

export function clearApiCache() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) {
        localStorage.removeItem(k);
      }
    }
  } catch {
    // ignore
  }
}

function readCachedGet(endpoint) {
  try {
    const raw = localStorage.getItem(getCacheKey(endpoint));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.data ?? null;
  } catch {
    return null;
  }
}

function writeCachedGet(endpoint, data) {
  try {
    localStorage.setItem(getCacheKey(endpoint), JSON.stringify({ data, savedAt: Date.now() }));
  } catch {
    // ignore quota errors
  }
}

export const apiClient = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...options.headers };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    if (method === 'GET') {
      const cached = readCachedGet(endpoint);
      if (cached !== null) return cached;
      throw new Error('You are offline and this data has not been cached yet.');
    }
    throw new Error('You are offline. Please reconnect to submit changes.');
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    if (method === 'GET') {
      const cached = readCachedGet(endpoint);
      if (cached !== null) return cached;
      throw new Error('Network unavailable and no cached data was found.');
    }
    throw new Error('Network unavailable. Please check your connection and try again.');
  }

  if (response.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    clearApiCache();
    window.dispatchEvent(new Event('auth-error'));
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'API request failed');
  }

  if (method === 'GET') {
    writeCachedGet(endpoint, data);
  }

  return data;
};
