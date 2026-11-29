import { getProducts, getProductBySlug } from '../lib/api';

/**
 * Product API Service Adapter
 * Normalizes backend responses for listing & detail views without altering backend schemas.
 */
export async function fetchProductsCatalog(params = {}) {
  const response = await getProducts(params);
  return {
    items: Array.isArray(response?.data) ? response.data : [],
    meta: {
      page: Number(response?.meta?.page) || 1,
      limit: Number(response?.meta?.limit) || 12,
      total: Number(response?.meta?.total) || 0,
      totalPages: Number(response?.meta?.totalPages) || 1,
      categories: Array.isArray(response?.meta?.categories) ? response.meta.categories : [],
    },
  };
}

export async function fetchProductDetailBySlug(slug) {
  const response = await getProductBySlug(slug);
  return {
    product: response?.data || null,
    relatedProducts: Array.isArray(response?.relatedProducts) ? response.relatedProducts : [],
  };
}
