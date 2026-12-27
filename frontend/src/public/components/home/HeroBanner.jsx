import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { resolveMediaUrl } from '../../lib/api';
import { FadeUp, ScaleIn } from '../common/ScrollReveal';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Play,
  TrendingUp,
  Bot,
  Zap,
} from 'lucide-react';

export default function HeroBanner({ sliders = [], loading = false }) {
  // 1. Sort active sliders deterministically by configured order
  const activeSliders = useMemo(() => {
    if (!Array.isArray(sliders)) return [];
    return [...sliders]
      .filter((s) => s.status === 'active')
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  }, [sliders]);

  // Check for active video slide
  const videoSlide = useMemo(() => {
    return activeSliders.find(
      (s) => s.mediaType === 'video' && Boolean(s.mediaUrl)
    );
  }, [activeSliders]);

  // Check for image slides (when video is off/inactive)
  const imageSlides = useMemo(() => {
    return activeSliders.filter(
      (s) => s.mediaType === 'image' && Boolean(s.mediaUrl)
    );
  }, [activeSliders]);

  const isVideoMode = Boolean(videoSlide);
  const isImageSliderMode = !isVideoMode && imageSlides.length > 0;

  const [videoError, setVideoError] = useState(false);

  useEffect(() => {
    setVideoError(false);
  }, [videoSlide?.mediaUrl]);

  // Active slide index for image carousel - ALWAYS deterministically initialized to 0
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Keep index within range if slides count changes
  useEffect(() => {
    setCurrentSlideIndex(0);
  }, [imageSlides.length]);

  // Predictable Multi-Slide Interval with pause on hover
  useEffect(() => {
    if (!isImageSliderMode || imageSlides.length <= 1 || isPaused) return;

    const timer = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % imageSlides.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [isImageSliderMode, imageSlides.length, isPaused]);

  // =========================================================================
  // LOADING STATE: Prevent abrupt content flash on page refresh
  // =========================================================================
  if (loading && sliders.length === 0) {
    return (
      <section className="relative w-full h-[100vh] min-h-[680px] bg-slate-900 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 animate-pulse" />
        <div className="relative z-10 flex flex-col items-center gap-3 text-white/70">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs uppercase tracking-widest font-semibold">Loading Experience...</span>
        </div>
      </section>
    );
  }

  const activeSlide = isVideoMode
    ? videoSlide
    : isImageSliderMode
    ? imageSlides[currentSlideIndex] || imageSlides[0]
    : null;

  const handlePrevSlide = () => {
    if (imageSlides.length > 1) {
      setCurrentSlideIndex(
        (prev) => (prev - 1 + imageSlides.length) % imageSlides.length
      );
    }
  };

  const handleNextSlide = () => {
    if (imageSlides.length > 1) {
      setCurrentSlideIndex((prev) => (prev + 1) % imageSlides.length);
    }
  };

  // =========================================================================
  // CASE A: USER UPLOADED ACTIVE VIDEO SLIDE IN CMS
  // =========================================================================
  if (isVideoMode) {
    return (
      <section className="relative w-full overflow-hidden bg-slate-900">
        <div className="relative w-full min-h-[640px] sm:min-h-[700px] md:h-[100vh] py-32 sm:py-36 md:py-0 flex items-center justify-center">
          <div className="absolute inset-0 z-0 overflow-hidden">
            {!videoError ? (
              <video
                key={videoSlide.mediaUrl}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
                onError={() => setVideoError(true)}
              >
                {videoSlide.mobileMediaUrl && (
                  <source
                    src={resolveMediaUrl(videoSlide.mobileMediaUrl)}
                    media="(max-width: 767px)"
                    type="video/mp4"
                  />
                )}
                <source
                  src={resolveMediaUrl(videoSlide.mediaUrl)}
                  type="video/mp4"
                />
              </video>
            ) : (
              <div className="absolute inset-0 bg-gradient-to-tr from-[#070D1F] via-[#0A192F] to-[#0F172A]">
                <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[700px] bg-gradient-to-tr from-indigo-600/20 via-cyan-500/20 to-purple-600/15 rounded-full blur-[140px]" />
                <div className="absolute inset-0 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px]" />
              </div>
            )}
            <div className="absolute inset-0 bg-black/35 backdrop-blur-[0.5px]" />
            {/* Soft white smoke fade at bottom edge for seamless floating search bar */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 sm:h-44 lg:h-52 bg-gradient-to-t from-white via-white/70 to-transparent z-[2]" />
          </div>

          {activeSlide && (
            <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-14 text-center text-white flex flex-col items-center">
              {activeSlide.badge && (
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-cyan-300 text-xs sm:text-sm font-bold tracking-wider uppercase mb-5 shadow-sm">
                  <Sparkles className="w-4 h-4 text-cyan-300" />
                  <span>{activeSlide.badge}</span>
                </div>
              )}
              {activeSlide.title && (
                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight mb-4 drop-shadow-md text-white max-w-4xl">
                  {activeSlide.title}
                </h1>
              )}
              {activeSlide.subtitle && (
                <p className="text-sm sm:text-lg lg:text-xl text-slate-200 max-w-3xl mb-8 leading-relaxed font-normal drop-shadow">
                  {activeSlide.subtitle}
                </p>
              )}
              {activeSlide.ctaText && (
                <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
                  <Link
                    to={activeSlide.ctaLink || '/destinations'}
                    className="bg-brand-primary hover:bg-brand-secondary text-white font-bold px-7 py-3.5 rounded-full shadow-lg flex items-center gap-2 text-sm sm:text-base transition-all hover:scale-105 active:scale-95"
                  >
                    <span>{activeSlide.ctaText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  {activeSlide.ctaSecondaryText && (
                    <Link
                      to={activeSlide.ctaSecondaryLink || '/contact'}
                      className="bg-white/15 hover:bg-white hover:text-slate-900 text-white font-bold px-7 py-3.5 rounded-full backdrop-blur-md border border-white/30 text-sm sm:text-base transition-all hover:scale-105 active:scale-95 shadow-md"
                    >
                      {activeSlide.ctaSecondaryText}
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    );
  }

  // =========================================================================
  // CASE B: USER UPLOADED ACTIVE IMAGE SLIDES IN CMS
  // =========================================================================
  if (isImageSliderMode) {
    return (
      <section
        className="relative w-full overflow-hidden bg-slate-900"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div className="relative w-full min-h-[640px] sm:min-h-[700px] md:h-[100vh] py-32 sm:py-36 md:py-0 flex items-center justify-center">
          <div className="absolute inset-0 z-0 overflow-hidden">
            {imageSlides.map((slide, idx) => (
              <div
                key={slide._id || idx}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                  idx === currentSlideIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
                }`}
              >
                <img
                  src={resolveMediaUrl(slide.mediaUrl)}
                  alt={slide.title || 'Hero Banner'}
                  className="w-full h-full object-cover transform scale-105 transition-transform duration-1000 ease-out"
                />
                <div className="absolute inset-0 bg-black/40" />
              </div>
            ))}
            {/* Soft white smoke fade at bottom edge for seamless floating search bar */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 sm:h-44 lg:h-52 bg-gradient-to-t from-white via-white/70 to-transparent z-[11]" />

            {imageSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  className="absolute left-3 sm:left-4 bottom-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/20 hover:bg-white text-white hover:text-slate-900 backdrop-blur-md flex items-center justify-center transition-all shadow-lg"
                  aria-label="Previous Slide"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  className="absolute right-3 sm:right-4 bottom-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/20 hover:bg-white text-white hover:text-slate-900 backdrop-blur-md flex items-center justify-center transition-all shadow-lg"
                  aria-label="Next Slide"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
                  {imageSlides.map((_, dotIdx) => (
                    <button
                      key={dotIdx}
                      type="button"
                      onClick={() => setCurrentSlideIndex(dotIdx)}
                      className={`h-2 rounded-full transition-all ${
                        dotIdx === currentSlideIndex
                          ? 'w-6 bg-white'
                          : 'w-2 bg-white/40 hover:bg-white/70'
                      }`}
                      aria-label={`Go to slide ${dotIdx + 1}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {activeSlide && (
            <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-14 text-center text-white flex flex-col items-center">
              {activeSlide.badge && (
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-cyan-300 text-xs sm:text-sm font-bold tracking-wider uppercase mb-5 shadow-sm">
                  <Sparkles className="w-4 h-4 text-cyan-300" />
                  <span>{activeSlide.badge}</span>
                </div>
              )}
              {activeSlide.title && (
                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight mb-4 drop-shadow-md text-white max-w-4xl">
                  {activeSlide.title}
                </h1>
              )}
              {activeSlide.subtitle && (
                <p className="text-sm sm:text-lg lg:text-xl text-slate-200 max-w-3xl mb-8 leading-relaxed font-normal drop-shadow">
                  {activeSlide.subtitle}
                </p>
              )}
              {activeSlide.ctaText && (
                <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
                  <Link
                    to={activeSlide.ctaLink || '/destinations'}
                    className="bg-brand-primary hover:bg-brand-secondary text-white font-bold px-7 py-3.5 rounded-full shadow-lg flex items-center gap-2 text-sm sm:text-base transition-all hover:scale-105 active:scale-95"
                  >
                    <span>{activeSlide.ctaText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    );
  }

  // CASE C: CLEAN TRAVEL HERO FALLBACK (when no active CMS sliders exist)
  return (
    <section className="relative w-full min-h-[72vh] pt-36 pb-24 bg-gradient-to-br from-slate-900 via-brand-primary to-slate-950 text-white flex items-center overflow-hidden">
      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <FadeUp delay={0.05}>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
            Discover Destinations &amp; Thoughtfully Planned Journeys
          </h1>
        </FadeUp>
        <FadeUp delay={0.12}>
          <p className="text-base sm:text-lg text-white/85 max-w-2xl mx-auto leading-relaxed">
            Browse curated tour packages, explore destination guides, and send an enquiry to plan your next trip.
          </p>
        </FadeUp>
        <FadeUp delay={0.2}>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/destinations"
              className="px-7 py-3.5 rounded-full bg-white text-brand-primary hover:bg-brand-secondary hover:text-white font-bold text-sm shadow-lg transition-colors inline-flex items-center gap-2"
            >
              <span>Explore Destinations</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/tour-packages"
              className="px-7 py-3.5 rounded-full border border-white/40 text-white hover:bg-brand-secondary hover:border-brand-secondary font-bold text-sm transition-colors"
            >
              Browse Tour Packages
            </Link>
          </div>
        </FadeUp>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white via-white/70 to-transparent" />
    </section>
  );
}
