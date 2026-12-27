import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Compass,
  MapPin,
  Clock,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Star,
} from 'lucide-react';
import { resolveMediaUrl } from '../../lib/api';
import { formatDuration, formatPackagePrice } from '../../utils/packageHelpers';

const MAX_PACKAGES = 5;
const AUTO_PLAY_MS = 3500;
const EASE_EDITORIAL = [0.22, 1, 0.36, 1];

function PackageThumb({ src, alt }) {
  const [failed, setFailed] = useState(false);
  const resolved = src ? resolveMediaUrl(src) : '';

  if (resolved && !failed) {
    return (
      <img
        src={resolved}
        alt={alt}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center text-slate-400">
      <Compass className="w-7 h-7" />
    </div>
  );
}

function getRealAverageRating(reviews) {
  if (!Array.isArray(reviews) || reviews.length === 0) return null;
  const ratings = reviews
    .map((r) => Number(r?.rating))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 5);
  if (ratings.length === 0) return null;
  const avg = ratings.reduce((sum, n) => sum + n, 0) / ratings.length;
  return avg.toFixed(1);
}

export default function FeaturedPackagesSection({ packages = [] }) {
  const items = Array.isArray(packages) ? packages.slice(0, MAX_PACKAGES) : [];
  const total = items.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [bgFailedMap, setBgFailedMap] = useState({});

  useEffect(() => {
    if (total > 0 && activeIndex >= total) {
      setActiveIndex(0);
    }
  }, [total, activeIndex]);

  const handleNext = useCallback(() => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const handlePrev = useCallback(() => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (total <= 1 || isPaused) return;
    const timer = setInterval(handleNext, AUTO_PLAY_MS);
    return () => clearInterval(timer);
  }, [total, isPaused, handleNext]);

  if (total === 0) return null;

  const active = items[activeIndex];
  const activeKey = active._id || active.slug || activeIndex;
  const activeBgSrc =
    active.featuredImage && !bgFailedMap[activeKey]
      ? resolveMediaUrl(active.featuredImage)
      : '';
  const activePrice = formatPackagePrice(
    active.startingPrice,
    active.currency,
    active.priceUnit
  );

  // Display up to 4 cards cleanly in the overlapping row (while capping total showcase at 5)
  const visibleCards = items.slice(0, 4);

  return (
    <section
      className="relative w-full bg-white overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Top Tour Packages Showcase"
    >
      <div className="relative w-full min-h-[72vh] lg:min-h-[86vh] bg-white flex flex-col lg:grid lg:grid-cols-12">
        {/* LEFT SIDE: Soft-edged Full-height Hero Image */}
        <div className="relative lg:col-span-6 h-[320px] sm:h-[400px] lg:h-full min-h-[320px] overflow-hidden bg-slate-100">
          <AnimatePresence mode="sync" initial={false}>
            <motion.div
              key={activeKey}
              initial={{ opacity: 0, scale: 1.06 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
              className="absolute inset-0"
            >
              {activeBgSrc ? (
                <img
                  src={activeBgSrc}
                  alt={active.title}
                  className="w-full h-full object-cover"
                  onError={() =>
                    setBgFailedMap((prev) => ({ ...prev, [activeKey]: true }))
                  }
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-teal-900 via-slate-800 to-slate-900 flex items-center justify-center text-white/30">
                  <Compass className="w-16 h-16" />
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Dreamy White Feathered Cloud Blend (matches video edge transition) */}
          <div className="hidden lg:block absolute inset-y-0 right-0 w-44 bg-gradient-to-r from-transparent via-white/75 to-white pointer-events-none" />
          <div className="hidden lg:block absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-white/70 to-transparent pointer-events-none" />
          <div className="hidden lg:block absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white/85 to-transparent pointer-events-none" />
          <div className="lg:hidden absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white to-transparent pointer-events-none" />
        </div>

        {/* RIGHT SIDE: Editorial Title + Overlapping White Package Cards + CTA */}
        <div className="relative lg:col-span-6 flex flex-col justify-center px-6 sm:px-10 lg:px-8 xl:px-12 py-10 lg:py-14 z-10 bg-white lg:bg-transparent">
          {/* Eyebrow + Title */}
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-brand-primary text-xs font-bold uppercase tracking-[0.2em] mb-3">
              <Compass className="w-3.5 h-3.5" />
              <span>Recommended Journeys</span>
            </div>

            <h2 className="text-3xl sm:text-4xl xl:text-5xl font-black uppercase tracking-tight leading-[1.02] text-slate-900">
              Top Five Tour Packages
            </h2>

            {/* Active Package Spotlight Meta & Description (strictly from CMS) */}
            <div className="mt-4 min-h-[76px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`copy-${activeKey}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.38, ease: EASE_EDITORIAL }}
                >
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm font-bold text-slate-800 mb-1.5">
                    <span>{active.title}</span>
                    {active.primaryDestination?.title && (
                      <span className="inline-flex items-center gap-1 text-brand-primary font-semibold">
                        <MapPin className="w-3.5 h-3.5" />
                        {active.primaryDestination.title}
                      </span>
                    )}
                    {activePrice && (
                      <span className="text-slate-900 font-extrabold">
                        {activePrice.amountText}
                      </span>
                    )}
                  </div>

                  {active.shortDescription && (
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-2 max-w-lg">
                      {active.shortDescription}
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Overlapping Horizontal White Card Row (up to 4 cards visible, pulls left over the image edge on desktop) */}
          <div className="mt-8 lg:-ml-28 xl:-ml-36 relative z-20">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {visibleCards.map((pkg, idx) => {
                const isCardActive = idx === activeIndex;
                const price = formatPackagePrice(
                  pkg.startingPrice,
                  pkg.currency,
                  pkg.priceUnit
                );
                const avgRating = getRealAverageRating(pkg.reviews);

                return (
                  <Link
                    key={pkg._id || pkg.slug || idx}
                    to={`/tour-packages/${pkg.slug}`}
                    onMouseEnter={() => {
                      setActiveIndex(idx);
                      setIsPaused(true);
                    }}
                    onFocus={() => {
                      setActiveIndex(idx);
                      setIsPaused(true);
                    }}
                    className={`group bg-white rounded-2xl p-2 shadow-lg hover:shadow-2xl border transition-all duration-300 flex flex-col ${
                      isCardActive
                        ? 'border-brand-primary ring-2 ring-brand-primary/20 -translate-y-1 shadow-xl'
                        : 'border-slate-100 hover:border-brand-secondary/60 hover:-translate-y-1'
                    }`}
                  >
                    <div className="relative aspect-[16/11] rounded-xl overflow-hidden bg-slate-100 mb-2.5">
                      <PackageThumb src={pkg.featuredImage} alt={pkg.title} />
                    </div>

                    <div className="px-1.5 pb-1 flex-1 flex flex-col">
                      <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 line-clamp-1 group-hover:text-brand-secondary transition-colors">
                        {pkg.title}
                      </h3>

                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 truncate">
                        {pkg.primaryDestination?.title && (
                          <span className="truncate">{pkg.primaryDestination.title}</span>
                        )}
                        {pkg.durationDays && (
                          <span className="shrink-0 inline-flex items-center gap-0.5">
                            <Clock className="w-3 h-3 text-brand-primary" />
                            {formatDuration(pkg.durationDays, pkg.durationNights)}
                          </span>
                        )}
                      </div>

                      <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                        {avgRating ? (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-slate-700">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {avgRating}
                          </span>
                        ) : pkg.difficulty ? (
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 truncate">
                            {pkg.difficulty}
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-brand-primary group-hover:text-brand-secondary transition-colors">
                            View
                          </span>
                        )}

                        {price && (
                          <span className="text-xs font-extrabold text-slate-900 shrink-0">
                            {price.amountText}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Bottom Action Bar: Primary CTA to Active Package Detail + Controls */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to={`/tour-packages/${active.slug}`}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-primary hover:bg-brand-secondary text-white text-sm font-bold shadow-md transition-all hover:-translate-y-0.5 group"
              >
                <span>View Package Details</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/tour-packages"
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full border border-slate-200 hover:border-brand-secondary text-slate-700 hover:text-brand-secondary text-xs sm:text-sm font-bold transition-colors"
              >
                <span>All Packages</span>
              </Link>
            </div>

            {total > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous tour package"
                  className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-700 hover:border-brand-secondary hover:text-brand-secondary flex items-center justify-center transition-colors shadow-xs"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums px-1">
                  {String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next tour package"
                  className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-700 hover:border-brand-secondary hover:text-brand-secondary flex items-center justify-center transition-colors shadow-xs"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
