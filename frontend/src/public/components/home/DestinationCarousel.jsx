import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Calendar, ArrowRight, ChevronLeft, ChevronRight, Compass } from 'lucide-react';

export default function DestinationCarousel({ destinations = [], loading = false }) {
  const [startIdx, setStartIdx] = useState(0);
  const items = Array.isArray(destinations) ? destinations : [];

  if (loading) {
    return (
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-8 w-64 bg-slate-200 rounded animate-pulse mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 rounded-2xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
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

  const visibleCount = Math.min(3, items.length);
  const canScroll = items.length > visibleCount;
  const visibleItems = Array.from({ length: visibleCount }, (_, i) => items[(startIdx + i) % items.length]);

  const handlePrev = () => setStartIdx((prev) => (prev - 1 + items.length) % items.length);
  const handleNext = () => setStartIdx((prev) => (prev + 1) % items.length);

  return (
    <section className="py-16 sm:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 text-teal-700 text-xs font-bold uppercase tracking-wider mb-2">
              <MapPin className="w-3.5 h-3.5" />
              <span>Explore Regions</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Featured Destinations
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {canScroll && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous destinations"
                  className="p-2.5 rounded-full border border-slate-200 hover:border-teal-600 text-slate-700 hover:text-teal-700 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next destinations"
                  className="p-2.5 rounded-full border border-slate-200 hover:border-teal-600 text-slate-700 hover:text-teal-700 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
            <Link
              to="/destinations"
              className="ml-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-50 text-teal-800 text-xs font-bold hover:bg-teal-100"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div
          className={`grid gap-6 ${
            visibleCount === 1
              ? 'grid-cols-1 max-w-md'
              : visibleCount === 2
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {visibleItems.map((dest) => (
            <Link
              key={dest._id || dest.slug}
              to={`/destinations/${dest.slug}`}
              className="group bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-xl transition-all overflow-hidden flex flex-col"
            >
              <div className="relative h-60 bg-slate-100 overflow-hidden">
                {dest.featuredImage ? (
                  <img
                    src={dest.featuredImage}
                    alt={dest.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                    <MapPin className="w-10 h-10" />
                  </div>
                )}
                {dest.country && (
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-slate-900/70 backdrop-blur text-white text-[11px] font-semibold">
                    {dest.country}
                  </span>
                )}
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <h3 className="text-xl font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                  {dest.title}
                </h3>
                {dest.shortDescription && (
                  <p className="mt-2 text-sm text-slate-600 line-clamp-2 flex-1">{dest.shortDescription}</p>
                )}
                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  {dest.bestSeason ? (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-teal-600" />
                      {dest.bestSeason}
                    </span>
                  ) : (
                    <span>Explore guide</span>
                  )}
                  <ArrowRight className="w-4 h-4 text-teal-600 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
