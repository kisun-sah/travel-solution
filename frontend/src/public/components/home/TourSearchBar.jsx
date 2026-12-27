import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  MapPin,
  Compass,
  Clock,
  ArrowRight,
  X,
  ChevronDown,
} from 'lucide-react';
import { getPackages, resolveMediaUrl } from '../../lib/api';
import { formatDuration, formatPackagePrice } from '../../utils/packageHelpers';

function stripHtml(html) {
  if (!html || typeof html !== 'string') return '';
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export default function TourSearchBar({ destinations = [] }) {
  const navigate = useNavigate();
  const wrapperRef = useRef(null);

  const [allPackages, setAllPackages] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedDestination, setSelectedDestination] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Load published CMS packages for instant suggestions
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getPackages({ limit: 50 });
        if (!cancelled && Array.isArray(res?.data)) {
          setAllPackages(res.data);
        }
      } catch {
        /* non-blocking */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Close suggestions when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowSuggestions(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Extract unique destinations strictly from CMS data
  const destinationOptions = useMemo(() => {
    const map = new Map();
    destinations.forEach((d) => {
      if (d?.slug && d?.title) {
        map.set(d.slug, { slug: d.slug, title: d.title });
      }
    });
    allPackages.forEach((p) => {
      const pd = p?.primaryDestination;
      if (pd?.slug && pd?.title && !map.has(pd.slug)) {
        map.set(pd.slug, { slug: pd.slug, title: pd.title });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.title.localeCompare(b.title));
  }, [destinations, allPackages]);

  // Extract unique categories strictly from CMS packages
  const categoryOptions = useMemo(() => {
    const set = new Set();
    allPackages.forEach((p) => {
      const cat = (p?.category || '').trim();
      if (cat) set.add(cat);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allPackages]);

  // Live filtered suggestions matching heading, destination, category, and description
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allPackages
      .filter((pkg) => {
        if (selectedDestination) {
          const pdSlug = pkg.primaryDestination?.slug || '';
          const addSlugs = Array.isArray(pkg.additionalDestinations)
            ? pkg.additionalDestinations.map((d) => d?.slug).filter(Boolean)
            : [];
          if (pdSlug !== selectedDestination && !addSlugs.includes(selectedDestination)) {
            return false;
          }
        }
        if (selectedCategory) {
          if ((pkg.category || '').trim().toLowerCase() !== selectedCategory.toLowerCase()) {
            return false;
          }
        }
        if (!q) return true;

        const haystack = [
          pkg.title,
          pkg.category,
          pkg.primaryDestination?.title,
          pkg.primaryDestination?.country,
          pkg.primaryDestination?.region,
          pkg.shortDescription,
          stripHtml(pkg.fullDescription),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        return haystack.includes(q);
      })
      .slice(0, 6);
  }, [allPackages, query, selectedDestination, selectedCategory]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    const params = new URLSearchParams();
    if (query.trim()) params.set('search', query.trim());
    if (selectedDestination) params.set('destination', selectedDestination);
    if (selectedCategory) params.set('category', selectedCategory);
    const qs = params.toString();
    navigate(qs ? `/tour-packages?${qs}` : '/tour-packages');
  };

  const handlePickPackage = (slug) => {
    setShowSuggestions(false);
    navigate(`/tour-packages/${slug}`);
  };

  return (
    <section
      ref={wrapperRef}
      className="relative z-30 w-full bg-transparent pointer-events-none pb-8 sm:pb-12"
      aria-label="Search Tour Packages"
    >
      {/* Floating half-overlapping search card straddling Hero smoke & white section below */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 sm:-mt-28 lg:-mt-32 relative pointer-events-auto">
        {/* Top-left attached tab (matches reference image) */}
        <div className="inline-flex items-center gap-2 bg-white px-5 py-2.5 rounded-t-xl border border-b-0 border-slate-100/80 shadow-[0_-10px_24px_-12px_rgba(15,23,42,0.18)]">
          <Compass className="w-4 h-4 text-brand-primary" />
          <span className="text-xs sm:text-sm font-extrabold text-slate-900 tracking-tight">
            Find Your Journey
          </span>
        </div>

        {/* Main Segmented White Search Bar */}
        <form
          onSubmit={handleSubmit}
          className="relative bg-white rounded-b-2xl rounded-tr-2xl shadow-[0_26px_65px_-14px_rgba(15,23,42,0.22)] border border-slate-100/90"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch divide-y md:divide-y-0 md:divide-x divide-slate-200/90">
            {/* Search Input (Heading, Destination & Description) */}
            <div className="relative md:col-span-5 flex items-center px-4 sm:px-5 py-3.5 sm:py-4">
              <Search className="w-4 h-4 text-brand-primary shrink-0 mr-3" />
              <input
                type="text"
                value={query}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Search tour package, destination, or description..."
                aria-label="Search tour packages"
                autoComplete="off"
                className="w-full text-sm text-slate-800 placeholder:text-slate-400 bg-transparent focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setShowSuggestions(true);
                  }}
                  aria-label="Clear search"
                  className="ml-2 p-1 rounded-full text-slate-400 hover:text-brand-secondary hover:bg-slate-100 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Destination Dropdown */}
            <div className="relative md:col-span-3 flex items-center px-4 sm:px-5 py-3.5 sm:py-4">
              <MapPin className="w-4 h-4 text-brand-primary shrink-0 mr-2.5 pointer-events-none" />
              <select
                value={selectedDestination}
                onChange={(e) => {
                  setSelectedDestination(e.target.value);
                  setShowSuggestions(true);
                }}
                aria-label="Filter by destination"
                className="w-full appearance-none bg-transparent text-sm font-medium text-slate-700 pr-6 focus:outline-none cursor-pointer truncate"
              >
                <option value="">All Destinations</option>
                {destinationOptions.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 pointer-events-none" />
            </div>

            {/* Category Dropdown */}
            <div className="relative md:col-span-2 flex items-center px-4 sm:px-5 py-3.5 sm:py-4">
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setShowSuggestions(true);
                }}
                aria-label="Filter by category"
                className="w-full appearance-none bg-transparent text-sm font-medium text-slate-700 pr-6 focus:outline-none cursor-pointer truncate"
              >
                <option value="">All Categories</option>
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 pointer-events-none" />
            </div>

            {/* Submit CTA Button */}
            <div className="md:col-span-2 p-2.5 sm:p-3 flex items-center justify-center">
              <button
                type="submit"
                className="w-full h-full min-h-[46px] px-5 py-3 rounded-xl bg-brand-primary hover:bg-brand-secondary text-white text-xs sm:text-[13px] font-extrabold uppercase tracking-wider shadow-md transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Search</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Live Suggestions Dropdown */}
          <AnimatePresence>
            {showSuggestions && (query.trim() || selectedDestination || selectedCategory) && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.18 }}
                className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden z-50"
                role="listbox"
                aria-label="Suggested tour packages"
              >
                {suggestions.length === 0 ? (
                  <div className="px-5 py-6 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      No matching tour packages found.
                    </p>
                    <button
                      type="submit"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-primary hover:text-brand-secondary transition-colors"
                    >
                      Browse all tour packages <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
                    {suggestions.map((pkg) => {
                      const price = formatPackagePrice(
                        pkg.startingPrice,
                        pkg.currency,
                        pkg.priceUnit
                      );
                      const thumb = pkg.featuredImage
                        ? resolveMediaUrl(pkg.featuredImage)
                        : '';
                      return (
                        <button
                          key={pkg._id || pkg.slug}
                          type="button"
                          onClick={() => handlePickPackage(pkg.slug)}
                          className="w-full text-left px-4 sm:px-5 py-3 hover:bg-slate-50 transition-colors flex items-center gap-3.5 group cursor-pointer"
                          role="option"
                        >
                          <div className="w-14 h-11 rounded-lg overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={pkg.title}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <Compass className="w-5 h-5 text-slate-400" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold text-slate-900 truncate group-hover:text-brand-secondary transition-colors">
                              {pkg.title}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                              {pkg.primaryDestination?.title && (
                                <span className="inline-flex items-center gap-1 text-brand-primary font-medium">
                                  <MapPin className="w-3 h-3" />
                                  {pkg.primaryDestination.title}
                                </span>
                              )}
                              {pkg.durationDays && (
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {formatDuration(pkg.durationDays, pkg.durationNights)}
                                </span>
                              )}
                              {pkg.category && (
                                <span className="text-slate-400">{pkg.category}</span>
                              )}
                            </div>
                          </div>

                          {price && (
                            <div className="text-xs sm:text-sm font-extrabold text-slate-900 shrink-0 hidden sm:block">
                              {price.amountText}
                            </div>
                          )}

                          <ArrowRight className="w-4 h-4 text-brand-primary group-hover:text-brand-secondary group-hover:translate-x-0.5 transition-all shrink-0" />
                        </button>
                      );
                    })}

                    <div className="px-5 py-2.5 bg-slate-50/80 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-500">
                        Showing {suggestions.length} matching{' '}
                        {suggestions.length === 1 ? 'package' : 'packages'}
                      </span>
                      <button
                        type="submit"
                        className="text-xs font-bold text-brand-primary hover:text-brand-secondary inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>View all results</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </div>
    </section>
  );
}
