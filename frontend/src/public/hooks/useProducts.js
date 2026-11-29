import { useState, useEffect, useCallback } from 'react';
import { fetchProductsCatalog } from '../services/productService';

export function useProducts({ category = 'All', search = '', page = 1, sort = 'order', limit = 9 } = {}) {
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit,
    total: 0,
    totalPages: 1,
    categories: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const refetch = useCallback(() => {
    setReloadToken((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const result = await fetchProductsCatalog({
          page,
          limit,
          category: category && category !== 'All' ? category : undefined,
          search: search && search.trim() ? search.trim() : undefined,
          sort,
        });

        if (!active) return;
        setProducts(result.items);
        setMeta(result.meta);
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Unable to load products right now.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [category, search, page, sort, limit, reloadToken]);

  return {
    products,
    meta,
    loading,
    error,
    refetch,
  };
}
