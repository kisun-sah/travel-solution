import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Clock,
  Users,
  Mountain,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  MessageCircle,
  Star,
  Calendar,
  Sparkles,
  Image as ImageIcon,
  X,
  Compass,
  Utensils,
  BedDouble,
} from 'lucide-react';
import { getPackageBySlug, resolveMediaUrl } from '../lib/api';
import { useCms } from '../context/CmsContext';
import {
  formatDuration,
  formatPackagePrice,
  formatGroupSize,
  buildWhatsAppEnquiryUrl,
  buildTouristTripJsonLd,
} from '../utils/packageHelpers';
import SEOHead from '../components/layout/SEOHead';

function computeRealReviewStats(reviews) {
  if (!Array.isArray(reviews) || reviews.length === 0) return null;
  const ratings = reviews
    .map((r) => Number(r?.rating))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 5);
  if (ratings.length === 0) return null;
  const avg = ratings.reduce((sum, n) => sum + n, 0) / ratings.length;
  return { average: avg.toFixed(1), count: ratings.length };
}

function LightboxModal({ images, index, onClose, onPrev, onNext }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, onPrev, onNext]);

  const current = images[index];
  if (!current) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Image gallery lightbox"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close gallery"
          className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPrev();
              }}
              aria-label="Previous image"
              className="absolute left-4 sm:left-6 w-11 h-11 rounded-full bg-white/15 hover:bg-brand-secondary text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNext();
              }}
              aria-label="Next image"
              className="absolute right-4 sm:right-6 w-11 h-11 rounded-full bg-white/15 hover:bg-brand-secondary text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}

        <div
          className="max-w-5xl w-full flex flex-col items-center gap-3"
          onClick={(e) => e.stopPropagation()}
        >
          <img
            src={current.src}
            alt={current.alt}
            className="max-h-[80vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl"
          />
          <div className="flex items-center gap-3 text-xs sm:text-sm text-white/85">
            {current.caption && <span>{current.caption}</span>}
            <span className="font-mono text-white/60">
              {index + 1} / {images.length}
            </span>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

