import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Handshake } from 'lucide-react';
import { resolveMediaUrl } from '../../lib/api';

function isSafeExternalUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

function PartnerLogoCard({ partner, onFail }) {
  const logoSrc = resolveMediaUrl(partner.logo);
  const href = isSafeExternalUrl(partner.websiteUrl) ? partner.websiteUrl.trim() : null;

  const content = (
    <div className="group flex items-center justify-center h-20 sm:h-24 px-6 sm:px-8 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md hover:border-brand-secondary transition-all duration-300 shrink-0 min-w-[160px] sm:min-w-[190px]">
      <img
        src={logoSrc}
        alt={partner.altText || partner.name || 'Partner logo'}
        title={partner.name}
        loading="lazy"
        onError={() => onFail(partner._id || partner.logo)}
        className="max-h-10 sm:max-h-12 max-w-[130px] sm:max-w-[150px] w-auto h-auto object-contain grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"
      />
    </div>
  );

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Visit ${partner.name || 'partner website'}`}
        className="focus:outline-none focus:ring-2 focus:ring-teal-500 rounded-2xl"
      >
        {content}
      </a>
    );
  }

  return content;
}

export default function PartnersMarquee({ partners = [] }) {
  const [failedKeys, setFailedKeys] = useState({});
  const [isPaused, setIsPaused] = useState(false);

  const validPartners = useMemo(() => {
    if (!Array.isArray(partners)) return [];
    return partners
      .filter((p) => p && p.logo && (!p.status || p.status === 'active'))
      .filter((p) => !failedKeys[p._id || p.logo])
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  }, [partners, failedKeys]);

  const handleFail = (key) => {
    setFailedKeys((prev) => ({ ...prev, [key]: true }));
  };

  // Strictly show only when active partners exist in Admin CMS
  if (validPartners.length === 0) return null;

  const shouldMarquee = validPartners.length >= 3;
  // Duplicate array smoothly for seamless infinite scrolling marquee
  const trackItems = shouldMarquee
    ? [...validPartners, ...validPartners, ...validPartners, ...validPartners]
    : validPartners;

  const durationSeconds = Math.max(18, validPartners.length * 4.5);

  return (
    <section
      className="relative w-full py-12 sm:py-16 bg-gradient-to-b from-slate-50/90 via-white to-slate-50/70 border-y border-slate-100 overflow-hidden"
      aria-label="Our Partners"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-bold uppercase tracking-[0.18em] mb-2.5">
          <Handshake className="w-3.5 h-3.5" />
          <span>Trusted Partners</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Our Travel &amp; Hospitality Partners
        </h2>
      </div>

      {shouldMarquee ? (
        <div
          className="relative w-full overflow-hidden"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Soft edge fade masks */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-32 bg-gradient-to-r from-white via-white/80 to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-32 bg-gradient-to-l from-white via-white/80 to-transparent z-10" />

          <motion.div
            className="flex items-center gap-5 sm:gap-6 w-max py-2"
            animate={isPaused ? undefined : { x: ['0%', '-50%'] }}
            transition={{
              repeat: Infinity,
              repeatType: 'loop',
              duration: durationSeconds,
              ease: 'linear',
            }}
          >
            {trackItems.map((partner, idx) => (
              <PartnerLogoCard
                key={`${partner._id || partner.logo}-${idx}`}
                partner={partner}
                onFail={handleFail}
              />
            ))}
          </motion.div>
        </div>
      ) : (
        <div className="max-w-4xl mx-auto px-4 flex flex-wrap items-center justify-center gap-6">
          {validPartners.map((partner, idx) => (
            <PartnerLogoCard
              key={partner._id || partner.logo || idx}
              partner={partner}
              onFail={handleFail}
            />
          ))}
        </div>
      )}
    </section>
  );
}
