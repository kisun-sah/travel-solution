function normalizeOrigin(origin) {
  if (!origin) return '';
  let clean = origin.trim().replace(/\/+$/, '');
  if (clean.startsWith('/')) return clean;
  if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
    clean = `https://${clean}`;
  }
  return clean;
}

const PROD_FRONTEND_HOST = 'travel-solution-nz0i.onrender.com';
const PROD_BACKEND_ORIGIN = 'https://travel-solution-backend-jur8.onrender.com';

/**
 * Master Admin CMS — Admin API Client
 * Determines API origin based on environment or confirmed production hostname.
 */
export function resolveBackendOrigin() {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_BACKEND_URL) {
    return normalizeOrigin(import.meta.env.VITE_BACKEND_URL).replace(/\/api\/v1(\/public)?$/, '');
  }
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) {
    const normalized = normalizeOrigin(import.meta.env.VITE_API_URL);
    if (normalized.startsWith('http://') || normalized.startsWith('https://')) {
      return normalized.replace(/\/api\/v1(\/public)?$/, '');
    }
  }
  if (typeof window !== 'undefined') {
    if (window.location.hostname === PROD_FRONTEND_HOST) {
      return PROD_BACKEND_ORIGIN;
    }
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return window.location.origin;
    }
  }
  return 'http://localhost:5000';
}

/**
 * Resolves static or uploaded media paths to fully qualified URLs in Admin UI
 */
export function resolveMediaUrl(url) {
  if (!url) return '';
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${resolveBackendOrigin()}${cleanPath}`;
}

function resolveApiBase() {
  const isProdStaticHost =
    typeof window !== 'undefined' && window.location.hostname === PROD_FRONTEND_HOST;

  if (typeof import.meta !== 'undefined') {
    if (import.meta.env?.VITE_API_URL) {
      const normalized = normalizeOrigin(import.meta.env.VITE_API_URL).replace(/\/public$/, '');
      const isAbsolute = normalized.startsWith('http://') || normalized.startsWith('https://');
      // On the split Render static site, ignore relative VITE_API_URL (e.g. "/api/v1") so calls never hit index.html
      if (isAbsolute || !isProdStaticHost) {
        if (normalized.endsWith('/api/v1')) return normalized;
        return `${normalized}/api/v1`;
      }
    }
    if (import.meta.env?.VITE_BACKEND_URL) {
      const origin = normalizeOrigin(import.meta.env.VITE_BACKEND_URL).replace(/\/api\/v1(\/public)?$/, '');
      return `${origin}/api/v1`;
    }
  }
  if (isProdStaticHost) {
    return `${PROD_BACKEND_ORIGIN}/api/v1`;
  }

  // Same-origin /api/v1 proxy default for local Vite dev proxy or single-origin deployments
  return '/api/v1';
}

const API_BASE = resolveApiBase();

export async function apiRequest(endpoint, options = {}) {
  let url;
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    url = endpoint;
  } else {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    // Prevent duplicate /api/v1 when calling endpoints that already include it
    if (cleanEndpoint.startsWith('/api/v1')) {
      const baseOrigin = API_BASE.replace(/\/api\/v1$/, '');
      url = baseOrigin ? `${baseOrigin}${cleanEndpoint}` : cleanEndpoint;
    } else {
      url = `${API_BASE}${cleanEndpoint}`;
    }
  }

  if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('/')) {
    url = `https://${url}`;
  }

  const defaultHeaders = {
    Accept: 'application/json',
  };

  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('cms_auth_token') : null;
  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
    defaultHeaders['X-Session-Id'] = token;
  }

  if (!(options.body instanceof FormData)) {
    defaultHeaders['Content-Type'] = 'application/json';
  }

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
    credentials: 'include', // Essential for cookie authentication
  };

  try {
    const response = await fetch(url, config);
    const contentType = response.headers.get('content-type');

    let data;
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
      if (contentType && contentType.includes('text/html')) {
        const err = new Error(
          'Backend API returned HTML instead of JSON. Set VITE_BACKEND_URL to your Render backend URL and redeploy this static site.'
        );
        err.status = response.status;
        throw err;
      }
    }

    if (!response.ok) {
      if (response.status === 401 && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('cms:auth-expired'));
      }

      const errorMessage =
        (data && data.error && data.error.message) ||
        (typeof data === 'string' && data) ||
        `HTTP Error ${response.status}`;
      const err = new Error(errorMessage);
      err.status = response.status;
      err.code = data?.error?.code;
      err.details = data?.error?.details;
      throw err;
    }

    return data;
  } catch (error) {
    throw error;
  }
}

export const api = {
  get: (endpoint, params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, val);
      }
    });
    const qs = query.toString() ? `?${query.toString()}` : '';
    return apiRequest(`${endpoint}${qs}`, { method: 'GET' });
  },

  post: (endpoint, body) => {
    return apiRequest(endpoint, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  },

  put: (endpoint, body) => {
    return apiRequest(endpoint, {
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  },

  patch: (endpoint, body) => {
    return apiRequest(endpoint, {
      method: 'PATCH',
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  },

  delete: (endpoint) => {
    return apiRequest(endpoint, { method: 'DELETE' });
  },
};
