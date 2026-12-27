# Public Website Audit — Travel Solution

**Date:** 2026-12-27  
**Repository:** `Travel Solution` (React 18 + Vite dual public/admin + Express 4 + MongoDB/Mongoose)

## 1. Verified Architecture

- **Frontend:** React 18, Vite 6 (`index.html` public entry, `admin.html` admin entry), React Router v6, Tailwind CSS (`brand-primary` / `brand-secondary` mapped to `--brand-primary` / `--brand-secondary` CSS custom properties), Framer Motion, Lucide icons.
- **Backend:** Express 4 (Node ESM), MongoDB + Mongoose, session auth + RBAC, soft deletes, sanitized rich HTML, REST API under `/api/v1`.
- **CMS → Public Theme Flow:** Admin → Site Settings updates `primaryColor` / `secondaryColor` → `CmsContext.jsx` applies `--brand-primary` and `--brand-secondary` on `:root` and `document.body` and listens to `cms:branding-updated`.

## 2. CMS-to-Public Route & API Mapping

| Public Route | Page Component | Public API / Data Source | Status |
|---|---|---|---|
| `/` | `HomePage.jsx` | `getSliders()`, `getDestinations({ featured: 'true', limit: 9 })`, `getPackages({ featured: 'true', limit: 5 })`, `getPartners()`, `getGalleryAlbums()`, `getGalleryImages()`, `getTestimonials()`, `getBlogs()`, `getTeam()`, `getFaqs()` | Active |
| `/destinations` | `DestinationsPage.jsx` | `getDestinations({ page, limit, search, country, region })` | Needs `resolveMediaUrl` + brand tokens |
| `/destinations/:slug` | `DestinationDetailPage.jsx` | `getDestinationBySlug(slug)` | Needs `resolveMediaUrl` + brand tokens |
| `/tour-packages` & `/packages` | `PackagesPage.jsx` | `getPackages({ page, limit, sort, search, destination, category, difficulty, maxDays, maxPrice })` | Active |
| `/tour-packages/:slug` & `/packages/:slug` | `PackageDetailPage.jsx` | `getPackageBySlug(slug)` | Active (cover + 5-photo strip + timeline itinerary + lightbox) |
| `/blogs` & `/blog` | `BlogPage.jsx` | `getBlogs()` | Active |
| `/blogs/:slug` & `/blog/:slug` | `BlogDetailPage.jsx` | `getBlogBySlug(slug)` | Active |
| `/events` | `DynamicPageView.jsx` (`forcedSlug="events"`) | `getPageBySlug('events')` | Active |
| `/about` & `/about-us` | `AboutPage.jsx` | `getPageBySlug('about-us')` / settings | Has `'KBR Digital'` fallback |
| `/contact` | `ContactPage.jsx` | `POST /api/v1/public/contact` | Active |

## 3. Issues Found During Audit

1. **Obsolete Agency Fallbacks in Layout & Context:**
   - `Footer.jsx`: hardcoded `defaultServices` (`/services/...`), `/portfolio` quick link, `'01-4546038'`, `'info@globalhelpfoundation.org.np'`, `'GLOBAL SERVICE TRAVEL & IT SOLUTIONS'`, IT bio, IT WhatsApp message, and hardcoded `bg-[#1E3A8A]`.
   - `TopHeaderBar.jsx`: hardcoded `'9700278569'`, `'kbrdigital@gmail.com'`, and `'Schedule a Consultation'`.
   - `CmsContext.jsx`: fallback tagline `'IT, AI & Web Dev Studio'`.
   - `HeroBanner.jsx`: fallback CTA links pointing to `/services` and obsolete Case C `'AI-Powered Digital Marketing'` agency hero.
   - `AboutPage.jsx` and `NotFoundPage.jsx`: fallback `'KBR Digital'` brand string.
2. **Missing `resolveMediaUrl()` on Destination Pages:**
   - `DestinationsPage.jsx` and `DestinationDetailPage.jsx` rendered raw `featuredImage` / `gallery[].url` / `relatedPackages[].featuredImage` without `resolveMediaUrl()`, which breaks local `/uploads/...` images when served from a different origin.
3. **Inconsistent Hardcoded Teal/Blue Colors:**
   - Several older pages/components used hardcoded `teal-*` / `#1E3A8A` instead of dynamic `brand-primary` / `brand-secondary`.
4. **Legacy Agency Components:**
   - Several agency-only home components remain on disk (`AboutUsAgencySection.jsx`, `AiAutomationSection.jsx`, `ProcessSection.jsx`, `ProfessionalSkillsMarquee.jsx`, `Service3dCarousel.jsx`, `ShortPortfolioSection.jsx`, `StatsStrip.jsx`, `WhyChooseUsSection.jsx`, `BottomCtaBanner.jsx`). These are **not** rendered on `HomePage.jsx`; they will be verified for zero imports before any removal.
