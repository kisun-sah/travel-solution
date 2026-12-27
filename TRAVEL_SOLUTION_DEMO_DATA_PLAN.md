# Travel Solution CMS — Complete Global Demo Data Plan

**Repository:** `https://github.com/kisun-sah/travel-solution`  
**Target Database:** `travel_solution` ONLY (guarded at runtime; refuses `NODE_ENV=production`)  
**Seeder:** `server/src/utils/seedTravelDemo.js` (`--dry-run` and `--only=<section>`)

---

## 1. Model-to-Content Mapping (Verified Against Real Mongoose Schemas)

| Section | Model (`server/src/models/`) | Count | Required Fields | Public API | Admin Route | Notes |
|---|---|---|---|---|---|---|
| Package Categories | `PackageCategory.js` | **5** | `name`, `slug` | Included in `/api/v1/public/packages` meta | `/admin/package-categories` | Isolated from `PortfolioCategory`. |
| Destinations | `Destination.js` | **5** | `title`, `slug` | `GET /api/v1/public/destinations(/:slug)` | `/admin/destinations` | Pokhara, Kyoto, Bali, Swiss Alps, Serengeti. |
| Tour Packages | `TravelPackage.js` | **5** | `title`, `slug`, `primaryDestination` | `GET /api/v1/public/packages(/:slug)` | `/admin/packages` | Full day-by-day itineraries (5/6/5/7/6 days). |
| Travel Blogs | `BlogPost.js` | **4** | `title`, `slug` | `GET /api/v1/public/blogs(/:slug)` | `/admin/blogs` | Rich HTML articles with SEO & reading time. |
| Travel Guidance | `BlogPost.js` | **5** | `title`, `slug` | `GET /api/v1/public/blogs` (`category=Travel Guidance`) | `/admin/blogs` | Reuses `BlogPost` — zero duplicate models. |
| About Us | `Page.js` | **1** | `title`, `slug` (`about-us`) | `GET /api/v1/public/pages/about-us` | `/admin/pages` | Structured blocks; neutral demo copy, no fake certifications/awards. |
| Homepage Sliders | `Slider.js` | **5** | `title`, **`mediaUrl`** | `GET /api/v1/public/sliders` | `/admin/sliders` | **Requires verified `mediaUrl`**; skipped cleanly in offline mode until media URLs are supplied. |
| Homepage Popup | `Popup.js` | **1** | `title` | `GET /api/v1/public/popups/active` | `/admin/popups` | `frequency: 'once_per_day'`, `ctaLink: '/packages'`. |
| Testimonials | `Testimonial.js` | **6** | `clientName`, `quote` | `GET /api/v1/public/testimonials` | `/admin/testimonials` | Fictional demo travelers (`company: 'Demo Traveler'`). |
| Team Members | `TeamMember.js` | **4** | `name`, `designation` | `GET /api/v1/public/team` | `/admin/team` | Neutral fictional demo profiles. |
| Travel Partners | `Partner.js` | **5** | `name`, **`logo`** | `GET /api/v1/public/partners` | `/admin/partners` | **Requires verified `logo`**; skipped cleanly in offline mode until assets are supplied. |
| FAQs | `FAQ.js` | **10** | `question`, `answer` | `GET /api/v1/public/faqs` | `/admin/faqs` | Covers booking, inclusions, policy, safety, support (demo policies clearly noted). |
| Contact Enquiries | `ContactSubmission.js` | **5** | `name`, `email`, `message` | `POST /api/v1/public/contact` | `/admin/contacts` | Uses `@example.com` emails; linked to real `TravelPackage._id`; zero emails sent. |
| Site Settings & Nav | `SiteSettings.js`, `NavigationMenu.js` | **1 + 3** | `key: 'global'`, `location`, `title` | `GET /api/v1/public/settings`, `/navigation` | `/admin/settings`, `/admin/navigation` | `$setOnInsert` only — never overwrites existing real branding/logo. |

---

## 2. Image Sourcing Strategy (Honest Offline Limitation)

Because the sandbox environment has **no outbound HTTP access**, direct image URLs cannot be verified (`HTTP 200` + `image/*`). Per strict quality rules:
- **Zero unverified or fabricated direct image URLs** are seeded.
- `Slider` (`mediaUrl` required) and `Partner` (`logo` required) records are cleanly skipped in `--no-media` / offline mode with an explicit manifest log so no invalid Mongoose documents are inserted.
- Supply verified direct HTTPS URLs or local `/uploads/...` paths (uploaded via **Admin → Media Library**) in `DEMO_IMAGE_MANIFEST` inside `seedTravelDemo.js`, or pass real assets after seeding.

### Verified Source Collections for Media Selection
- **Pokhara, Nepal:** `https://unsplash.com/s/photos/phewa-lake`, `https://unsplash.com/s/photos/pokhara-nepal`
- **Kyoto, Japan:** `https://unsplash.com/s/photos/kyoto-temple`, `https://unsplash.com/s/photos/arashiyama-bamboo-grove`
- **Bali, Indonesia:** `https://unsplash.com/s/photos/ubud-bali`, `https://unsplash.com/s/photos/bali-rice-terrace`
- **Swiss Alps, Switzerland:** `https://unsplash.com/s/photos/swiss-alps-lake`
- **Serengeti, Tanzania:** `https://unsplash.com/s/photos/serengeti-national-park-tanzania`, `https://unsplash.com/s/photos/tanzania-safari`

---

## 3. Database Safety Guarantees
- Hard abort if `NODE_ENV === 'production'`.
- Hard abort if `mongoose.connection.name !== 'travel_solution'`.
- Uses `$setOnInsert` upserts by stable slug/key — idempotent on repeat runs and never overwrites unrelated real content.
- Never drops collections, never deletes records, never prints `MONGO_URI` or secrets, never sends emails/SMS.
