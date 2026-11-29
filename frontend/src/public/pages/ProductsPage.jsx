import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Home, Sparkles, RefreshCw, AlertCircle } from 'lucide-react';
import SEOHead from '../components/layout/SEOHead';
import { useCms } from '../context/CmsContext';
import { useProducts } from '../hooks/useProducts';
import ProductSearch from '../components/products/ProductSearch';
import ProductFilters from '../components/products/ProductFilters';
import ProductGrid from '../components/products/ProductGrid';
import { ProductGridSkeleton } from '../components/products/ProductLoading';
import ProductEmptyState from '../components/products/ProductEmptyState';
import ProductPagination from '../components/products/ProductPagination';
import ProductCTA from '../components/products/detail/ProductCTA';

export default function ProductsPage() {
  const { pages, settings } = useCms();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCategory = searchParams.get('category') || 'All';
  const activeSearch = searchParams.get('q') || '';
  const activeSort = searchParams.get('sort') || 'order';
  const activePage = Math.max(1, parseInt(searchParams.get('page'), 10) || 1);

  const [searchInput, setSearchInput] = useState(activeSearch);

  useEffect(() => {
    setSearchInput(activeSearch);
  }, [activeSearch]);

  // Debounce live search query into URL parameters
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === activeSearch) return undefined;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) {
        next.set('q', trimmed);
      } else {
        next.delete('q');
      }
      next.delete('page');
      setSearchParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, activeSearch, searchParams, setSearchParams]);

  const { products, meta, loading, error, refetch } = useProducts({
    category: activeCategory,
    search: activeSearch,
    sort: activeSort,
    page: activePage,
    limit: 9,
  });

  const cmsProductsPage = Array.isArray(pages)
    ? pages.find((p) => (p.slug || '').toLowerCase() === 'products')
    : null;

  const heroTitle = cmsProductsPage?.title && cmsProductsPage.title.toLowerCase() !== 'products'
    ? cmsProductsPage.title
    : 'Our Digital Products';

  const heroDescription =
    cmsProductsPage?.excerpt && cmsProductsPage.excerpt.trim().length > 25
      ? cmsProductsPage.excerpt
      : 'Explore innovative digital solutions, powerful software, and technology-driven products designed to help businesses grow.';

  const updateQuery = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, val]) => {
      if (val === undefined || val === null || val === '' || val === 'All' || (key === 'page' && Number(val) <= 1)) {
        next.delete(key);
      } else {
        next.set(key, String(val));
      }
    });
    setSearchParams(next);
  };

  const handleSearchSubmit = (val) => {
    updateQuery({ q: val.trim(), page: null });
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const canonicalUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/products` : '';

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      <SEOHead
        title={cmsProductsPage?.seo?.title || `${heroTitle} — ${settings?.siteName || 'KBR Digital'}`}
        description={cmsProductsPage?.seo?.metaDescription || heroDescription}
        image={cmsProductsPage?.featuredImage}
        canonicalUrl={canonicalUrl}
        seoData={cmsProductsPage?.seo}
      />

      {/* Digital Agency Hero Header */}
      <section className="relative bg-gradient-to-br from-[#09122C] via-[#132456] to-[#1D3B8B] text-white overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-12 sm:pb-16 text-center">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="inline-flex items-center gap-2 text-xs sm:text-sm text-blue-200/80 mb-5">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-white transition-colors">
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>
            <span>/</span>
            <span className="text-white font-semibold">Products</span>
          </nav>

          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white/10 text-cyan-200 border border-white/15 mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Products Showcase</span>
            </div>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white max-w-3xl mx-auto leading-[1.12] mb-4">
            {heroTitle}
          </h1>

          <p className="text-sm sm:text-base lg:text-lg text-blue-100/90 max-w-2xl mx-auto leading-relaxed mb-8">
            {heroDescription}
          </p>

          <ProductSearch
            value={searchInput}
            onChange={setSearchInput}
            onSubmit={handleSearchSubmit}
          />
        </div>
      </section>

      {/* Main Catalog Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <ProductFilters
          categories={meta.categories}
          activeCategory={activeCategory}
          onCategoryChange={(cat) => updateQuery({ category: cat, page: null })}
          sort={activeSort}
          onSortChange={(sort) => updateQuery({ sort, page: null })}
          total={meta.total}
        />

        {loading ? (
          <ProductGridSkeleton count={6} />
        ) : error ? (
          <div className="bg-white rounded-3xl border border-red-200 p-8 text-center max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 mx-auto flex items-center justify-center mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">
              Unable to load products
            </h3>
            <p className="text-sm text-slate-600 mb-5">{error}</p>
            <button
              type="button"
              onClick={refetch}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#4F46E5] to-[#3B66D4] hover:brightness-110 transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Try Again</span>
            </button>
          </div>
        ) : products.length === 0 ? (
          <ProductEmptyState
            hasFilters={Boolean(activeSearch || (activeCategory && activeCategory !== 'All'))}
            onResetFilters={handleResetFilters}
          />
        ) : (
          <>
            <ProductGrid products={products} />
            <ProductPagination
              page={meta.page}
              totalPages={meta.totalPages}
              onPageChange={(nextPage) => {
                updateQuery({ page: nextPage });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        )}
      </div>

      <ProductCTA />
    </div>
  );
}
