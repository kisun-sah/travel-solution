import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getPackageBySlug } from '../lib/api';
import { useCms } from '../context/CmsContext';
import { formatDuration, formatPackagePrice, formatGroupSize, buildWhatsAppEnquiryUrl, buildTouristTripJsonLd } from '../utils/packageHelpers';
import SEOHead from '../components/layout/SEOHead';
import { MapPin, Clock, Users, Mountain, CheckCircle2, XCircle, ChevronDown, ChevronUp, ArrowLeft, ArrowRight, MessageCircle, Star, Calendar, Sparkles } from 'lucide-react';

export default function PackageDetailPage() {
  const { slug } = useParams();
  const { settings } = useCms();
  const [pkg, setPkg] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openDay, setOpenDay] = useState(0);
  const [openFaq, setOpenFaq] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getPackageBySlug(slug);
        if (!cancelled) {
          setPkg(res?.data || null);
          setRelated(Array.isArray(res?.relatedPackages) ? res.relatedPackages : []);
          setOpenDay(0);
          setOpenFaq(null);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Tour package not found.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [slug]);

  if (loading) return <div className="min-h-[65vh] flex items-center justify-center pt-24"><div className="w-10 h-10 border-4 border-teal-100 border-t-teal-600 rounded-full animate-spin" /></div>;

  if (error || !pkg) {
    return (
      <div className="pt-32 pb-24 max-w-2xl mx-auto px-4 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Tour Package Not Found</h1>
        <p className="text-slate-600 mt-2">{error || 'This package may be unpublished.'}</p>
        <Link to="/tour-packages" className="inline-flex items-center gap-2 mt-6 px-6 py-2.5 rounded-full bg-teal-700 text-white text-sm font-semibold">
          <ArrowLeft className="w-4 h-4" /> Back to Tour Packages
        </Link>
      </div>
    );
  }

  const price = formatPackagePrice(pkg.startingPrice, pkg.currency, pkg.priceUnit);
  const groupText = formatGroupSize(pkg.groupSize);
  const whatsappUrl = buildWhatsAppEnquiryUrl(settings?.contactPhone, { packageTitle: pkg.title, siteName: settings?.siteName });
  const tripJsonLd = buildTouristTripJsonLd(pkg, { canonicalUrl: typeof window !== 'undefined' ? window.location.href : '', siteName: settings?.siteName });

  return (
    <div className="pt-20 pb-20 bg-[#F8FAFC] min-h-screen">
      <SEOHead title={pkg.seo?.title || `${pkg.title} — Tour Package`} description={pkg.seo?.metaDescription || pkg.shortDescription} image={pkg.seo?.ogImage || pkg.featuredImage} />
      {tripJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(tripJsonLd) }} />}

      <div className="relative h-[380px] sm:h-[440px] bg-slate-900 overflow-hidden">
        {pkg.featuredImage && <img src={pkg.featuredImage} alt={pkg.title} className="w-full h-full object-cover opacity-80" />}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/45 to-transparent" />
        <div className="absolute inset-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-12">
          <Link to="/tour-packages" className="inline-flex items-center gap-1.5 text-teal-200 hover:text-white text-xs font-semibold mb-4 w-fit"><ArrowLeft className="w-3.5 h-3.5" /> All Tour Packages</Link>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">{pkg.title}</h1>
          {pkg.primaryDestination?.title && (
            <Link to={`/destinations/${pkg.primaryDestination.slug}`} className="mt-3 inline-flex items-center gap-1.5 text-teal-200 hover:text-white text-sm font-medium w-fit">
              <MapPin className="w-4 h-4" />{pkg.primaryDestination.title}
            </Link>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="flex items-start gap-2.5"><Clock className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" /><div><div className="text-[11px] font-bold uppercase text-slate-400">Duration</div><div className="text-sm font-semibold text-slate-900">{formatDuration(pkg.durationDays, pkg.durationNights)}</div></div></div>
            {pkg.difficulty && <div className="flex items-start gap-2.5"><Mountain className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" /><div><div className="text-[11px] font-bold uppercase text-slate-400">Difficulty</div><div className="text-sm font-semibold text-slate-900 capitalize">{pkg.difficulty}</div></div></div>}
            {groupText && <div className="flex items-start gap-2.5"><Users className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" /><div><div className="text-[11px] font-bold uppercase text-slate-400">Group Size</div><div className="text-sm font-semibold text-slate-900">{groupText}</div></div></div>}
            {pkg.departureInfo && <div className="flex items-start gap-2.5"><Calendar className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" /><div><div className="text-[11px] font-bold uppercase text-slate-400">Departures</div><div className="text-sm font-semibold text-slate-900">{pkg.departureInfo}</div></div></div>}
          </div>

          {(pkg.shortDescription || pkg.fullDescription) && (
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">Trip Overview</h2>
              {pkg.fullDescription ? <div className="prose prose-slate max-w-none" dangerouslySetInnerHTML={{ __html: pkg.fullDescription }} /> : <p className="text-slate-700">{pkg.shortDescription}</p>}
            </section>
          )}

          {Array.isArray(pkg.highlights) && pkg.highlights.length > 0 && (
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
              <h2 className="text-2xl font-bold text-slate-900 mb-5 flex items-center gap-2"><Sparkles className="w-5 h-5 text-teal-600" /> Highlights</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pkg.highlights.map((h, i) => <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-100"><div className="font-bold text-slate-900">{h.title}</div>{h.description && <p className="text-sm text-slate-600 mt-1">{h.description}</p>}</div>)}
              </div>
            </section>
          )}

          {Array.isArray(pkg.itinerary) && pkg.itinerary.length > 0 && (
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
              <h2 className="text-2xl font-bold text-slate-900 mb-5">Day-by-Day Itinerary</h2>
              <div className="space-y-3">
                {pkg.itinerary.map((day, idx) => {
                  const isOpen = openDay === idx;
                  return (
                    <div key={idx} className="border border-slate-200 rounded-2xl overflow-hidden">
                      <button type="button" onClick={() => setOpenDay(isOpen ? -1 : idx)} className="w-full px-5 py-4 flex items-center justify-between text-left bg-slate-50">
                        <div><span className="text-xs font-bold uppercase text-teal-700 mr-2">Day {day.dayNumber}</span><span className="font-bold text-slate-900">{day.title}</span></div>
                        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      {isOpen && (
                        <div className="p-5 bg-white space-y-3 text-sm text-slate-700">
                          {day.description && <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: day.description }} />}
                          {(day.meals || day.accommodation) && <div className="flex flex-wrap gap-4 pt-3 border-t border-slate-100 text-xs text-slate-500">{day.meals && <span><strong>Meals:</strong> {day.meals}</span>}{day.accommodation && <span><strong>Stay:</strong> {day.accommodation}</span>}</div>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {((pkg.inclusions?.length > 0) || (pkg.exclusions?.length > 0)) && (
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-8">
              {pkg.inclusions?.length > 0 && <div><h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-emerald-600" /> Included Services</h2><ul className="space-y-2 text-sm text-slate-700">{pkg.inclusions.map((inc, i) => <li key={i} className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /><span>{inc}</span></li>)}</ul></div>}
              {pkg.exclusions?.length > 0 && <div><h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2"><XCircle className="w-5 h-5 text-rose-500" /> Excluded Services</h2><ul className="space-y-2 text-sm text-slate-700">{pkg.exclusions.map((exc, i) => <li key={i} className="flex items-start gap-2"><XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" /><span>{exc}</span></li>)}</ul></div>}
            </section>
          )}

          {Array.isArray(pkg.reviews) && pkg.reviews.length > 0 && (
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
              <h2 className="text-2xl font-bold text-slate-900 mb-5">Traveler Reviews</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pkg.reviews.map((r, i) => (
                  <div key={i} className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                    <div className="flex items-center gap-0.5 text-amber-400">{Array.from({ length: r.rating || 5 }).map((_, s) => <Star key={s} className="w-3.5 h-3.5 fill-current" />)}</div>
                    <p className="text-sm text-slate-700 italic">"{r.quote}"</p>
                    <div className="text-xs font-semibold text-slate-900">{r.travelerName}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {Array.isArray(pkg.faqs) && pkg.faqs.length > 0 && (
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
              <h2 className="text-2xl font-bold text-slate-900 mb-5">FAQs</h2>
              <div className="space-y-3">
                {pkg.faqs.map((f, idx) => (
                  <div key={idx} className="border border-slate-200 rounded-2xl overflow-hidden">
                    <button type="button" onClick={() => setOpenFaq(openFaq === idx ? null : idx)} className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold text-slate-900 bg-slate-50">
                      <span>{f.question}</span>{openFaq === idx ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    {openFaq === idx && <div className="p-5 text-sm text-slate-700 bg-white">{f.answer}</div>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-5">
            {price ? (
              <div><div className="text-xs uppercase font-bold text-slate-400">Starting From</div><div className="text-3xl font-extrabold text-slate-900 mt-1">{price.amountText} <span className="text-sm font-normal text-slate-500">{price.unitLabel}</span></div></div>
            ) : (
              <div><div className="text-xs uppercase font-bold text-slate-400">Pricing</div><div className="text-xl font-bold text-slate-900 mt-1">Quote on enquiry</div></div>
            )}
            <Link to={`/contact?package=${encodeURIComponent(pkg.slug)}`} className="w-full py-3.5 rounded-full bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm flex items-center justify-center gap-2">
              <span>{pkg.enquiryCtaLabel || 'Enquire About This Package'}</span><ArrowRight className="w-4 h-4" />
            </Link>
            {whatsappUrl && (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="w-full py-3 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold text-sm flex items-center justify-center gap-2">
                <MessageCircle className="w-4 h-4" /><span>Enquire on WhatsApp</span>
              </a>
            )}
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
          <h2 className="text-2xl font-extrabold text-slate-900 mb-6">Related Tour Packages</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((r) => {
              const rPrice = formatPackagePrice(r.startingPrice, r.currency, r.priceUnit);
              return (
                <Link key={r._id} to={`/tour-packages/${r.slug}`} className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg transition-all flex flex-col">
                  <div className="h-44 bg-gradient-to-br from-teal-50 to-slate-100">{r.featuredImage && <img src={r.featuredImage} alt={r.title} className="w-full h-full object-cover" />}</div>
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="text-xs text-teal-700 font-semibold">{formatDuration(r.durationDays, r.durationNights)}</div>
                    <h3 className="font-bold text-slate-900 mt-1">{r.title}</h3>
                    <div className="mt-auto pt-3 text-sm font-bold text-slate-800">{rPrice ? `From ${rPrice.amountText}` : 'Quote on enquiry'}</div>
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