export default function PackageDetailPage() {
  const { slug } = useParams();
  const { settings } = useCms();
  const [pkg, setPkg] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openDay, setOpenDay] = useState(0);
  const [openFaq, setOpenFaq] = useState(null);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getPackageBySlug(slug);
        if (!cancelled) {
          setPkg(res?.data || null);
          setRelated(Array.isArray(res?.relatedPackages) ? res.relatedPackages : []);
          setOpenDay(0);
          setOpenFaq(null);
          setLightboxIdx(null);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Tour package not found.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const galleryImages = useMemo(() => {
    if (!pkg) return [];
    const list = [];
    const seen = new Set();
    const push = (rawUrl, alt, caption) => {
      if (!rawUrl) return;
      const src = resolveMediaUrl(rawUrl);
      if (!src || seen.has(src)) return;
      seen.add(src);
      list.push({ src, alt: alt || pkg.title, caption: caption || '' });
    };
    push(pkg.featuredImage, pkg.title, '');
    if (Array.isArray(pkg.gallery)) {
      [...pkg.gallery]
        .sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0))
        .forEach((g) => push(g?.url, g?.altText || pkg.title, g?.caption || ''));
    }
    return list;
  }, [pkg]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center pt-28">
        <div className="w-10 h-10 border-4 border-slate-200 border-t-brand-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !pkg) {
    return (
      <div className="pt-36 pb-24 max-w-2xl mx-auto px-4 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Tour Package Not Found</h1>
        <p className="text-slate-600 mt-2">{error || 'This package may be unpublished.'}</p>
        <Link
          to="/tour-packages"
          className="inline-flex items-center gap-2 mt-6 px-6 py-2.5 rounded-full bg-brand-primary hover:bg-brand-secondary text-white text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Tour Packages
        </Link>
      </div>
    );
  }

  const price = formatPackagePrice(pkg.startingPrice, pkg.currency, pkg.priceUnit);
  const groupText = formatGroupSize(pkg.groupSize);
  const reviewStats = computeRealReviewStats(pkg.reviews);
  const whatsappUrl = buildWhatsAppEnquiryUrl(settings?.contactPhone, {
    packageTitle: pkg.title,
    siteName: settings?.siteName,
  });
  const tripJsonLd = buildTouristTripJsonLd(pkg, {
    canonicalUrl: typeof window !== 'undefined' ? window.location.href : '',
    siteName: settings?.siteName,
  });

  const hasOverview = Boolean(pkg.shortDescription || pkg.fullDescription);
  const hasHighlights = Array.isArray(pkg.highlights) && pkg.highlights.length > 0;
  const hasIncluded =
    (Array.isArray(pkg.inclusions) && pkg.inclusions.length > 0) ||
    (Array.isArray(pkg.exclusions) && pkg.exclusions.length > 0);
  const hasItinerary = Array.isArray(pkg.itinerary) && pkg.itinerary.length > 0;
  const hasGallery = galleryImages.length > 1;
  const hasReviews = Array.isArray(pkg.reviews) && pkg.reviews.length > 0;
  const hasFaqs = Array.isArray(pkg.faqs) && pkg.faqs.length > 0;

  const anchorTabs = [
    hasOverview && { id: 'overview', label: 'Overview' },
    hasIncluded && { id: 'included', label: "What's Included" },
    hasItinerary && { id: 'itinerary', label: 'Itinerary' },
    hasGallery && { id: 'gallery', label: 'Gallery' },
    hasReviews && { id: 'reviews', label: 'Reviews' },
    hasFaqs && { id: 'faqs', label: 'FAQs' },
  ].filter(Boolean);

  return (
    <div className="pt-0 pb-0 bg-white min-h-screen">
      <SEOHead
        title={pkg.seo?.title || `${pkg.title} — Tour Package`}
        description={pkg.seo?.metaDescription || pkg.shortDescription}
        image={pkg.seo?.ogImage || pkg.featuredImage}
      />
      {tripJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(tripJsonLd) }}
        />
      )}

      {/* Full-bleed Edge-to-Edge Cover Image */}
      <div className="relative w-full h-[52vh] sm:h-[58vh] lg:h-[62vh] min-h-[380px] max-h-[620px] bg-slate-900 overflow-hidden">
        {galleryImages[0] ? (
          <button
            type="button"
            onClick={() => setLightboxIdx(0)}
            className="group relative w-full h-full block cursor-pointer focus:outline-none"
            aria-label={`View cover photo for ${pkg.title}`}
          >
            <img
              src={galleryImages[0].src}
              alt={galleryImages[0].alt || pkg.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-transparent to-slate-950/70" />
          </button>
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900" />
        )}

        <div className="absolute inset-x-0 bottom-5 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 pointer-events-none">
          <Link
            to="/tour-packages"
            className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-brand-secondary hover:text-white text-slate-900 text-xs font-bold shadow-sm transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Tour Packages</span>
          </Link>
          {galleryImages.length > 0 && (
            <button
              type="button"
              onClick={() => setLightboxIdx(0)}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-brand-primary hover:text-white text-slate-900 text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>
                {galleryImages.length} {galleryImages.length === 1 ? 'Photo' : 'Photos'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Highlighted Feature / Gallery Strip (up to 5 images) */}
      {galleryImages.length > 1 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
            {galleryImages.slice(1, 6).map((img, i) => {
              const realIdx = i + 1;
              const remaining = galleryImages.length - 6;
              const showMore = i === 4 && remaining > 0;
              return (
                <button
                  key={`${img.src}-strip-${i}`}
                  type="button"
                  onClick={() => setLightboxIdx(realIdx)}
                  className="group relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-primary"
                >
                  <img
                    src={img.src}
                    alt={img.alt}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {showMore && (
                    <span className="absolute inset-0 bg-slate-950/55 flex items-center justify-center text-white text-xs font-extrabold">
                      +{remaining} more
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sticky Section Quick-Links Bar */}
      {anchorTabs.length > 1 && (
        <div className="sticky top-16 sm:top-20 z-30 mt-6 bg-white/95 backdrop-blur-md border-y border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 overflow-x-auto py-3 no-scrollbar">
            {anchorTabs.map((tab) => (
              <a
                key={tab.id}
                href={`#${tab.id}`}
                className="shrink-0 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-slate-700 hover:text-brand-secondary hover:bg-slate-100 transition-colors"
              >
                {tab.label}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Main 2-Column Editorial Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-8 space-y-12">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 mb-3">
              {pkg.category && (
                <span className="px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary font-bold">
                  {pkg.category}
                </span>
              )}
              {pkg.primaryDestination?.title && (
                <Link
                  to={`/destinations/${pkg.primaryDestination.slug}`}
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-brand-secondary transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-brand-primary" />
                  <span>{pkg.primaryDestination.title}</span>
                </Link>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-[1.08]">
              {pkg.title}
            </h1>

            {pkg.shortDescription && (
              <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
                {pkg.shortDescription}
              </p>
            )}

            <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-5">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Duration
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {formatDuration(pkg.durationDays, pkg.durationNights)}
                  </div>
                </div>
              </div>

              {groupText && (
                <div className="flex items-start gap-3">
                  <Users className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Group Size
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">{groupText}</div>
                  </div>
                </div>
              )}

              {pkg.difficulty && (
                <div className="flex items-start gap-3">
                  <Mountain className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Physical Rating
                    </div>
                    <div className="text-sm font-bold text-slate-900 capitalize mt-0.5">
                      {pkg.difficulty}
                    </div>
                  </div>
                </div>
              )}

              {pkg.departureInfo && (
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Departures
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {pkg.departureInfo}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Trip Overview */}
          {pkg.fullDescription && (
            <section id="overview" className="scroll-mt-36 pt-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-4 tracking-tight">
                Trip Overview
              </h2>
              <div
                className="prose prose-slate max-w-none prose-headings:font-bold prose-a:text-brand-primary hover:prose-a:text-brand-secondary"
                dangerouslySetInnerHTML={{ __html: pkg.fullDescription }}
              />
            </section>
          )}

          {/* Highlights */}
          {hasHighlights && (
            <section className="pt-2">
              <h2 className="text-2xl font-extrabold text-slate-900 mb-5 flex items-center gap-2 tracking-tight">
                <Sparkles className="w-5 h-5 text-brand-primary" />
                <span>Trip Highlights</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pkg.highlights.map((h, i) => (
                  <div
                    key={i}
                    className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70"
                  >
                    <div className="font-bold text-slate-900 text-sm sm:text-base">{h.title}</div>
                    {h.description && (
                      <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                        {h.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {hasIncluded && (
            <section id="included" className="scroll-mt-36 border-t border-slate-200 pt-10">
              {pkg.inclusions?.length > 0 && (
                <div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6 tracking-tight">
                    What&apos;s Included
                  </h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                    {pkg.inclusions.map((inc, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-slate-700">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {pkg.exclusions?.length > 0 && (
                <div
                  className={pkg.inclusions?.length > 0 ? 'mt-10 pt-8 border-t border-slate-100' : ''}
                >
                  <h3 className="text-xl font-extrabold text-slate-900 mb-5">What&apos;s Excluded</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                    {pkg.exclusions.map((exc, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                        <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                        <span>{exc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {hasItinerary && (
            <section id="itinerary" className="scroll-mt-36 border-t border-slate-200 pt-10">
              <div className="flex items-center justify-between gap-4 mb-6">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Itinerary
                </h2>
                <button
                  type="button"
                  onClick={() => setOpenDay(openDay === -2 ? 0 : -2)}
                  className="text-xs font-bold text-brand-primary hover:text-brand-secondary transition-colors cursor-pointer"
                >
                  {openDay === -2 ? 'Collapse All' : 'Expand All'}
                </button>
              </div>

              <div className="relative pl-6 border-l border-slate-200 space-y-6">
                {pkg.itinerary.map((day, idx) => {
                  const isOpen = openDay === -2 || openDay === idx;
                  return (
                    <div key={idx} className="relative">
                      <span
                        className={`absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full border-2 transition-colors ${isOpen
                          ? 'bg-brand-primary border-brand-primary ring-4 ring-brand-primary/15'
                          : 'bg-white border-slate-300'
                          }`}
                      />

                      <button
                        type="button"
                        onClick={() => setOpenDay(isOpen ? -1 : idx)}
                        className="w-full text-left flex items-start justify-between gap-4 group cursor-pointer"
                      >
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-primary">
                            Day {day.dayNumber}
                          </span>
                          <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-brand-secondary transition-colors mt-0.5">
                            {day.title}
                          </h3>
                        </div>
                        <ChevronDown
                          className={`w-5 h-5 text-slate-400 shrink-0 mt-1 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-primary' : ''
                            }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden"
                          >
                            <div className="pt-3 pb-2 space-y-3 text-sm text-slate-600 leading-relaxed">
                              {day.description && (
                                <div
                                  className="prose prose-sm prose-slate max-w-none"
                                  dangerouslySetInnerHTML={{ __html: day.description }}
                                />
                              )}
                              {(day.meals || day.accommodation) && (
                                <div className="flex flex-wrap gap-4 pt-2 text-xs font-medium text-slate-500">
                                  {day.meals && (
                                    <span className="inline-flex items-center gap-1.5">
                                      <Utensils className="w-3.5 h-3.5 text-brand-primary" />
                                      <span>Meals: {day.meals}</span>
                                    </span>
                                  )}
                                  {day.accommodation && (
                                    <span className="inline-flex items-center gap-1.5">
                                      <BedDouble className="w-3.5 h-3.5 text-brand-primary" />
                                      <span>Stay: {day.accommodation}</span>
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {hasGallery && (
            <section id="gallery" className="scroll-mt-36 border-t border-slate-200 pt-10">
              <div className="flex items-center justify-between gap-4 mb-6">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Photo Gallery
                </h2>
                {galleryImages.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(0)}
                    className="text-xs font-bold text-brand-primary hover:text-brand-secondary transition-colors cursor-pointer"
                  >
                    View all {galleryImages.length} photos
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {galleryImages.slice(0, 5).map((img, i) => {
                  const extra = galleryImages.length - 5;
                  const showMore = i === 4 && extra > 0;
                  return (
                    <button
                      key={`${img.src}-grid-${i}`}
                      type="button"
                      onClick={() => setLightboxIdx(i)}
                      className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 cursor-pointer"
                    >
                      <img
                        src={img.src}
                        alt={img.alt}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {showMore ? (
                        <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center text-white text-xs font-extrabold">
                          +{extra} more
                        </div>
                      ) : (
                        img.caption && (
                          <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-slate-950/75 to-transparent text-[11px] font-medium text-white text-left line-clamp-1">
                            {img.caption}
                          </div>
                        )
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {hasReviews && (
            <section id="reviews" className="scroll-mt-36 border-t border-slate-200 pt-10">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Traveler Reviews
                </h2>
                {reviewStats && (
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{reviewStats.average}</span>
                    <span className="text-slate-500 font-normal">
                      ({reviewStats.count} {reviewStats.count === 1 ? 'review' : 'reviews'})
                    </span>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pkg.reviews.map((r, i) => (
                  <div
                    key={i}
                    className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2.5"
                  >
                    {r.rating > 0 && (
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: Math.min(5, Math.max(1, Number(r.rating))) }).map(
                          (_, s) => (
                            <Star key={s} className="w-3.5 h-3.5 fill-current" />
                          )
                        )}
                      </div>
                    )}
                    <p className="text-sm text-slate-700 leading-relaxed">&ldquo;{r.quote}&rdquo;</p>
                    <div className="text-xs font-bold text-slate-900">{r.travelerName}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {hasFaqs && (
            <section id="faqs" className="scroll-mt-36 border-t border-slate-200 pt-10">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6 tracking-tight">
                Frequently Asked Questions
              </h2>
              <div className="divide-y divide-slate-200 border-y border-slate-200">
                {pkg.faqs.map((f, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={idx} className="py-4">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between gap-4 text-left font-bold text-slate-900 hover:text-brand-secondary transition-colors cursor-pointer"
                      >
                        <span className="text-sm sm:text-base">{f.question}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-primary' : ''
                            }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-3 text-sm text-slate-600 leading-relaxed">{f.answer}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-36">
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-[0_18px_50px_-18px_rgba(15,23,42,0.16)] space-y-5">
            {pkg.featured && (
              <span className="inline-block px-2.5 py-1 rounded-md bg-slate-900 text-white text-[10px] font-extrabold uppercase tracking-wider">
                Top Pick
              </span>
            )}

            <div>
              <div className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {formatDuration(pkg.durationDays, pkg.durationNights)}
              </div>
              {pkg.primaryDestination?.title && (
                <div className="text-sm font-medium text-slate-600 mt-0.5">
                  {pkg.primaryDestination.title}
                </div>
              )}
            </div>

            {price ? (
              <div>
                <div className="text-4xl font-black text-slate-900 tracking-tight">
                  {price.amountText}
                </div>
                <div className="text-xs font-medium text-slate-500 mt-1">{price.unitLabel}</div>
              </div>
            ) : (
              <div>
                <div className="text-xs uppercase font-bold text-slate-400">Pricing</div>
                <div className="text-xl font-bold text-slate-900 mt-1">Quote on enquiry</div>
              </div>
            )}

            {reviewStats && (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <div className="flex items-center text-amber-400">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <Star key={s} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                <span>
                  {reviewStats.average} ({reviewStats.count} reviews)
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-100 text-center">
              <div className="p-2.5 rounded-xl bg-slate-50">
                <Clock className="w-4 h-4 text-brand-primary mx-auto mb-1" />
                <div className="text-[11px] font-bold text-slate-900">
                  {pkg.durationDays ? `${pkg.durationDays} Days` : 'Flexible'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50">
                <Users className="w-4 h-4 text-brand-primary mx-auto mb-1" />
                <div className="text-[11px] font-bold text-slate-900 truncate">
                  {groupText || 'Custom'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50">
                <Mountain className="w-4 h-4 text-brand-primary mx-auto mb-1" />
                <div className="text-[11px] font-bold text-slate-900 capitalize truncate">
                  {pkg.difficulty || 'All'}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <Link
                to={`/contact?package=${encodeURIComponent(pkg.slug)}`}
                className="w-full py-3.5 rounded-full bg-brand-primary hover:bg-brand-secondary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                <span>{pkg.enquiryCtaLabel || 'Enquire Now'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Enquire on WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="w-full bg-[#F8FAFC] border-t border-slate-100 py-14 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-8 tracking-tight">
              Recommended for you
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((r) => {
                const rPrice = formatPackagePrice(r.startingPrice, r.currency, r.priceUnit);
                const rThumb = r.featuredImage ? resolveMediaUrl(r.featuredImage) : '';
                return (
                  <Link
                    key={r._id || r.slug}
                    to={`/tour-packages/${r.slug}`}
                    className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:shadow-xl transition-all flex flex-col"
                  >
                    <div className="relative h-52 bg-slate-100 overflow-hidden">
                      {rThumb ? (
                        <img
                          src={rThumb}
                          alt={r.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <Compass className="w-10 h-10" />
                        </div>
                      )}
                      {r.category && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-brand-primary text-white text-[10px] font-bold uppercase tracking-wide shadow-sm">
                          {r.category}
                        </span>
                      )}
                    </div>

                    <div className="p-5 flex-1 flex flex-col">
                      <h3 className="text-lg font-bold text-slate-900 group-hover:text-brand-secondary transition-colors">
                        {r.title}
                      </h3>
                      <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-brand-primary" />
                          {formatDuration(r.durationDays, r.durationNights)}
                        </span>
                        {r.primaryDestination?.title && (
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="w-3.5 h-3.5 text-brand-primary" />
                            {r.primaryDestination.title}
                          </span>
                        )}
                      </div>
                      <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-100">
                        <div className="text-lg font-black text-slate-900">
                          {rPrice ? rPrice.amountText : 'Quote on enquiry'}
                        </div>
                        <span className="text-xs font-bold text-brand-primary group-hover:text-brand-secondary inline-flex items-center gap-1 transition-colors">
                          View <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {lightboxIdx !== null && (
        <LightboxModal
          images={galleryImages}
          index={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
          onPrev={() =>
            setLightboxIdx((prev) => (prev - 1 + galleryImages.length) % galleryImages.length)
          }
          onNext={() => setLightboxIdx((prev) => (prev + 1) % galleryImages.length)}
        />
      )}
    </div>
  );
}
