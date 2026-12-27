import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Play,
  Plane,
  Car,
  Compass,
  Luggage,
  Camera,
  MapPin,
  Globe,
} from 'lucide-react';

function CloudShape({ className = '' }) {
  return (
    <svg
      viewBox="0 0 120 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M24 44h74c12.15 0 22-9.85 22-22 0-11.24-8.43-20.5-19.31-21.84C96.76-0.12 87.64 4.1 82.8 11.4c-3.13-2.12-6.9-3.4-10.97-3.4-10.22 0-18.63 7.77-19.65 17.72C49.68 24.64 46.9 24 44 24c-11.05 0-20 8.95-20 20Z"
        fill="currentColor"
      />
    </svg>
  );
}

function WaveLines({ className = '' }) {
  return (
    <svg
      viewBox="0 0 120 28"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M2 8c12-10 24 10 36 0s24 10 36 0 24 10 36 0"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M2 18c12-10 24 10 36 0s24 10 36 0 24 10 36 0"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
  );
}

export default function TravelCompanionBanner({
  destinationCount = 0,
  packageCount = 0,
}) {
  const hasCounts = destinationCount > 0 || packageCount > 0;
  const headingLine = hasCounts
    ? `${destinationCount} Destinations · ${packageCount} Tour Packages`
    : 'Thoughtfully Planned Journeys';

  return (
    <section
      className="relative w-full py-10 sm:py-14 bg-white overflow-x-clip"
      aria-label="Travel companion highlights"
    >
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Top Centered Callout above the banner (mirrors reference layout) */}
        <div className="text-center mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-brand-primary mb-1.5">
            <Compass className="w-4 h-4" />
            <span>Explore With Clarity</span>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            {headingLine}
          </p>
        </div>

        {/* Main Rounded Full-Width Brand Primary Banner */}
        <div className="relative rounded-3xl bg-brand-primary text-white shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)] px-6 sm:px-10 lg:px-14 py-10 sm:py-12 min-h-[220px] sm:min-h-[245px] flex flex-col lg:flex-row items-center justify-between gap-8 overflow-visible">
          {/* Subtle decorative wave patterns */}
          <WaveLines className="pointer-events-none absolute left-4 top-6 w-20 text-white/20" />
          <WaveLines className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-28 text-brand-secondary/35" />

          {/* Floating Car Doodle resting on top edge */}
          <motion.div
            animate={{ x: [0, 12, 0] }}
            transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }}
            className="hidden md:flex items-center justify-center w-11 h-11 rounded-2xl bg-white text-brand-primary shadow-md border border-slate-100 absolute -top-5 right-[29%] z-20"
            aria-hidden="true"
          >
            <Car className="w-5 h-5" />
          </motion.div>

          {/* Left Visual Pop-Out Card + Cloud + Play/Explore Button */}
          <div className="relative flex items-center shrink-0 z-10 lg:-mt-14">
            <div className="relative w-40 sm:w-48 h-36 sm:h-40 rounded-3xl bg-brand-secondary/90 shadow-xl flex flex-col items-center justify-center overflow-visible border-4 border-white/20">
              <div className="flex flex-col items-center gap-1.5 text-white">
                <Camera className="w-10 h-10 drop-shadow" />
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/95">
                  Photo Guides
                </span>
              </div>

              {/* Play / Explore Circle Button */}
              <Link
                to="/destinations"
                aria-label="Explore destinations"
                className="absolute -left-5 -bottom-4 w-12 h-12 rounded-full bg-white text-brand-primary hover:bg-amber-400 hover:text-white shadow-lg ring-4 ring-white/30 flex items-center justify-center transition-all hover:scale-110 z-30"
              >
                <Play className="w-5 h-5 fill-current ml-0.5" />
              </Link>

              {/* Soft Cloud graphic under left card */}
              <CloudShape className="pointer-events-none absolute -bottom-7 -right-6 w-28 sm:w-32 text-white/95 drop-shadow-md z-20" />
            </div>
          </div>

          {/* Center Copy + Animated Gliding Airplane */}
          <div className="relative z-10 text-center lg:text-left max-w-md flex-1">
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-snug text-white tracking-tight">
              Your travel companion that carries all the information
            </h2>
            <p className="mt-2.5 text-sm text-white/80 leading-relaxed">
              Day-by-day itineraries, destination insights, galleries, and direct enquiry support
              in one place.
            </p>

            {/* Animated Airplane gliding across dashed arc */}
            <div className="relative h-10 mt-3 overflow-hidden hidden sm:block" aria-hidden="true">
              <svg
                viewBox="0 0 360 32"
                fill="none"
                className="w-full h-full opacity-35"
              >
                <path
                  d="M0 24 C 90 2, 220 34, 360 10"
                  stroke="white"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                />
              </svg>
              <motion.div
                animate={{ x: [-20, 320], y: [8, -4, 4] }}
                transition={{ repeat: Infinity, duration: 6.5, ease: 'easeInOut' }}
                className="absolute left-0 top-1.5 text-white drop-shadow"
              >
                <Plane className="w-6 h-6 rotate-12" />
              </motion.div>
            </div>
          </div>

          {/* Right Pop-Out Travel Badge (Yellow Sun + Luggage/Globe Graphic) */}
          <div className="relative flex items-center justify-center shrink-0 z-10 lg:-mt-12">
            {/* Warm yellow sun circle accent matching reference image */}
            <div
              className="absolute -top-5 -left-4 w-20 h-20 rounded-full bg-amber-400/95 shadow-md"
              aria-hidden="true"
            />
            <CloudShape className="pointer-events-none absolute -left-16 bottom-3 w-20 text-white/90 hidden sm:block" />

            <Link
              to="/tour-packages"
              className="group relative w-44 sm:w-48 rounded-3xl bg-white/15 backdrop-blur-md border border-white/25 p-5 flex flex-col items-center text-center shadow-xl hover:bg-brand-secondary/80 transition-all hover:-translate-y-1"
            >
              <div className="w-14 h-14 rounded-2xl bg-white text-brand-primary flex items-center justify-center shadow-md mb-3 group-hover:scale-105 transition-transform">
                <Luggage className="w-8 h-8" />
              </div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-white">
                <Globe className="w-3.5 h-3.5" />
                <span>Ready to Go</span>
              </div>
              <div className="mt-1 text-[11px] font-medium text-white/85 flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                <span>Browse Tour Packages</span>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
