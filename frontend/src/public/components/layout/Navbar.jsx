import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCms } from '../../context/CmsContext';
import { resolveMediaUrl, getDestinations } from '../../lib/api';
import TopHeaderBar from './TopHeaderBar';
import DestinationMegaMenu from './DestinationMegaMenu';
import { Menu, X, ChevronDown, Compass } from 'lucide-react';

function resolvePagePath(page) {
  const slug = String(page?.slug || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (page?.placement?.isHomepage || slug === 'home' || slug === '') return '/';
  if (slug === 'about-us') return '/about';
  return `/${slug}`;
}

export default function Navbar() {
  const { settings, pages } = useCms();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(
    () => typeof window !== 'undefined' && window.scrollY > 40
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [destinations, setDestinations] = useState([]);
  const [logoFailed, setLogoFailed] = useState(false);
  const megaTimeoutRef = useRef(null);

  // Build header navigation STRICTLY from Admin CMS Pages with status=published & placement.showInHeader=true
  const { navLinks, contactCta } = useMemo(() => {
    const headerPages = (Array.isArray(pages) ? pages : [])
      .filter(
        (p) =>
          p &&
          !p.isDeleted &&
          p.status === 'published' &&
          Boolean(p.placement?.showInHeader)
      )
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));

    const links = [];
    let cta = null;

    headerPages.forEach((p) => {
      const slug = String(p.slug || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
      const item = {
        id: p._id || slug || p.title,
        label: p.title,
        to: resolvePagePath(p),
        hasMegaMenu: slug === 'destinations',
      };
      if (slug === 'contact' || slug === 'contact-us') {
        cta = item;
      } else {
        links.push(item);
      }
    });

    return { navLinks: links, contactCta: cta };
  }, [pages]);

  useEffect(() => {
    setLogoFailed(false);
  }, [settings?.logo]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMegaMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    return () => {
      if (megaTimeoutRef.current) clearTimeout(megaTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getDestinations({ limit: 24 });
        if (!cancelled && Array.isArray(res?.data)) setDestinations(res.data);
      } catch {
        /* non-blocking */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const isActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);
  const openMega = () => {
    if (megaTimeoutRef.current) clearTimeout(megaTimeoutRef.current);
    setMegaMenuOpen(true);
  };
  const closeMegaDelayed = () => {
    if (megaTimeoutRef.current) clearTimeout(megaTimeoutRef.current);
    megaTimeoutRef.current = setTimeout(() => setMegaMenuOpen(false), 160);
  };
  const siteName = settings?.siteName || 'Travel Solution';

  const isHomeRoute =
    location.pathname === '/' ||
    /^\/tour-packages\/[^/]+$/.test(location.pathname) ||
    /^\/destinations\/[^/]+$/.test(location.pathname);
  const isTransparent = isHomeRoute && !scrolled && !megaMenuOpen && !mobileOpen;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isTransparent
          ? 'bg-transparent border-b border-transparent'
          : 'bg-white/95 backdrop-blur-md shadow-md border-b border-slate-200/80'
      }`}
    >
      <TopHeaderBar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 sm:h-18 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            {settings?.logo && !logoFailed ? (
              <div
                className={`rounded-xl px-2 py-1 transition-all duration-300 ${
                  isTransparent ? 'bg-white/95 shadow-sm' : 'bg-transparent'
                }`}
              >
                <img
                  src={resolveMediaUrl(settings.logo)}
                  alt={siteName}
                  className="h-8 w-auto object-contain"
                  onError={() => setLogoFailed(true)}
                />
              </div>
            ) : (
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors duration-300 ${
                  isTransparent
                    ? 'bg-white/15 backdrop-blur-sm text-white border border-white/25'
                    : 'bg-brand-primary text-white'
                }`}
              >
                <Compass className="w-5 h-5" />
              </div>
            )}
            <span
              className={`font-extrabold text-base sm:text-lg tracking-tight transition-colors duration-300 ${
                isTransparent ? 'text-white drop-shadow-sm' : 'text-slate-900'
              }`}
            >
              {siteName}
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {navLinks.map((item) =>
              item.hasMegaMenu ? (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={openMega}
                  onMouseLeave={closeMegaDelayed}
                >
                  <Link
                    to={item.to}
                    onFocus={openMega}
                    className={`px-3.5 py-2 rounded-full text-sm font-semibold inline-flex items-center gap-1 transition-colors ${
                      isTransparent
                        ? isActive(item.to) || megaMenuOpen
                          ? 'text-white bg-white/20 backdrop-blur-sm'
                          : 'text-white/90 hover:text-brand-secondary hover:bg-white/15'
                        : isActive(item.to) || megaMenuOpen
                        ? 'text-brand-primary bg-brand-primary/10'
                        : 'text-slate-700 hover:text-brand-secondary hover:bg-slate-50'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        megaMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </Link>
                </div>
              ) : (
                <Link
                  key={item.id}
                  to={item.to}
                  className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${
                    isTransparent
                      ? isActive(item.to)
                        ? 'text-white bg-white/20 backdrop-blur-sm'
                        : 'text-white/90 hover:text-brand-secondary hover:bg-white/15'
                      : isActive(item.to)
                      ? 'text-brand-primary bg-brand-primary/10'
                      : 'text-slate-700 hover:text-brand-secondary hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>

          <div className="flex items-center gap-3">
            {contactCta && (
              <Link
                to={contactCta.to}
                className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-brand-primary hover:bg-brand-secondary text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
              >
                {contactCta.label}
              </Link>
            )}
            {(navLinks.length > 0 || contactCta) && (
              <button
                type="button"
                className={`lg:hidden p-2 rounded-xl border transition-colors ${
                  isTransparent
                    ? 'border-white/30 text-white hover:bg-white/15'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full-width Destinations Mega Menu directly under the navbar */}
      <DestinationMegaMenu
        isOpen={megaMenuOpen}
        destinations={destinations}
        onClose={() => setMegaMenuOpen(false)}
        onMouseEnter={openMega}
        onMouseLeave={closeMegaDelayed}
      />

      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-1 shadow-lg">
          {navLinks.map((item) => (
            <Link
              key={item.id}
              to={item.to}
              className={`block px-4 py-2.5 rounded-xl text-sm font-semibold ${
                isActive(item.to)
                  ? 'bg-brand-primary/10 text-brand-primary'
                  : 'text-slate-700 hover:text-brand-secondary hover:bg-slate-50'
              }`}
            >
              {item.label}
            </Link>
          ))}
          {contactCta && (
            <Link
              to={contactCta.to}
              className="block mt-3 text-center px-4 py-3 rounded-full bg-brand-primary hover:bg-brand-secondary transition-colors text-white text-sm font-bold"
            >
              {contactCta.label}
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
