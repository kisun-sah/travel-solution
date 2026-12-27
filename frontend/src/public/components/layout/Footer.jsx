import React from 'react';
import { Link } from 'react-router-dom';
import { useCms } from '../../context/CmsContext';
import { resolveMediaUrl } from '../../lib/api';
import {
  Compass,
  Mail,
  Phone,
  Clock,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Youtube,
  Github,
  MessageCircle,
  ArrowRight,
} from 'lucide-react';

const DEFAULT_TRAVEL_LINKS = [
  { label: 'Home', url: '/' },
  { label: 'About Us', url: '/about' },
  { label: 'Destinations', url: '/destinations' },
  { label: 'Tour Packages', url: '/tour-packages' },
  { label: 'Blogs', url: '/blogs' },
  { label: 'Events', url: '/events' },
  { label: 'Contact Us', url: '/contact' },
];

export default function Footer() {
  const { settings, navigation, pages } = useCms();
  const [logoFailed, setLogoFailed] = React.useState(false);

  React.useEffect(() => {
    setLogoFailed(false);
  }, [settings?.logo]);

  const col2 = navigation?.find((m) => m.location === 'footer_col_2');

  const footerPages = Array.isArray(pages)
    ? pages
        .filter((p) => (!p.status || p.status === 'published') && p.placement?.showInFooter)
        .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
        .map((p) => ({
          label: p.title,
          url: `/${String(p.slug || '').replace(/^\//, '')}`,
        }))
    : [];

  const mergedQuickLinks = [...DEFAULT_TRAVEL_LINKS];
  footerPages.forEach((fp) => {
    if (!mergedQuickLinks.some((l) => l.url.toLowerCase() === fp.url.toLowerCase())) {
      mergedQuickLinks.push(fp);
    }
  });

  const quickLinksList =
    col2?.items?.length &&
    col2.items.every((item) => !/^\/(services|products|portfolio|website-packages)/i.test(item.url || ''))
      ? col2.items
      : mergedQuickLinks;

  const siteName = settings?.siteName || 'Travel Solution';
  const phone = (settings?.contactPhone || '').trim();
  const email = (settings?.contactEmail || '').trim();
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const socials = settings?.socialLinks || {};
  const whatsappText = encodeURIComponent(
    `Hello ${siteName}! I would like to enquire about a tour package.`
  );

  return (
    <footer className="relative bg-brand-primary text-white pt-16 pb-10 border-t-4 border-brand-secondary">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/15">
          {/* COLUMN 1: BRAND LOGO & BIO */}
          <div className="space-y-4">
            <Link to="/" className="inline-block">
              {settings?.logo && !logoFailed ? (
                <div className="bg-white p-2 rounded-xl inline-block shadow-sm">
                  <img
                    src={resolveMediaUrl(settings.logo)}
                    alt={siteName}
                    className="h-10 w-auto max-w-[160px] object-contain"
                    onError={() => setLogoFailed(true)}
                  />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-xl bg-white text-brand-primary flex items-center justify-center font-black shadow-md">
                  <Compass className="w-7 h-7" />
                </div>
              )}
            </Link>

            <h3 className="font-extrabold text-base tracking-tight text-white">
              {siteName}
            </h3>

            {settings?.footerDescription && (
              <p className="text-white/80 text-xs sm:text-sm leading-relaxed">
                {settings.footerDescription}
              </p>
            )}

            <div className="flex items-center gap-2 pt-2">
              {socials.facebook && (
                <a
                  href={socials.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-lg border border-white/30 hover:border-brand-secondary bg-white/10 hover:bg-brand-secondary flex items-center justify-center text-white transition-all"
                  aria-label="Facebook"
                >
                  <Facebook className="w-4 h-4" />
                </a>
              )}
              {socials.twitter && (
                <a
                  href={socials.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-lg border border-white/30 hover:border-brand-secondary bg-white/10 hover:bg-brand-secondary flex items-center justify-center text-white transition-all"
                  aria-label="Twitter / X"
                >
                  <Twitter className="w-4 h-4" />
                </a>
              )}
              {socials.instagram && (
                <a
                  href={socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-lg border border-white/30 hover:border-brand-secondary bg-white/10 hover:bg-brand-secondary flex items-center justify-center text-white transition-all"
                  aria-label="Instagram"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {socials.linkedin && (
                <a
                  href={socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-lg border border-white/30 hover:border-brand-secondary bg-white/10 hover:bg-brand-secondary flex items-center justify-center text-white transition-all"
                  aria-label="LinkedIn"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
              {socials.youtube && (
                <a
                  href={socials.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-lg border border-white/30 hover:border-brand-secondary bg-white/10 hover:bg-brand-secondary flex items-center justify-center text-white transition-all"
                  aria-label="YouTube"
                >
                  <Youtube className="w-4 h-4" />
                </a>
              )}
              {socials.github && (
                <a
                  href={socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-lg border border-white/30 hover:border-brand-secondary bg-white/10 hover:bg-brand-secondary flex items-center justify-center text-white transition-all"
                  aria-label="GitHub"
                >
                  <Github className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* COLUMN 2: EXPLORE TRAVEL */}
          <div>
            <h4 className="text-sm font-extrabold text-white tracking-wider uppercase mb-5 pb-2 border-b border-white/20 inline-block">
              Explore Travel
            </h4>
            <ul className="space-y-3 text-xs sm:text-sm">
              {DEFAULT_TRAVEL_LINKS.slice(1).map((item) => (
                <li key={item.url}>
                  <Link
                    to={item.url}
                    className="text-white/85 hover:text-brand-secondary transition-colors flex items-center gap-1.5"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-secondary" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* COLUMN 3: QUICK LINKS */}
          <div>
            <h4 className="text-sm font-extrabold text-white tracking-wider uppercase mb-5 pb-2 border-b border-white/20 inline-block">
              Quick Links
            </h4>
            <ul className="space-y-3 text-xs sm:text-sm">
              {quickLinksList.map((item, idx) => (
                <li key={`${item.url}-${idx}`}>
                  <Link
                    to={item.url}
                    className="text-white/85 hover:text-brand-secondary transition-colors flex items-center gap-1.5"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-secondary" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* COLUMN 4: CONTACT INFO */}
          <div className="space-y-4">
            <h4 className="text-sm font-extrabold text-white tracking-wider uppercase mb-5 pb-2 border-b border-white/20 inline-block">
              Contact &amp; Enquiry
            </h4>

            <div className="space-y-2.5 text-xs sm:text-sm text-white/85">
              {phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-brand-secondary flex-shrink-0" />
                  <a href={`tel:${cleanPhone}`} className="hover:text-brand-secondary transition-colors">
                    {phone}
                  </a>
                </div>
              )}

              {email && (
                <div className="flex items-center gap-2 min-w-0">
                  <Mail className="w-4 h-4 text-brand-secondary flex-shrink-0" />
                  <a href={`mailto:${email}`} className="hover:text-brand-secondary truncate min-w-0 transition-colors">
                    {email}
                  </a>
                </div>
              )}

              {settings?.officeHours && (
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-brand-secondary flex-shrink-0" />
                  <span>{settings.officeHours}</span>
                </div>
              )}
            </div>

            <Link
              to="/contact"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-brand-secondary hover:opacity-90 text-xs font-bold uppercase tracking-wider shadow-md transition-all text-white mt-1"
            >
              <span>Plan Your Trip</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            {settings?.mapEmbedUrl && (
              <div className="rounded-xl overflow-hidden shadow-lg h-36 w-full border-2 border-white/20 mt-3">
                <iframe
                  title="Office Location Map"
                  src={settings.mapEmbedUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM COPYRIGHT BAR */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/75 text-center sm:text-left">
          <div>
            {settings?.copyrightText || `© ${new Date().getFullYear()} ${siteName}. All rights reserved.`}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <Link to="/about" className="hover:text-brand-secondary transition-colors">
              About Us
            </Link>
            <Link to="/destinations" className="hover:text-brand-secondary transition-colors">
              Destinations
            </Link>
            <Link to="/contact" className="hover:text-brand-secondary transition-colors">
              Contact
            </Link>
          </div>
        </div>
      </div>

      {/* Floating Direct WhatsApp CTA Button (only when configured in CMS) */}
      {cleanPhone && (
        <a
          href={`https://wa.me/${cleanPhone}?text=${whatsappText}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Direct WhatsApp Chat"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex items-center gap-2.5 p-3 sm:px-4 sm:py-3 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold text-sm shadow-2xl hover:scale-105 active:scale-95 transition-all"
        >
          <MessageCircle className="w-5 h-5 fill-current" />
          <span className="hidden sm:inline">WhatsApp Us</span>
        </a>
      )}
    </footer>
  );
}
