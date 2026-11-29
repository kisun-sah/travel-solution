import { useState, useEffect, useCallback } from 'react';
import { fetchProductDetailBySlug } from '../services/productService';

export function useProductDetail(slug) {
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isNotFound, setIsNotFound] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const refetch = useCallback(() => {
    setReloadToken((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!slug) {
        setIsNotFound(true);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        setIsNotFound(false);

        const result = await fetchProductDetailBySlug(slug);
        if (!active) return;

        if (!result.product) {
          setIsNotFound(true);
          setProduct(null);
          setRelatedProducts([]);
        } else {
          setProduct(result.product);
          setRelatedProducts(result.relatedProducts || []);
        }
      } catch (err) {
        if (!active) return;
        if (err?.status === 404) {
          setIsNotFound(true);
          setProduct(null);
        } else {
          setError(err?.message || 'Unable to load product details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [slug, reloadToken]);

  return {
    product,
    relatedProducts,
    loading,
    error,
    isNotFound,
    refetch,
  };
}
