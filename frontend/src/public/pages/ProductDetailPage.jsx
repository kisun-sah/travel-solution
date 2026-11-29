import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { PackageX, ArrowLeft, RefreshCw, AlertCircle } from 'lucide-react';
import SEOHead from '../components/layout/SEOHead';
import { useCms } from '../context/CmsContext';
import { resolveMediaUrl } from '../lib/api';
import { useProductDetail } from '../hooks/useProductDetail';
import {
  buildProductSchemaJsonLd,
  buildProductSeoProps,
  getAvailableProductSections,
} from '../utils/productHelpers';
import { ProductDetailSkeleton } from '../components/products/ProductLoading';
import ProductHero from '../components/products/detail/ProductHero';
import ProductSectionTabs from '../components/products/detail/ProductSectionTabs';
import ProductOverview from '../components/products/detail/ProductOverview';
import ProductProjectLinks from '../components/products/detail/ProductProjectLinks';
import ProductGallery from '../components/products/detail/ProductGallery';
import ProductFeatures from '../components/products/detail/ProductFeatures';
import ProductTechnologyStack from '../components/products/detail/ProductTechnologyStack';
import ProductReviews from '../components/products/detail/ProductReviews';
import ProductFAQ from '../components/products/detail/ProductFAQ';
import ProductCTA from '../components/products/detail/ProductCTA';
import RelatedProducts from '../components/products/detail/RelatedProducts';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { settings } = useCms();
  const { product, relatedProducts, loading, error, isNotFound, refetch } = useProductDetail(slug);

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (isNotFound) {
    return (
      <div className="min-h-[70vh] bg-[#F8FAFC] flex items-center justify-center px-4 py-20">
        <SEOHead
          title="Product Not Found — Digital Products"
          description="The requested digital product could not be found or is no longer published."
          seoData={{ robots: 'noindex, nofollow' }}
        />
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-600 mx-auto flex items-center justify-center mb-4">
            <PackageX className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">
            Product Not Found
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            The product you are looking for is unavailable, archived, or does not exist.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#4F46E5] to-[#3B66D4] hover:brightness-110 transition-all shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Products</span>
          </Link>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-[70vh] bg-[#F8FAFC] flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full bg-white rounded-3xl border border-red-200 p-8 text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 mx-auto flex items-center justify-center mb-4">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900 mb-2">
            Unable to Load Product
          </h1>
          <p className="text-sm text-slate-600 mb-6">{error || 'An unexpected error occurred.'}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={refetch}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#4F46E5] to-[#3B66D4]"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200"
            >
              <span>All Products</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const seoProps = buildProductSeoProps(product, settings, origin);
  const resolvedOgImg = seoProps.image ? resolveMediaUrl(seoProps.image) : '';
  const schema = buildProductSchemaJsonLd(
    product,
    settings,
    resolvedOgImg,
    seoProps.canonicalUrl
  );

  const availableSections = getAvailableProductSections(product);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      <SEOHead
        title={seoProps.title}
        description={seoProps.description}
        image={seoProps.image}
        canonicalUrl={seoProps.canonicalUrl}
        type="product"
        schema={schema}
        seoData={seoProps.seoData}
      />

      {/* Section 1: Hero & Action Buttons */}
      <ProductHero product={product} />

      {/* Section 2: Conditional Content Tabs */}
      <ProductSectionTabs sections={availableSections} />

      {/* Sections 3–8: 2-Column Main Content & Sticky Sidebar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Primary Content Flow */}
          <div className="lg:col-span-8 space-y-8 min-w-0">
            <ProductOverview fullDescription={product.fullDescription} />
            <ProductFeatures features={product.features} />
            <ProductTechnologyStack technicalDetails={product.technicalDetails} />
            <ProductGallery gallery={product.gallery} productTitle={product.title} />
            <ProductReviews
              reviews={product.reviews}
              ratingSummary={product.ratingSummary}
            />
            <ProductFAQ faqs={product.faqs} />
          </div>

          {/* Right Sidebar: Key Links, Specs & Consultation Card */}
          <aside className="lg:col-span-4 lg:sticky lg:top-36 space-y-6">
            <ProductProjectLinks product={product} />
            <ProductCTA productTitle={product.title} sidebar />
          </aside>
        </div>
      </div>

      {/* Section 10: Related Products */}
      <RelatedProducts products={relatedProducts} />

      {/* Section 9: Bottom Consultation Banner */}
      <ProductCTA productTitle={product.title} />
    </div>
  );
}
