import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Calendar,
  CloudSun,
  Info,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Clock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  X,
  Compass,
  ExternalLink,
} from 'lucide-react';
import { getDestinationBySlug, getDestinations, resolveMediaUrl } from '../lib/api';
import { formatDuration, formatPackagePrice } from '../utils/packageHelpers';
import SEOHead from '../components/layout/SEOHead';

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
        aria-label="Destination gallery lightbox"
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

export default function DestinationDetailPage() {
  const { slug } = useParams();
  const [destination, setDestination] = useState(null);
  const [relatedPackages, setRelatedPackages] = useState([]);
  const [relatedDestinations, setRelatedDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openFaq, setOpenFaq] = useState(null);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        setDestination(null);
        setRelatedPackages([]);
        setOpenFaq(null);
        setLightboxIdx(null);

        const [detailRes, listRes] = await Promise.allSettled([
          getDestinationBySlug(slug),
          getDestinations({ limit: 8 }),
        ]);

        if (cancelled) return;

        if (detailRes.status === 'fulfilled') {
          setDestination(detailRes.value?.data || null);
          setRelatedPackages(
            Array.isArray(detailRes.value?.relatedPackages) ? detailRes.value.relatedPackages : []
          );
        } else {
          setError(detailRes.reason?.message || 'Destination not found.');
        }

        if (listRes.status === 'fulfilled' && Array.isArray(listRes.value?.data)) {
          setRelatedDestinations(
            listRes.value.data.filter((d) => d?.slug && d.slug !== slug).slice(0, 5)
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const galleryImages = useMemo(() => {
    if (!destination) return [];
    const list = [];
    const seen = new Set();
    const push = (rawUrl, alt, caption) => {
      if (!rawUrl) return;
      const src = resolveMediaUrl(rawUrl);
      if (!src || seen.has(src)) return;
      seen.add(src);
      list.push({ src, alt: alt || destination.title, caption: caption || '' });
    };
    push(destination.featuredImage, destination.title, '');
    if (Array.isArray(destination.gallery)) {
      [...destination.gallery]
        .sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0))
        .forEach((g) => push(g?.url, g?.altText || destination.title, g?.caption || ''));
    }
    return list;
  }, [destination]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center pt-28">
        <div className="w-10 h-10 border-4 border-slate-200 border-t-brand-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !destination) {
    return (
      <div className="pt-36 pb-24 max-w-2xl mx-auto px-4 text-center">
        <MapPin className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h1 className="text-2xl font-bold text-slate-900">Destination Not Found</h1>
        <p className="text-slate-600 mt-2">{error || 'This destination may be unpublished.'}</p>
        <Link
          to="/destinations"
          className="inline-flex items-center gap-2 mt-6 px-6 py-2.5 rounded-full bg-brand-primary hover:bg-brand-secondary text-white text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Destinations
        </Link>
      </div>
    );
  }

  const locationLabel = [destination.city, destination.region, destination.country]
    .filter(Boolean)
    .join(', ');
  const hasOverview = Boolean(destination.content);
  const hasHighlights = Array.isArray(destination.highlights) && destination.highlights.length > 0;
  const hasGallery = galleryImages.length > 1;
  const hasTravelInfo = Boolean(
    destination.bestSeason || destination.climateNotes || destination.travelTips
  );
  const hasFaqs = Array.isArray(destination.faqs) && destination.faqs.length > 0;
  const hasPackages = relatedPackages.length > 0;

  const anchorTabs = [
    hasOverview && { id: 'overview', label: 'Overview' },
    hasHighlights && { id: 'highlights', label: 'Highlights' },
    hasGallery && { id: 'gallery', label: 'Gallery' },
    hasTravelInfo && { id: 'travel-info', label: 'Travel Info' },
    hasPackages && { id: 'packages', label: 'Tour Packages' },
    hasFaqs && { id: 'faqs', label: 'FAQs' },
  ].filter(Boolean);

  return (
    <div className="pt-0 pb-16 bg-white min-h-screen">
      <SEOHead
        title={destination.seo?.title || `${destination.title} — Travel Guide`}
        description={destination.seo?.metaDescription || destination.shortDescription}
        image={destination.seo?.ogImage || destination.featuredImage}
      />

      {/* Full-bleed Edge-to-Edge Cover Hero */}
      <div className="relative w-full h-[50vh] sm:h-[56vh] lg:h-[60vh] min-h-[360px] max-h-[580px] bg-slate-900 overflow-hidden">
        {galleryImages[0] ? (
          <button
            type="button"
            onClick={() => setLightboxIdx(0)}
            className="group relative w-full h-full block cursor-pointer focus:outline-none"
            aria-label={`View cover photo for ${destination.title}`}
          >
            <img
              src={galleryImages[0].src}
              alt={galleryImages[0].alt}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-slate-950/20 to-slate-950/80" />
          </button>
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-800 via-brand-primary/40 to-slate-900" />
        )}

        <div className="absolute inset-x-0 bottom-8 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pointer-events-none">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
            <Link
              to="/destinations"
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-brand-secondary hover:text-white text-slate-900 text-xs font-bold shadow-sm transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Destinations</span>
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

          {locationLabel && (
            <div className="inline-flex items-center gap-1.5 text-brand-secondary text-xs sm:text-sm font-bold uppercase tracking-wider mb-1.5">
              <MapPin className="w-4 h-4" />
              <span>{locationLabel}</span>
            </div>
          )}

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight drop-shadow-sm">
            {destination.title}
          </h1>

          {destination.shortDescription && (
            <p className="mt-2.5 text-sm sm:text-base lg:text-lg text-white/90 max-w-3xl leading-relaxed">
              {destination.shortDescription}
            </p>
          )}
        </div>
      </div>

      {/* Sticky Section Quick-Links Bar */}
      {anchorTabs.length > 1 && (
        <div className="sticky top-16 sm:top-20 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex items-center gap-2 overflow-x-auto py-3 no-scrollbar">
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

      {/* Main ~82% Left Detail Content / ~18% Right Related Destinations Sidebar */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-12 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px] xl:grid-cols-[minmax(0,1fr)_310px] gap-10 lg:gap-12 items-start">
        {/* LEFT COLUMN (~80-85% width): Overview, Highlights, Gallery, Travel Info, Packages, FAQs */}
        <div className="min-w-0 space-y-12">
          {/* Quick Info Strip */}
          {hasTravelInfo && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {destination.bestSeason && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      Best Season
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {destination.bestSeason}
                    </div>
                  </div>
                </div>
              )}

              {locationLabel && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      Location
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">{locationLabel}</div>
                  </div>
                </div>
              )}

              {destination.mapUrl && /^https?:\/\//i.test(destination.mapUrl) && (
                <a
                  href={destination.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-2xl bg-slate-50 hover:bg-brand-primary/5 border border-slate-200/70 hover:border-brand-secondary transition-colors flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      Map
                    </div>
                    <div className="text-sm font-bold text-brand-primary mt-0.5">
                      Open Location Map
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-brand-primary shrink-0" />
                </a>
              )}
            </div>
          )}

          {/* Overview */}
          {hasOverview && (
            <section id="overview" className="scroll-mt-36">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-4 tracking-tight">
                Overview
              </h2>
              <div
                className="prose prose-slate max-w-none prose-headings:font-bold prose-a:text-brand-primary hover:prose-a:text-brand-secondary"
                dangerouslySetInnerHTML={{ __html: destination.content }}
              />
            </section>
          )}

          {/* Highlights */}
          {hasHighlights && (
            <section id="highlights" className="scroll-mt-36 border-t border-slate-200 pt-10">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6 flex items-center gap-2 tracking-tight">
                <Sparkles className="w-5 h-5 text-brand-primary" />
                <span>Highlights</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {destination.highlights.map((h, i) => (
                  <div
                    key={i}
                    className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70"
                  >
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">{h.title}</h3>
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

          {/* Gallery (up to 5 tiles + lightbox) */}
          {hasGallery && (
            <section id="gallery" className="scroll-mt-36 border-t border-slate-200 pt-10">
              <div className="flex items-center justify-between gap-4 mb-6">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Gallery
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
                      key={`${img.src}-${i}`}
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

          {/* Practical Travel Info */}
          {(destination.climateNotes || destination.travelTips) && (
            <section id="travel-info" className="scroll-mt-36 border-t border-slate-200 pt-10">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6 tracking-tight">
                Practical Travel Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {destination.climateNotes && (
                  <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70 flex gap-3.5">
                    <CloudSun className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-1">
                        Climate Notes
                      </h3>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {destination.climateNotes}
                      </p>
                    </div>
                  </div>
                )}

                {destination.travelTips && (
                  <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70 flex gap-3.5">
                    <Info className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-1">
                        Travel Tips
                      </h3>
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {destination.travelTips}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Related Tour Packages in this Destination */}
          {hasPackages && (
            <section id="packages" className="scroll-mt-36 border-t border-slate-200 pt-10">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6 tracking-tight">
                Tour Packages in {destination.title}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {relatedPackages.map((pkg) => {
                  const price = formatPackagePrice(
                    pkg.startingPrice,
                    pkg.currency,
                    pkg.priceUnit
                  );
                  return (
                    <Link
                      key={pkg._id || pkg.slug}
                      to={`/tour-packages/${pkg.slug}`}
                      className="group bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-xl transition-all overflow-hidden flex flex-col"
                    >
                      <div className="h-44 bg-slate-100 overflow-hidden">
                        {pkg.featuredImage ? (
                          <img
                            src={resolveMediaUrl(pkg.featuredImage)}
                            alt={pkg.title}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-300">
                            <Compass className="w-8 h-8" />
                          </div>
                        )}
                      </div>
                      <div className="p-5 flex-1 flex flex-col">
                        <div className="text-xs font-semibold text-brand-primary flex items-center gap-1.5 mb-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{formatDuration(pkg.durationDays, pkg.durationNights)}</span>
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-brand-secondary transition-colors">
                          {pkg.title}
                        </h3>
                        <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                          {price ? (
                            <div className="text-sm font-extrabold text-slate-900">
                              From {price.amountText}{' '}
                              <span className="text-xs font-normal text-slate-500">
                                {price.unitLabel}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-slate-500">
                              Quote on enquiry
                            </span>
                          )}
                          <ArrowRight className="w-4 h-4 text-brand-primary group-hover:text-brand-secondary group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* FAQs Accordion */}
          {hasFaqs && (
            <section id="faqs" className="scroll-mt-36 border-t border-slate-200 pt-10">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6 tracking-tight">
                Frequently Asked Questions
              </h2>
              <div className="divide-y divide-slate-200 border-y border-slate-200">
                {destination.faqs.map((f, idx) => {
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
                          className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-brand-primary' : ''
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

        {/* RIGHT SIDEBAR (~18-20%): Related Destinations Showcase + Enquiry Card */}
        <aside className="lg:sticky lg:top-36 space-y-6">
          {relatedDestinations.length > 0 && (
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                  Related Destinations
                </h2>
                <Link
                  to="/destinations"
                  className="text-[11px] font-bold text-brand-primary hover:text-brand-secondary transition-colors"
                >
                  View all
                </Link>
              </div>

              <div className="space-y-3">
                {relatedDestinations.map((rel) => {
                  const relThumb = rel.featuredImage ? resolveMediaUrl(rel.featuredImage) : '';
                  return (
                    <Link
                      key={rel._id || rel.slug}
                      to={`/destinations/${rel.slug}`}
                      className="group flex items-center gap-3 p-2 rounded-xl bg-white border border-slate-100 hover:border-brand-secondary hover:shadow-md transition-all"
                    >
                      <div className="w-16 h-14 rounded-lg overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center">
                        {relThumb ? (
                          <img
                            src={relThumb}
                            alt={rel.title}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <MapPin className="w-5 h-5 text-slate-300" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-slate-900 truncate group-hover:text-brand-secondary transition-colors">
                          {rel.title}
                        </div>
                        {(rel.country || rel.region) && (
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {rel.country || rel.region}
                          </div>
                        )}
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-brand-primary group-hover:text-brand-secondary shrink-0 transition-colors" />
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Plan a Trip CTA Card */}
          <div className="bg-brand-primary text-white rounded-2xl p-6 shadow-md">
            <h3 className="text-lg font-extrabold">Plan a Trip Here</h3>
            <p className="text-xs sm:text-sm text-white/85 mt-2 leading-relaxed">
              Share your preferred travel dates and group size for tailored itinerary options.
            </p>
            <Link
              to="/contact"
              className="mt-4 inline-flex items-center justify-center gap-2 w-full py-3 rounded-full bg-white text-brand-primary hover:bg-brand-secondary hover:text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <span>Contact Us</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </aside>
      </div>

      {/* Lightbox Modal */}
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
