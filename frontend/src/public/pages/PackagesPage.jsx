import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getPackages, resolveMediaUrl } from '../lib/api';
import { formatDuration, formatPackagePrice } from '../utils/packageHelpers';
import SEOHead from '../components/layout/SEOHead';
import { Compass, Search, MapPin, Clock, ArrowRight, RotateCcw } from 'lucide-react';

export default function PackagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [packages, setPackages] = useState([]);
  const [filtersMeta, setFiltersMeta] = useState({ categories: [], destinations: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalPages, setTotalPages] = useState(1);

  const search = searchParams.get('search') || '';
  const destination = searchParams.get('destination') || '';
  const category = searchParams.get('category') || '';
  const difficulty = searchParams.get('difficulty') || '';
  const maxDays = searchParams.get('maxDays') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'featured';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value && String(value).trim()) next.set(key, String(value).trim());
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getPackages({
          page, limit: 12, sort,
          ...(search ? { search } : {}),
          ...(destination ? { destination } : {}),
          ...(category ? { category } : {}),
          ...(difficulty ? { difficulty } : {}),
          ...(maxDays ? { maxDays } : {}),
          ...(maxPrice ? { maxPrice } : {}),
        });
        if (!cancelled) {
          setPackages(Array.isArray(res?.data) ? res.data : []);
          setFiltersMeta(res?.meta?.filters || { categories: [], destinations: [] });
          setTotalPages(res?.meta?.totalPages || 1);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load tour packages.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [page, search, destination, category, difficulty, maxDays, maxPrice, sort]);

  const hasFilters = Boolean(search || destination || category || difficulty || maxDays || maxPrice);

  return (
    <div className="pt-28 pb-20 bg-[#F8FAFC] min-h-screen">
      <SEOHead title="Tour Packages — Curated Itineraries" description="Explore international tour packages filtered by destination, category, duration, difficulty, and starting price." />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-50 border border-teal-100 text-teal-700 text-xs font-bold uppercase tracking-wider mb-4">
            <Compass className="w-3.5 h-3.5" /><span>Tour Packages</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">Find Your Next Journey</h1>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 mb-10 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input type="text" value={search} onChange={(e) => updateParam('search', e.target.value)} placeholder="Search tour packages..." className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-teal-600" />
            </div>
            <select value={destination} onChange={(e) => updateParam('destination', e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
              <option value="">All Destinations</option>
              {(filtersMeta.destinations || []).map((d) => <option key={d._id} value={d.slug}>{d.title}</option>)}
            </select>
            <select value={category} onChange={(e) => updateParam('category', e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
              <option value="">All Categories</option>
              {(filtersMeta.categories || []).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select value={difficulty} onChange={(e) => updateParam('difficulty', e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
              <option value="">Any Difficulty</option>
              <option value="easy">Easy</option><option value="moderate">Moderate</option><option value="challenging">Challenging</option><option value="extreme">Extreme</option>
            </select>
            <input type="number" min="1" value={maxDays} onChange={(e) => updateParam('maxDays', e.target.value)} placeholder="Max Days" className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
            <input type="number" min="0" value={maxPrice} onChange={(e) => updateParam('maxPrice', e.target.value)} placeholder="Max Price" className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
            <select value={sort} onChange={(e) => updateParam('sort', e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
              <option value="featured">Sort: Featured</option><option value="newest">Sort: Newest</option><option value="price_asc">Price: Low to High</option><option value="price_desc">Price: High to Low</option><option value="duration_asc">Duration: Shortest First</option>
            </select>
            {hasFilters && (
              <button type="button" onClick={() => setSearchParams({})} className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>
        </div>

        {error && <div className="mb-8 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm text-center">{error}</div>}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((n) => <div key={n} className="h-72 bg-white rounded-2xl border border-slate-200 animate-pulse" />)}
          </div>
        ) : packages.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <Compass className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-900">No tour packages found</h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {packages.map((pkg) => {
              const price = formatPackagePrice(pkg.startingPrice, pkg.currency, pkg.priceUnit);
              return (
                <Link key={pkg._id} to={`/tour-packages/${pkg.slug}`} className="group bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl transition-all overflow-hidden flex flex-col">
                  <div className="relative h-52 bg-slate-100 overflow-hidden">
                    {pkg.featuredImage ? (
                      <img src={resolveMediaUrl(pkg.featuredImage)} alt={pkg.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-teal-50 to-slate-100 text-teal-600"><Compass className="w-10 h-10" /></div>
                    )}
                    {pkg.category && <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-slate-900/75 text-white text-[11px] font-semibold">{pkg.category}</span>}
                    {pkg.difficulty && <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/90 text-slate-800 text-[11px] font-semibold capitalize">{pkg.difficulty}</span>}
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5 gap-2">
                      {pkg.primaryDestination?.title && <span className="inline-flex items-center gap-1 text-teal-700 font-medium truncate"><MapPin className="w-3.5 h-3.5 shrink-0" />{pkg.primaryDestination.title}</span>}
                      <span className="inline-flex items-center gap-1 shrink-0"><Clock className="w-3.5 h-3.5 text-teal-600" />{formatDuration(pkg.durationDays, pkg.durationNights)}</span>
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">{pkg.title}</h2>
                    {pkg.shortDescription && <p className="mt-2 text-sm text-slate-600 line-clamp-2 flex-1">{pkg.shortDescription}</p>}
                    <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                      {price ? <div className="text-base font-extrabold text-slate-900">{price.amountText} <span className="text-xs font-normal text-slate-500">{price.unitLabel}</span></div> : <span className="text-xs font-semibold text-slate-500">Custom quote</span>}
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-700">View Package <ArrowRight className="w-3.5 h-3.5" /></span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-2">
            <button type="button" disabled={page <= 1} onClick={() => updateParam('page', page - 1)} className="px-4 py-2 rounded-full border border-slate-200 bg-white text-sm font-medium disabled:opacity-40">Previous</button>
            <span className="px-4 text-sm text-slate-600">Page {page} of {totalPages}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => updateParam('page', page + 1)} className="px-4 py-2 rounded-full border border-slate-200 bg-white text-sm font-medium disabled:opacity-40">Next</button>
          </div>
        )}
      </div>
    </div>
  );
}

