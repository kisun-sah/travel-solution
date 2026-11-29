import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Star } from 'lucide-react';
import ProductImage from './ProductImage';
import { FeaturedProductBadge, CategoryBadge } from './ProductBadge';
import { computeReviewStats, getProductCardBadges, getSafeHref } from '../../utils/productHelpers';

export default function ProductCard({ product }) {
  if (!product) return null;

  const detailUrl = `/products/${product.slug}`;
  const liveUrl = getSafeHref(product.projectLinks?.liveUrl || product.projectLinks?.demoUrl);
  const techBadges = getProductCardBadges(product, 3);
  const reviewStats = computeReviewStats(product.reviews, product.ratingSummary);

  return (
    <article className="group relative flex flex-col h-full bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-blue-300/80 transition-all duration-300 overflow-hidden">
      {/* Primary clickable overlay covering the card without nesting anchors */}
      <Link
        to={detailUrl}
        aria-label={`View details for ${product.title}`}
        className="absolute inset-0 z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] rounded-3xl"
      />

      {/* Image Showcase */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
        <ProductImage
          src={product.featuredImage}
          alt={product.title}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent pointer-events-none" />

        {product.isFeatured && (
          <div className="absolute top-3.5 left-3.5 z-10 pointer-events-none">
            <FeaturedProductBadge />
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="flex-1 flex flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <CategoryBadge label={product.category} />

          {reviewStats && (
            <div className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>{reviewStats.average}</span>
              <span className="text-slate-400 font-medium">({reviewStats.count})</span>
            </div>
          )}
        </div>

        <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 group-hover:text-[#3B66D4] transition-colors line-clamp-2 mb-2">
          {product.title}
        </h3>

        {product.shortDescription && (
          <p className="text-sm text-slate-600 leading-relaxed line-clamp-2 mb-4">
            {product.shortDescription}
          </p>
        )}

        {/* Technology Pills */}
        {techBadges.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-5">
            {techBadges.map((tech) => (
              <span
                key={tech}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200/70"
              >
                {tech}
              </span>
            ))}
          </div>
        )}

        {/* Action Row pinned at bottom */}
        <div className="mt-auto pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
          <Link
            to={detailUrl}
            className="relative z-20 flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#4F46E5] to-[#3B66D4] hover:brightness-110 shadow-sm transition-all"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>

          {liveUrl && (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="relative z-20 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:text-[#3B66D4] hover:bg-blue-50/40 transition-all"
            >
              <span>Live Preview</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
