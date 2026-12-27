import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDestinations, resolveMediaUrl } from '../lib/api';
import SEOHead from '../components/layout/SEOHead';
import { MapPin, Search, Calendar, Compass, ArrowRight, Package } from 'lucide-react';

export default function DestinationsPage() {
  const [destinations, setDestinations] = useState([]);
  const [countries, setCountries] = useState([]);
  const [regions, setRegions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('');
  const [region, setRegion] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getDestinations({
          page, limit: 12,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(country ? { country } : {}),
          ...(region ? { region } : {}),
        });
        if (!cancelled) {
          setDestinations(Array.isArray(res?.data) ? res.data : []);
          setCountries(res?.meta?.countries || []);
          setRegions(res?.meta?.regions || []);
          setTotalPages(res?.meta?.totalPages || 1);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load destinations.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [page, search, country, region]);

  return (
    <div className="pt-28 pb-20 bg-[#F8FAFC] min-h-screen">
      <SEOHead title="Destinations — Explore the World" description="Browse published travel destinations by country and region with highlights, best seasons, and tour packages." />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-50 border border-teal-100 text-teal-700 text-xs font-bold uppercase tracking-wider mb-4">
            <Compass className="w-3.5 h-3.5" /><span>Explore Destinations</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">Where Will You Go Next?</h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600">Discover curated destinations across Asia, Europe, and Africa.</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 mb-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input type="text" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search destinations..." className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-teal-600" />
          </div>
          <select value={country} onChange={(e) => { setCountry(e.target.value); setPage(1); }} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
            <option value="">All Countries</option>
            {countries.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={region} onChange={(e) => { setRegion(e.target.value); setPage(1); }} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
            <option value="">All Regions</option>
            {regions.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        {error && <div className="mb-8 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm text-center">{error}</div>}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((n) => <div key={n} className="h-72 bg-white rounded-2xl border border-slate-200 animate-pulse" />)}
          </div>
        ) : destinations.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <MapPin className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-900">No destinations found</h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {destinations.map((dest) => (
              <Link key={dest._id} to={`/destinations/${dest.slug}`} className="group bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl transition-all overflow-hidden flex flex-col">
                <div className="relative h-56 bg-slate-100 overflow-hidden">
                  {dest.featuredImage ? (
                    <img src={resolveMediaUrl(dest.featuredImage)} alt={dest.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-teal-50 to-slate-100 text-teal-600"><MapPin className="w-10 h-10" /></div>
                  )}
                  {dest.country && <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-slate-900/75 text-white text-[11px] font-semibold">{dest.country}</span>}
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  {(dest.city || dest.region) && (
                    <div className="text-xs font-medium text-teal-700 flex items-center gap-1 mb-1.5"><MapPin className="w-3.5 h-3.5" /><span>{[dest.city, dest.region].filter(Boolean).join(', ')}</span></div>
                  )}
                  <h2 className="text-xl font-bold text-slate-900 group-hover:text-teal-700 transition-colors">{dest.title}</h2>
                  {dest.shortDescription && <p className="mt-2 text-sm text-slate-600 line-clamp-2 flex-1">{dest.shortDescription}</p>}
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-3">
                      {dest.bestSeason && <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-teal-600" />{dest.bestSeason}</span>}
                      {dest.packageCount > 0 && <span className="inline-flex items-center gap-1 font-semibold text-slate-700"><Package className="w-3.5 h-3.5 text-teal-600" />{dest.packageCount} tour{dest.packageCount === 1 ? '' : 's'}</span>}
                    </div>
                    <ArrowRight className="w-4 h-4 text-teal-600" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-4 py-2 rounded-full border border-slate-200 bg-white text-sm font-medium disabled:opacity-40">Previous</button>
            <span className="px-4 text-sm text-slate-600">Page {page} of {totalPages}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-4 py-2 rounded-full border border-slate-200 bg-white text-sm font-medium disabled:opacity-40">Next</button>
          </div>
        )}
      </div>
    </div>
  );
}

