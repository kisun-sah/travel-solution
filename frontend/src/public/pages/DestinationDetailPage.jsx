import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getDestinationBySlug } from '../lib/api';
import { formatDuration, formatPackagePrice } from '../utils/packageHelpers';
import SEOHead from '../components/layout/SEOHead';
import { MapPin, Calendar, CloudSun, Info, ArrowLeft, ArrowRight, Sparkles, Clock } from 'lucide-react';

export default function DestinationDetailPage() {
  const { slug } = useParams();
  const [destination, setDestination] = useState(null);
  const [relatedPackages, setRelatedPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getDestinationBySlug(slug);
        if (!cancelled) {
          setDestination(res?.data || null);
          setRelatedPackages(Array.isArray(res?.relatedPackages) ? res.relatedPackages : []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Destination not found.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [slug]);

  if (loading) return <div className="min-h-[65vh] flex items-center justify-center pt-24"><div className="w-10 h-10 border-4 border-teal-100 border-t-teal-600 rounded-full animate-spin" /></div>;

  if (error || !destination) {
    return (
      <div className="pt-32 pb-24 max-w-2xl mx-auto px-4 text-center">
        <MapPin className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h1 className="text-2xl font-bold text-slate-900">Destination Not Found</h1>
        <p className="text-slate-600 mt-2">{error || 'This destination may be unpublished.'}</p>
        <Link to="/destinations" className="inline-flex items-center gap-2 mt-6 px-6 py-2.5 rounded-full bg-teal-700 text-white text-sm font-semibold">
          <ArrowLeft className="w-4 h-4" /> Back to Destinations
        </Link>
      </div>
    );
  }

  const locationLabel = [destination.city, destination.region, destination.country].filter(Boolean).join(', ');

  return (
    <div className="pt-20 pb-20 bg-[#F8FAFC] min-h-screen">
      <SEOHead title={destination.seo?.title || `${destination.title} — Travel Guide`} description={destination.seo?.metaDescription || destination.shortDescription} image={destination.seo?.ogImage || destination.featuredImage} />
      <div className="relative h-[380px] sm:h-[440px] bg-slate-900 overflow-hidden">
        {destination.featuredImage && <img src={destination.featuredImage} alt={destination.title} className="w-full h-full object-cover opacity-80" />}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/45 to-transparent" />
        <div className="absolute inset-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-12">
          <Link to="/destinations" className="inline-flex items-center gap-1.5 text-teal-200 hover:text-white text-xs font-semibold mb-4 w-fit"><ArrowLeft className="w-3.5 h-3.5" /> All Destinations</Link>
          {locationLabel && <div className="inline-flex items-center gap-1.5 text-teal-300 text-sm font-semibold mb-2"><MapPin className="w-4 h-4" /><span>{locationLabel}</span></div>}
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight">{destination.title}</h1>
          {destination.shortDescription && <p className="mt-3 text-base sm:text-lg text-slate-200 max-w-2xl">{destination.shortDescription}</p>}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-8">
          {destination.content && (
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">Overview</h2>
              <div className="prose prose-slate max-w-none" dangerouslySetInnerHTML={{ __html: destination.content }} />
            </section>
          )}
          {Array.isArray(destination.highlights) && destination.highlights.length > 0 && (
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
              <h2 className="text-2xl font-bold text-slate-900 mb-5 flex items-center gap-2"><Sparkles className="w-5 h-5 text-teal-600" /> Highlights</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {destination.highlights.map((h, i) => (
                  <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <h3 className="font-bold text-slate-900">{h.title}</h3>
                    {h.description && <p className="text-sm text-slate-600 mt-1">{h.description}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}
          {Array.isArray(destination.gallery) && destination.gallery.length > 0 && (
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
              <h2 className="text-2xl font-bold text-slate-900 mb-5">Gallery</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {destination.gallery.map((g, i) => (
                  <figure key={i} className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                    <img src={g.url} alt={g.altText || destination.title} className="w-full h-56 object-cover" />
                    {g.caption && <figcaption className="p-3 text-xs text-slate-600">{g.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-6">
          {(destination.bestSeason || destination.climateNotes || destination.travelTips) && (
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-5">
              <h3 className="text-lg font-bold text-slate-900">Practical Travel Info</h3>
              {destination.bestSeason && <div className="flex gap-3"><Calendar className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" /><div><div className="text-xs font-bold uppercase text-slate-500">Best Season</div><div className="text-sm text-slate-800">{destination.bestSeason}</div></div></div>}
              {destination.climateNotes && <div className="flex gap-3"><CloudSun className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" /><div><div className="text-xs font-bold uppercase text-slate-500">Climate Notes</div><div className="text-sm text-slate-700">{destination.climateNotes}</div></div></div>}
              {destination.travelTips && <div className="flex gap-3"><Info className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" /><div><div className="text-xs font-bold uppercase text-slate-500">Travel Tips</div><div className="text-sm text-slate-700 whitespace-pre-line">{destination.travelTips}</div></div></div>}
            </div>
          )}
          <div className="bg-teal-700 text-white rounded-3xl p-6 shadow-sm">
            <h3 className="text-lg font-bold">Plan a Trip Here</h3>
            <p className="text-sm text-teal-100 mt-2">Send your dates and group size for tailored itinerary options.</p>
            <Link to="/contact" className="mt-4 inline-flex items-center justify-center gap-2 w-full py-3 rounded-full bg-white text-teal-800 text-sm font-bold hover:bg-teal-50">
              <span>Contact Us</span><ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </aside>
      </div>

      {relatedPackages.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6">Tour Packages in {destination.title}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedPackages.map((pkg) => {
              const price = formatPackagePrice(pkg.startingPrice, pkg.currency, pkg.priceUnit);
              return (
                <Link key={pkg._id} to={`/tour-packages/${pkg.slug}`} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all overflow-hidden flex flex-col">
                  <div className="h-44 bg-gradient-to-br from-teal-50 to-slate-100 overflow-hidden">{pkg.featuredImage && <img src={pkg.featuredImage} alt={pkg.title} className="w-full h-full object-cover" />}</div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="text-xs font-semibold text-teal-700 flex items-center gap-1.5 mb-1"><Clock className="w-3.5 h-3.5" /><span>{formatDuration(pkg.durationDays, pkg.durationNights)}</span></div>
                    <h3 className="text-lg font-bold text-slate-900">{pkg.title}</h3>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      {price ? <div className="text-sm font-bold text-slate-900">From {price.amountText} <span className="text-xs font-normal text-slate-500">{price.unitLabel}</span></div> : <span className="text-xs font-semibold text-slate-500">Quote on enquiry</span>}
                      <ArrowRight className="w-4 h-4 text-teal-600" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

