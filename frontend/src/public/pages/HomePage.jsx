import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SEOHead from '../components/layout/SEOHead';
import HeroBanner from '../components/home/HeroBanner';
import DestinationCarousel from '../components/home/DestinationCarousel';
import FeaturedPackagesSection from '../components/home/FeaturedPackagesSection';
import TemplatesGalleryPreview from '../components/home/TemplatesGalleryPreview';
import TestimonialsSlider from '../components/home/TestimonialsSlider';
import HomeBlogPreview from '../components/home/HomeBlogPreview';
import HomeFaqAccordion from '../components/home/HomeFaqAccordion';
import ScrollReveal from '../components/common/ScrollReveal';
import { useCms } from '../context/CmsContext';
import {
  getSliders,
  getDestinations,
  getPackages,
  getGalleryAlbums,
  getGalleryImages,
  getTestimonials,
  getBlogs,
  getFaqs,
} from '../lib/api';
import { ArrowRight, Compass, ShieldCheck, MapPin, CalendarCheck } from 'lucide-react';

export default function HomePage() {
  const { settings } = useCms();
  const [data, setData] = useState({
    sliders: [],
    destinations: [],
    packages: [],
    albums: [],
    galleryImages: [],
    testimonials: [],
    blogs: [],
    faqs: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadHomeData() {
      try {
        const [sliders, destinations, packages, albums, galleryImages, testimonials, blogs, faqs] =
          await Promise.allSettled([
            getSliders(),
            getDestinations({ featured: 'true', limit: 9 }),
            getPackages({ featured: 'true', limit: 6 }),
            getGalleryAlbums(),
            getGalleryImages(),
            getTestimonials(),
            getBlogs(),
            getFaqs(),
          ]);

        if (!cancelled) {
          setData({
            sliders: sliders.status === 'fulfilled' ? sliders.value : [],
            destinations: destinations.status === 'fulfilled' ? destinations.value?.data || [] : [],
            packages: packages.status === 'fulfilled' ? packages.value?.data || [] : [],
            albums: albums.status === 'fulfilled' ? albums.value : [],
            galleryImages: galleryImages.status === 'fulfilled' ? galleryImages.value : [],
            testimonials: testimonials.status === 'fulfilled' ? testimonials.value : [],
            blogs: blogs.status === 'fulfilled' ? blogs.value : [],
            faqs: faqs.status === 'fulfilled' ? faqs.value : [],
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadHomeData();
    return () => {
      cancelled = true;
    };
  }, []);

  const siteName = settings?.siteName || 'Travel Solution';
  const seoTitle = settings?.seoDefaults?.metaTitle || `${siteName} — Destinations & Tour Packages`;
  const seoDescription =
    settings?.seoDefaults?.metaDescription ||
    'Explore curated destinations, multi-day tour packages, and travel guides. Send an enquiry to plan your next trip.';

  const pillars = [
    { icon: MapPin, title: 'Curated Destinations', desc: 'Carefully researched regions with practical season, climate, and travel guidance.' },
    { icon: CalendarCheck, title: 'Structured Itineraries', desc: 'Clear day-by-day tour plans with transparent inclusions and exclusions.' },
    { icon: ShieldCheck, title: 'Direct Enquiry Support', desc: 'Flexible customization through personal enquiry with no forced online checkout.' },
  ];

  return (
    <>
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        schema={{
          '@context': 'https://schema.org',
          '@type': 'TravelAgency',
          name: siteName,
          description: settings?.footerDescription || seoDescription,
          url: typeof window !== 'undefined' ? window.location.origin : undefined,
        }}
      />

      {/* Dynamic Hero Slider (uses CMS Sliders) */}
      <HeroBanner sliders={data.sliders} loading={loading} />

      {/* Featured Destinations */}
      <ScrollReveal preset="fade-up">
        <DestinationCarousel destinations={data.destinations} loading={loading} />
      </ScrollReveal>

      {/* Featured Tour Packages */}
      {data.packages.length > 0 && (
        <ScrollReveal preset="fade-up">
          <FeaturedPackagesSection packages={data.packages} />
        </ScrollReveal>
      )}

      {/* Why Travel With Us */}
      <section className="py-16 bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Why Travel With Us</h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              Clear planning, thoughtfully paced journeys, and responsive enquiry support.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pillars.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70">
                <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">{title}</h3>
                <p className="text-sm text-slate-600 mt-1.5">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery Preview (when populated) */}
      {(data.albums.length > 0 || data.galleryImages.length > 0) && (
        <ScrollReveal preset="fade-up">
          <TemplatesGalleryPreview albums={data.albums} images={data.galleryImages} />
        </ScrollReveal>
      )}

      {/* Testimonials (when populated) */}
      {data.testimonials.length > 0 && (
        <ScrollReveal preset="fade-up">
          <TestimonialsSlider testimonials={data.testimonials} />
        </ScrollReveal>
      )}

      {/* Latest Travel Blogs */}
      {data.blogs.length > 0 && (
        <ScrollReveal preset="fade-up">
          <HomeBlogPreview blogs={data.blogs} />
        </ScrollReveal>
      )}

      {/* FAQs (when populated) */}
      {data.faqs.length > 0 && (
        <ScrollReveal preset="fade-up">
          <HomeFaqAccordion faqs={data.faqs} />
        </ScrollReveal>
      )}

      {/* Travel CTA Banner */}
      <section className="py-16 bg-teal-800 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <Compass className="w-8 h-8 text-teal-200 mx-auto mb-3" />
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Ready to Plan Your Next Journey?
          </h2>
          <p className="mt-3 text-teal-100 text-sm sm:text-base max-w-2xl mx-auto">
            Share your preferred destination, travel dates, and group size. Our team will follow up with tailored itinerary details.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/tour-packages"
              className="px-6 py-3 rounded-full bg-white text-teal-900 text-sm font-bold hover:bg-teal-50 inline-flex items-center gap-2"
            >
              <span>Browse Tour Packages</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3 rounded-full border border-white/40 text-white text-sm font-bold hover:bg-white/10"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
