import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ChevronRight,
  MapPin,
  Sparkles,
  CheckCircle2,
  PhoneCall,
} from 'lucide-react';
import { resolveMediaUrl } from '../../lib/api';

function DestinationThumb({ src, alt, country }) {
  const [failed, setFailed] = useState(false);
  const resolved = src ? resolveMediaUrl(src) : '';

  return (
    <div className="relative aspect-[16/10] rounded-lg overflow-hidden mb-2.5 bg-gradient-to-br from-teal-900 via-teal-700 to-slate-800">
      {resolved && !failed ? (
        <img
          src={resolved}
          alt={alt}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-white/70">
          <MapPin className="w-6 h-6" />
        </div>
      )}
      {country && (
        <span className="absolute top-2 left-2 bg-brand-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">
          {country}
        </span>
      )}
    </div>
  );
}

export default function DestinationMegaMenu({
  isOpen,
  destinations = [],
  onClose,
  onNavigate,
  onMouseEnter,
  onMouseLeave,
}) {
  const [activeCountry, setActiveCountry] = useState('All');
  const handleClose = onClose || onNavigate;

  const countries = useMemo(() => {
    const unique = new Set();
    destinations.forEach((d) => {
      const value = (d?.country || '').trim();
      if (value) unique.add(value);
    });
    return ['All', ...Array.from(unique).sort((a, b) => a.localeCompare(b))];
  }, [destinations]);

  const filteredDestinations = useMemo(() => {
    if (activeCountry === 'All') return destinations;
    return destinations.filter(
      (d) => (d?.country || '').trim().toLowerCase() === activeCountry.toLowerCase()
    );
  }, [destinations, activeCountry]);

  const showFilterColumn = countries.length > 2;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="hidden lg:block absolute top-full left-0 right-0 w-full bg-white text-slate-900 shadow-2xl border-t border-slate-100 z-50 rounded-b-2xl overflow-hidden"
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
          role="region"
          aria-label="Destinations mega menu"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8">
            {/* Mega Menu Top Header Bar */}
            <div className="flex items-center justify-between pb-5 mb-6 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-secondary animate-pulse" />
                <h3 className="font-extrabold text-slate-900 text-sm tracking-wider uppercase">
                  Explore Destinations &amp; Regions
                </h3>
                <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                  {destinations.length}{' '}
                  {destinations.length === 1 ? 'Published Destination' : 'Published Destinations'}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <Link
                  to="/destinations"
                  onClick={handleClose}
                  className="text-xs font-bold text-brand-primary hover:text-brand-secondary flex items-center gap-1.5 transition-colors group"
                >
                  <span>View All Destinations</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>

            {/* Main Mega Menu Layout: Country Filter Tabs + Destination Grid + CTA Card */}
            <div className="grid grid-cols-12 gap-8">
              {showFilterColumn && (
                <div className="col-span-12 md:col-span-3 lg:col-span-2 space-y-1 pr-2 border-r border-slate-100">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Countries
                  </div>
                  {countries.map((country) => {
                    const isSelected = activeCountry === country;
                    return (
                      <button
                        key={country}
                        type="button"
                        onClick={() => setActiveCountry(country)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-all ${
                          isSelected
                            ? 'bg-brand-primary/10 text-brand-primary font-bold shadow-xs'
                            : 'text-slate-600 hover:text-brand-secondary hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{country}</span>
                        {isSelected && <ChevronRight className="w-3.5 h-3.5 flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Middle Grid: Dynamic Destination Cards */}
              <div
                className={`col-span-12 ${
                  showFilterColumn ? 'md:col-span-6 lg:col-span-7' : 'md:col-span-8 lg:col-span-9'
                }`}
              >
                {filteredDestinations.length === 0 ? (
                  <div className="h-full min-h-[220px] flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center">
                    <MapPin className="w-7 h-7 text-slate-300 mb-2" />
                    <p className="text-sm font-semibold text-slate-700">
                      No published destinations found.
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Check back soon or browse our full destinations catalog.
                    </p>
                    <Link
                      to="/destinations"
                      onClick={handleClose}
                      className="inline-flex items-center gap-1.5 mt-4 text-xs font-bold text-brand-primary hover:text-brand-secondary hover:underline"
                    >
                      <span>Browse Destinations</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[380px] overflow-y-auto pr-1">
                    {filteredDestinations.slice(0, 9).map((dest, index) => (
                      <Link
                        key={dest._id || dest.slug || index}
                        to={`/destinations/${dest.slug}`}
                        onClick={handleClose}
                        className="group p-3 rounded-xl border border-slate-100 bg-white hover:bg-slate-50 hover:border-slate-200 hover:shadow-md transition-all duration-200 flex flex-col"
                      >
                        <DestinationThumb
                          src={dest.featuredImage}
                          alt={dest.title}
                          country={dest.country}
                        />

                        <h4 className="font-bold text-slate-900 text-xs line-clamp-1 group-hover:text-brand-secondary transition-colors">
                          {dest.title}
                        </h4>

                        {dest.shortDescription && (
                          <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-snug">
                            {dest.shortDescription}
                          </p>
                        )}

                        <div className="mt-auto pt-2 flex items-center text-[10px] font-bold text-brand-primary group-hover:text-brand-secondary transition-colors">
                          <span>Explore Destination</span>
                          <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Travel Planning Advisory Card */}
              <div
                className={`col-span-12 ${
                  showFilterColumn ? 'md:col-span-3 lg:col-span-3' : 'md:col-span-4 lg:col-span-3'
                }`}
              >
                <div className="h-full rounded-2xl p-5 text-white flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-br from-brand-primary via-brand-primary to-slate-900">
                  <div className="absolute -right-12 -top-12 w-36 h-36 rounded-full blur-2xl opacity-35 pointer-events-none bg-brand-secondary" />

                  <div className="relative z-10">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mb-3 text-white bg-white/15">
                      <Sparkles className="w-3 h-3" />
                      <span>Travel Planning</span>
                    </div>

                    <h4 className="font-extrabold text-base leading-snug text-white mb-2">
                      Need a Custom Itinerary?
                    </h4>

                    <p className="text-xs text-teal-100 leading-relaxed mb-4">
                      Share your preferred destinations, pace, and dates to plan a journey tailored
                      to your group.
                    </p>

                    <div className="space-y-1.5 text-[11px] text-teal-100 mb-5">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                        <span>Custom Day-by-Day Itineraries</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                        <span>Direct Enquiry Support</span>
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10 pt-2 border-t border-white/15">
                    <Link
                      to="/contact"
                      onClick={handleClose}
                      className="w-full py-2.5 px-4 rounded-xl bg-brand-secondary hover:opacity-90 transition-all text-xs font-bold flex items-center justify-center gap-2 shadow-md text-white text-center"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>Plan a Custom Trip</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
