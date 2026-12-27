import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Bookmark,
  Calendar,
} from 'lucide-react';
import { resolveMediaUrl } from '../../lib/api';

const AUTO_PLAY_MS = 3000;
const EASE_CINEMATIC = [0.22, 1, 0.36, 1];

function padNumber(n) {
  return String(n).padStart(2, '0');
}

function CardImage({ src, alt }) {
  const [failed, setFailed] = useState(false);
  const resolved = src ? resolveMediaUrl(src) : '';

  if (resolved && !failed) {
    return (
      <img
        src={resolved}
        alt={alt}
        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-teal-900 via-teal-700 to-slate-900 flex items-center justify-center text-white/50">
      <MapPin className="w-9 h-9" />
    </div>
  );
}

export default function DestinationCarousel({ destinations = [], loading = false }) {
  const items = Array.isArray(destinations) ? destinations : [];
  const total = items.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [bgFailedMap, setBgFailedMap] = useState({});

  // Keep activeIndex in bounds when data changes
  useEffect(() => {
    if (total > 0 && activeIndex >= total) {
      setActiveIndex(0);
    }
  }, [total, activeIndex]);

  const handleNext = useCallback(() => {
    if (total <= 1) return;
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const handlePrev = useCallback(() => {
    if (total <= 1) return;
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const handleSelect = (targetIndex) => {
    if (targetIndex === activeIndex || total <= 1) return;
    setDirection(targetIndex > activeIndex ? 1 : -1);
    setActiveIndex(targetIndex);
  };

  // Auto-advance with pause on hover
  useEffect(() => {
    if (total <= 1 || isPaused) return;
    const timer = setInterval(handleNext, AUTO_PLAY_MS);
    return () => clearInterval(timer);
  }, [total, isPaused, handleNext]);

  if (loading) {
    return (
      <section className="relative w-full min-h-[580px] lg:min-h-[660px] bg-slate-900 overflow-hidden flex items-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="h-4 w-32 bg-white/15 rounded animate-pulse" />
              <div className="h-14 w-3/4 bg-white/20 rounded-lg animate-pulse" />
              <div className="h-4 w-full bg-white/10 rounded animate-pulse" />
              <div className="h-4 w-2/3 bg-white/10 rounded animate-pulse" />
              <div className="h-11 w-36 bg-white/20 rounded-xl animate-pulse mt-4" />
            </div>
            <div className="lg:col-span-7 flex gap-5 overflow-hidden">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="shrink-0 w-[210px] sm:w-[230px] h-[300px] sm:h-[340px] rounded-2xl bg-white/10 animate-pulse"
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (total === 0) {
    return (
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="max-w-xl mx-auto p-10 rounded-3xl border border-dashed border-slate-200 bg-slate-50">
            <Compass className="w-8 h-8 text-teal-600 mx-auto mb-3" />
            <h2 className="text-2xl font-bold text-slate-900">Featured Destinations</h2>
            <p className="text-sm text-slate-600 mt-2">
              Published destinations will appear here once added in the Admin CMS.
            </p>
            <Link
              to="/destinations"
              className="inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 rounded-full bg-teal-700 text-white text-xs font-bold hover:bg-teal-800"
            >
              Browse Destinations <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const active = items[activeIndex];
  const activeKey = active._id || active.slug || activeIndex;
  const activeBgSrc =
    active.featuredImage && !bgFailedMap[activeKey]
      ? resolveMediaUrl(active.featuredImage)
      : '';

  // Queue of upcoming cards to display on the right (excluding active when multiple exist)
  const queueCount = total > 1 ? Math.min(total - 1, 4) : 1;
  const queueItems = Array.from({ length: queueCount }, (_, offset) => {
    const idx = total > 1 ? (activeIndex + 1 + offset) % total : 0;
    return { dest: items[idx], idx, offset };
  });

  // Up to 5 indicator dots for the left vertical timeline
  const timelineCount = Math.min(total, 6);

  return (
    <section
      className="relative w-full min-h-[600px] sm:min-h-[640px] lg:min-h-[700px] bg-slate-950 text-white overflow-hidden flex flex-col justify-between"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Featured Destinations Showcase"
    >
      {/* Full-bleed Animated Background Image */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <AnimatePresence mode="sync" initial={false}>
          <motion.div
            key={activeKey}
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.6, ease: EASE_CINEMATIC }}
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
              <div className="w-full h-full bg-gradient-to-br from-teal-950 via-slate-900 to-teal-900" />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Cinematic dark gradient scrims for razor-sharp contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/50 to-slate-950/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/40" />
      </div>

      {/* Top Subtle Section Label */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12 flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-bold uppercase tracking-[0.18em] text-white/90">
          <Compass className="w-3.5 h-3.5 text-cyan-300" />
          <span>Featured Destinations</span>
        </div>

        <Link
          to="/destinations"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-white/85 hover:text-brand-secondary transition-colors group"
        >
          <span>View All Destinations</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {/* Main Showcase Content: Left Vertical Timeline + Active Info | Right Card Stack */}
      <div className="relative z-10 w-full flex-1 flex items-center py-10 sm:py-12">
        <div className="max-w-7xl mx-auto w-full pl-4 sm:pl-6 lg:pl-8 pr-4 sm:pr-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
            {/* Left Side: Vertical Timeline Rail + Masked Animated Spotlight */}
            <div className="lg:col-span-5 flex items-center gap-5 sm:gap-7">
              {/* Vertical Progress Rail */}
              {total > 1 && (
                <div className="hidden sm:flex flex-col items-center self-stretch justify-center py-2 shrink-0">
                  <div className="relative w-px h-44 bg-white/25 flex flex-col justify-between items-center">
                    {Array.from({ length: timelineCount }, (_, idx) => {
                      const isDotActive = activeIndex % timelineCount === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelect(idx)}
                          aria-label={`Go to destination ${idx + 1}`}
                          className={`rounded-full transition-all duration-300 cursor-pointer ${
                            isDotActive
                              ? 'w-3 h-3 bg-white ring-4 ring-white/25'
                              : 'w-1.5 h-1.5 bg-white/50 hover:bg-white/90'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Active Destination Text Content */}
              <div className="min-w-0 flex-1 pr-2 lg:pr-6">
                {/* Country / Region Micro Label (CMS only) */}
                {(active.region || active.country) && (
                  <div className="overflow-hidden h-6 mb-2">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={`meta-${activeKey}`}
                        initial={{ y: direction > 0 ? 18 : -18, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: direction > 0 ? -18 : 18, opacity: 0 }}
                        transition={{ duration: 0.35, ease: EASE_CINEMATIC }}
                        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{[active.region, active.country].filter(Boolean).join(', ')}</span>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                )}

                {/* Large Masked Vertical Rolling Title */}
                <div className="overflow-hidden py-1">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.h2
                      key={`title-${activeKey}`}
                      initial={{ y: direction > 0 ? 72 : -72, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: direction > 0 ? -72 : 72, opacity: 0 }}
                      transition={{ duration: 0.42, ease: EASE_CINEMATIC }}
                      className="text-4xl sm:text-5xl xl:text-6xl font-black uppercase tracking-tight leading-[0.98] text-white drop-shadow-md"
                    >
                      {active.title}
                    </motion.h2>
                  </AnimatePresence>
                </div>

                {/* Short Description (CMS only) */}
                {active.shortDescription && (
                  <div className="overflow-hidden mt-4 min-h-[48px]">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.p
                        key={`desc-${activeKey}`}
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -16, opacity: 0 }}
                        transition={{ duration: 0.35, delay: 0.05, ease: EASE_CINEMATIC }}
                        className="text-sm sm:text-base text-white/85 leading-relaxed line-clamp-3 max-w-md"
                      >
                        {active.shortDescription}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                )}

                {/* Optional Best Season Pill */}
                {active.bestSeason && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-white/75">
                    <Calendar className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Best season: {active.bestSeason}</span>
                  </div>
                )}

                {/* Explore CTA Button */}
                <motion.div
                  key={`cta-${activeKey}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.14, ease: EASE_CINEMATIC }}
                  className="mt-7"
                >
                  <Link
                    to={`/destinations/${active.slug}`}
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-brand-primary hover:bg-brand-secondary text-white text-sm font-bold shadow-lg transition-all duration-200 hover:-translate-y-0.5 group"
                  >
                    <span>Explore</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </motion.div>
              </div>
            </div>

            {/* Right Side: Horizontal Sliding Portrait Card Stack (peeks off right edge on desktop) */}
            <div className="lg:col-span-7 overflow-hidden lg:pr-0">
              <div className="flex items-end gap-4 sm:gap-5 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 no-scrollbar">
                <AnimatePresence mode="popLayout" initial={false}>
                  {queueItems.map(({ dest, idx, offset }) => {
                    const cardKey = dest._id || dest.slug || idx;
                    const isFirstCard = offset === 0;
                    return (
                      <motion.div
                        key={cardKey}
                        layout
                        initial={{ opacity: 0, x: 90, scale: 0.92 }}
                        animate={{
                          opacity: offset >= 3 ? 0.55 : 1,
                          x: 0,
                          scale: isFirstCard ? 1 : 0.94,
                        }}
                        exit={{ opacity: 0, x: -70, scale: 0.9 }}
                        transition={{
                          duration: 0.45,
                          ease: EASE_CINEMATIC,
                          layout: { duration: 0.45, ease: EASE_CINEMATIC },
                        }}
                        className="shrink-0 flex flex-col w-[200px] sm:w-[225px] lg:w-[235px]"
                      >
                        {/* Label above card (CMS only) */}
                        <div className="mb-2.5 px-1">
                          <div className="text-xs sm:text-sm font-bold text-white truncate drop-shadow-sm">
                            {dest.title}
                          </div>
                          {(dest.country || dest.region) && (
                            <div className="text-[11px] font-medium text-white/70 truncate">
                              {dest.country || dest.region}
                            </div>
                          )}
                        </div>

                        {/* Portrait Card — opens destination detail page */}
                        <Link
                          to={`/destinations/${dest.slug}`}
                          className={`group relative block rounded-2xl overflow-hidden shadow-2xl border border-white/15 cursor-pointer bg-slate-800 transition-all duration-500 ${
                            isFirstCard
                              ? 'h-[280px] sm:h-[320px] lg:h-[350px] ring-2 ring-white/30'
                              : 'h-[245px] sm:h-[285px] lg:h-[310px]'
                          }`}
                          aria-label={`View ${dest.title} details`}
                        >
                          <CardImage src={dest.featuredImage} alt={dest.title} />

                          {/* Subtle bottom gradient inside card */}
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent pointer-events-none" />

                          {/* Top-right circular indicator badge */}
                          <span
                            aria-hidden="true"
                            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-md group-hover:bg-brand-secondary group-hover:text-white transition-colors"
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </span>

                          {/* Subtle bottom caption from CMS fields only */}
                          {(dest.region || dest.country) && (
                            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] font-semibold text-white/95 opacity-90 group-hover:opacity-100">
                              <span className="truncate">{dest.region || dest.country}</span>
                              <ArrowRight className="w-3.5 h-3.5 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                            </div>
                          )}
                        </Link>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Controls Bar: Prev / Next in center + Zero-padded Counter on right */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-8 sm:pb-10 flex items-center justify-between gap-4">
        {/* Left subtle auto-play progress bar */}
        <div className="hidden sm:flex items-center gap-3 w-36">
          <div className="h-[2px] w-full bg-white/20 rounded-full overflow-hidden">
            {total > 1 && (
              <motion.div
                key={`prog-${activeKey}-${isPaused}`}
                initial={{ width: '0%' }}
                animate={{ width: isPaused ? '30%' : '100%' }}
                transition={{
                  duration: isPaused ? 0.3 : AUTO_PLAY_MS / 1000,
                  ease: 'linear',
                }}
                className="h-full bg-white rounded-full"
              />
            )}
          </div>
        </div>

        {/* Center Prev / Next Arrows */}
        {total > 1 ? (
          <div className="flex items-center gap-3 mx-auto sm:mx-0">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous destination"
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white flex items-center justify-center hover:bg-brand-secondary hover:border-brand-secondary hover:text-white transition-all duration-200 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next destination"
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white flex items-center justify-center hover:bg-brand-secondary hover:border-brand-secondary hover:text-white transition-all duration-200 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div />
        )}

        {/* Right Zero-padded Counter (01 / 05) */}
        <div className="flex items-center gap-2 font-mono text-xs sm:text-sm tracking-wider text-white/90 tabular-nums">
          <span className="font-bold text-white text-base sm:text-lg">
            {padNumber(activeIndex + 1)}
          </span>
          <span className="text-white/40">/</span>
          <span className="text-white/60">{padNumber(total)}</span>
        </div>
      </div>
    </section>
  );
}
