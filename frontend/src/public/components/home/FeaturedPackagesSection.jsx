import React from 'react';
import { Link } from 'react-router-dom';
import { formatDuration, formatPackagePrice } from '../../utils/packageHelpers';
import { Compass, MapPin, Clock, ArrowRight } from 'lucide-react';

export default function FeaturedPackagesSection({ packages = [] }) {
  const items = Array.isArray(packages) ? packages : [];
  if (items.length === 0) return null;

  return (
    <section className="py-16 sm:py-20 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 text-teal-700 text-xs font-bold uppercase tracking-wider mb-2">
              <Compass className="w-3.5 h-3.5" />
              <span>Curated Journeys</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Featured Tour Packages
            </h2>
          </div>
          <Link
            to="/tour-packages"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 w-fit"
          >
            All Tour Packages <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {items.slice(0, 6).map((pkg) => {
            const price = formatPackagePrice(pkg.startingPrice, pkg.currency, pkg.priceUnit);
            return (
              <Link
                key={pkg._id || pkg.slug}
                to={`/tour-packages/${pkg.slug}`}
                className="group bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-xl transition-all overflow-hidden flex flex-col"
              >
                <div className="relative h-52 bg-slate-100 overflow-hidden">
                  {pkg.featuredImage ? (
                    <img
                      src={pkg.featuredImage}
                      alt={pkg.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <Compass className="w-10 h-10" />
                    </div>
                  )}
                  {pkg.category && (
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-slate-900/70 backdrop-blur text-white text-[11px] font-semibold">
                      {pkg.category}
                    </span>
                  )}
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-xs text-slate-500 gap-2 mb-1.5">
                    {pkg.primaryDestination?.title && (
                      <span className="inline-flex items-center gap-1 text-teal-700 font-medium truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        {pkg.primaryDestination.title}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 shrink-0">
                      <Clock className="w-3.5 h-3.5 text-teal-600" />
                      {formatDuration(pkg.durationDays, pkg.durationNights)}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                    {pkg.title}
                  </h3>
                  {pkg.shortDescription && (
                    <p className="mt-2 text-sm text-slate-600 line-clamp-2 flex-1">{pkg.shortDescription}</p>
                  )}

                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    {price ? (
                      <div className="text-sm font-extrabold text-slate-900">
                        From {price.amountText}{' '}
                        <span className="text-xs font-normal text-slate-500">{price.unitLabel}</span>
                      </div>
                    ) : (
                      <span className="text-xs font-semibold text-slate-500">Custom quote on enquiry</span>
                    )}
                    <ArrowRight className="w-4 h-4 text-teal-600 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
