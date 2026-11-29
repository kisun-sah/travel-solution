import React from 'react';
import { Link } from 'react-router-dom';
import { Star, ExternalLink, Play, Github, Home, Sparkles } from 'lucide-react';
import ProductImage from '../ProductImage';
import { FeaturedProductBadge, CategoryBadge } from '../ProductBadge';
import {
  computeReviewStats,
  getProductCardBadges,
  getProductProjectActions,
} from '../../../utils/productHelpers';

const ACTION_ICONS = {
  liveUrl: ExternalLink,
  demoUrl: Play,
  githubUrl: Github,
};

export default function ProductHero({ product }) {
  if (!product) return null;

  const techBadges = getProductCardBadges(product, 6);
  const reviewStats = computeReviewStats(product.reviews, product.ratingSummary);
  const heroActions = getProductProjectActions(product).filter((a) =>
    ['liveUrl', 'demoUrl', 'githubUrl'].includes(a.key)
  );

  return (
    <section className="relative bg-gradient-to-br from-[#09122C] via-[#132456] to-[#1D3B8B] text-white overflow-hidden">
      {/* Ambient decorative glow */}
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-12 sm:pb-16">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-blue-200/80 mb-6 sm:mb-8">
          <Link to="/" className="inline-flex items-center gap-1 hover:text-white transition-colors">
            <Home className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
          <span>/</span>
          <Link to="/products" className="hover:text-white transition-colors">
            Products
          </Link>
          <span>/</span>
          <span className="text-white font-semibold truncate max-w-[200px] sm:max-w-md">
            {product.title}
          </span>
        </nav>

        {/* 2-Column Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Featured Product Visual */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900/80 border border-white/15 shadow-2xl aspect-[16/10]">
              <ProductImage
                src={product.featuredImage}
                alt={product.title}
                lazy={false}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Product Meta & Action Links */}
          <div className="lg:col-span-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              {product.isFeatured && <FeaturedProductBadge />}
              <CategoryBadge label={product.category} dark />
              {product.subcategory && <CategoryBadge label={product.subcategory} dark />}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.12] text-white">
              {product.title}
            </h1>

            {product.shortDescription && (
              <p className="text-sm sm:text-base lg:text-lg text-blue-100/90 leading-relaxed max-w-2xl">
                {product.shortDescription}
              </p>
            )}

            {/* Verified Review Rating — only rendered when real reviews exist */}
            {reviewStats && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, idx) => (
                    <Star
                      key={idx}
                      className={`w-4 h-4 ${
                        idx < Math.round(reviewStats.average)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-white/25'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-bold text-white">{reviewStats.average}</span>
                <span className="text-blue-200/80">
                  ({reviewStats.count} {reviewStats.count === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            )}

            {/* Tech Stack Highlights */}
            {techBadges.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {techBadges.map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 text-blue-50 border border-white/15 backdrop-blur-sm"
                  >
                    <Sparkles className="w-3 h-3 text-cyan-300 shrink-0" />
                    <span>{tech}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Conditional Action Buttons — Live Website, Try Demo, GitHub Repository */}
            {heroActions.length > 0 && (
              <div className="pt-2 flex flex-wrap items-center gap-3">
                {heroActions.map((action) => {
                  const Icon = ACTION_ICONS[action.key] || ExternalLink;
                  const isPrimary = action.key === 'liveUrl';
                  const isSecondary = action.key === 'demoUrl';

                  return (
                    <a
                      key={action.key}
                      href={action.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-all ${
                        isPrimary
                          ? 'bg-gradient-to-r from-[#6366F1] to-[#3B82F6] hover:brightness-110 text-white shadow-lg shadow-indigo-950/40'
                          : isSecondary
                            ? 'bg-white text-[#172554] hover:bg-blue-50 shadow-md'
                            : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{action.label}</span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
