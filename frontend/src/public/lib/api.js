/**
 * Master Admin CMS — Dynamic Public API Client
 * Connects directly to backend /api/v1/public/* (all 21 endpoints)
 */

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

function resolveBackendOrigin() {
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

function resolvePublicApiBase() {
  const isProdStaticHost =
    typeof window !== 'undefined' && window.location.hostname === PROD_FRONTEND_HOST;

  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) {
    const normalized = normalizeOrigin(import.meta.env.VITE_API_URL);
    const isAbsolute = normalized.startsWith('http://') || normalized.startsWith('https://');
    // On the split Render static site, ignore relative VITE_API_URL (e.g. "/api/v1/public") so calls never hit index.html
    if (isAbsolute || !isProdStaticHost) {
      if (normalized.endsWith('/api/v1/public')) return normalized;
      if (normalized.endsWith('/api/v1')) return `${normalized}/public`;
      return `${normalized}/api/v1/public`;
    }
  }
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_BACKEND_URL) {
    const origin = normalizeOrigin(import.meta.env.VITE_BACKEND_URL).replace(/\/api\/v1(\/public)?$/, '');
    return `${origin}/api/v1/public`;
  }
  if (isProdStaticHost) {
    return `${PROD_BACKEND_ORIGIN}/api/v1/public`;
  }
  return '/api/v1/public';
}

const BACKEND_ORIGIN = resolveBackendOrigin();
const API_BASE = resolvePublicApiBase();

/**
 * Resolves static or uploaded media paths to fully qualified URLs
 */
export function resolveMediaUrl(url) {
  if (!url) return '';
  if (typeof url === 'string') {
    const localUploadMatch = url
      .trim()
      .match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/uploads\/.+)$/i);
    if (localUploadMatch) {
      return `${BACKEND_ORIGIN}${localUploadMatch[1]}`;
    }
  }
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${BACKEND_ORIGIN}${cleanPath}`;
}

async function fetchJson(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    let errorData = {};
    try {
      errorData = await response.json();
    } catch (e) {
      errorData = { message: response.statusText };
    }
    const err = new Error(errorData.error?.message || errorData.message || 'API request failed');
    err.status = response.status;
    err.data = errorData;
    throw err;
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error(
      `Public API returned HTML instead of JSON for ${endpoint}. Verify VITE_API_URL / VITE_BACKEND_URL points to ${PROD_BACKEND_ORIGIN}.`
    );
  }

  const result = await response.json();
  return result.data !== undefined ? result.data : result;
}

export async function fetchPublicJsonWithMeta(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    let errorData = {};
    try {
      errorData = await response.json();
    } catch (e) {
      errorData = { message: response.statusText };
    }
    const err = new Error(errorData.error?.message || errorData.message || 'API request failed');
    err.status = response.status;
    err.data = errorData;
    throw err;
  }

  return response.json();
}

// 1. Settings & Branding
export async function getSettings() {
  return fetchJson('/settings');
}

// 2. Navigation Menus
export async function getNavigation() {
  return fetchJson('/navigation');
}

// 3. Hero Sliders & 35MB Video Showreel
export async function getSliders() {
  return fetchJson('/sliders');
}

// 4. Services
export async function getServices() {
  return fetchJson('/services');
}

export async function getServiceBySlug(slug) {
  try {
    return await fetchJson(`/services/${slug}`);
  } catch (err) {
    // Fallback: fetch all services and find by slug if dedicated endpoint isn't enabled
    const all = await fetchJson('/services');
    const matched = all.find((s) => s.slug === slug);
    if (!matched) throw err;
    return matched;
  }
}

// 5. Dynamic CMS Pages (4 layouts, 9 block types)
export async function getPublicPages(params = {}) {
  const query = new URLSearchParams(params).toString();
  return fetchJson(`/pages${query ? `?${query}` : ''}`);
}

export async function getPageBySlug(slug) {
  return fetchJson(`/pages/${slug}`);
}

// 6. Project & Template Photo Gallery (3 endpoints)
export async function getGalleryAlbums() {
  return fetchJson('/gallery');
}

export async function getGalleryAlbumBySlug(slug) {
  return fetchJson(`/gallery/${slug}`);
}

export async function getGalleryImages() {
  return fetchJson('/gallery-images');
}

// 7. Blog & Insights
export async function getBlogs() {
  return fetchJson('/blogs');
}

export async function getBlogBySlug(slug) {
  return fetchJson(`/blogs/${slug}`);
}

// 8. Founder & Team Directory
export async function getTeam() {
  return fetchJson('/team');
}

// 9. Client Testimonials
export async function getTestimonials() {
  return fetchJson('/testimonials');
}

// 10. Tech Stack & Partner Marquee
export async function getPartners() {
  return fetchJson('/partners');
}

// 11. Careers & Job Vacancies
export async function getCareers() {
  return fetchJson('/careers');
}

export async function getCareerBySlug(slug) {
  return fetchJson(`/careers/${slug}`);
}

// Submit job application with 35MB CV upload
export async function submitJobApplication(slug, formData) {
  const url = `${API_BASE}/careers/${slug}/applications`;
  const response = await fetch(url, {
    method: 'POST',
    body: formData, // multipart/form-data without explicit Content-Type header
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error?.message || result.message || 'Application submission failed');
  }
  return result;
}

// 12. Buyer FAQs
export async function getFaqs() {
  return fetchJson('/faqs');
}

// 13. Lead-Gen Marketing Popups
export async function getActivePopup() {
  return fetchJson('/popups/active');
}

// 14. Hire Me / Order Website Contact Form
export async function submitContact(data) {
  return fetchJson('/contact', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// 15. Public Digital Products Showcase
export async function getProducts(params = {}) {
  const cleanParams = Object.entries(params).reduce((acc, [key, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      acc[key] = String(val).trim();
    }
    return acc;
  }, {});
  const query = new URLSearchParams(cleanParams).toString();
  return fetchPublicJsonWithMeta(`/products${query ? `?${query}` : ''}`);
}

export async function getProductBySlug(slug) {
  const cleanSlug = encodeURIComponent(String(slug || '').trim());
  return fetchPublicJsonWithMeta(`/products/${cleanSlug}`);
}

// 16. Public Travel Destinations
export async function getDestinations(params = {}) {
  const cleanParams = Object.entries(params).reduce((acc, [key, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      acc[key] = String(val).trim();
    }
    return acc;
  }, {});
  const query = new URLSearchParams(cleanParams).toString();
  return fetchPublicJsonWithMeta(`/destinations${query ? `?${query}` : ''}`);
}

export async function getDestinationBySlug(slug) {
  const cleanSlug = encodeURIComponent(String(slug || '').trim());
  return fetchPublicJsonWithMeta(`/destinations/${cleanSlug}`);
}

// 17. Public Tour Packages
export async function getPackages(params = {}) {
  const cleanParams = Object.entries(params).reduce((acc, [key, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      acc[key] = String(val).trim();
    }
    return acc;
  }, {});
  const query = new URLSearchParams(cleanParams).toString();
  return fetchPublicJsonWithMeta(`/packages${query ? `?${query}` : ''}`);
}

export async function getPackageBySlug(slug) {
  const cleanSlug = encodeURIComponent(String(slug || '').trim());
  return fetchPublicJsonWithMeta(`/packages/${cleanSlug}`);
}
