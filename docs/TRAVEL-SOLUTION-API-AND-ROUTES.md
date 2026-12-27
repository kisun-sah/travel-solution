# Travel Solution — API & Routes Inventory

## Public Routes (React Router)
| URL | Component | Data Source |
|---|---|---|
| `/` | `HomePage` | `/public/sliders`, `/public/destinations`, `/public/packages`, `/public/blogs`, `/public/faqs`, `/public/testimonials`, `/public/gallery` |
| `/about`, `/about-us` | `AboutPage` | `/public/pages/about-us` |
| `/destinations` | `DestinationsPage` | `GET /api/v1/public/destinations` |
| `/destinations/:slug` | `DestinationDetailPage` | `GET /api/v1/public/destinations/:slug` |
| `/tour-packages`, `/packages` | `PackagesPage` | `GET /api/v1/public/packages` |
| `/tour-packages/:slug`, `/packages/:slug` | `PackageDetailPage` | `GET /api/v1/public/packages/:slug` |
| `/blogs`, `/blog` | `BlogPage` | `GET /api/v1/public/blogs` |
| `/blogs/:slug`, `/blog/:slug` | `BlogDetailPage` | `GET /api/v1/public/blogs/:slug` |
| `/events` | `DynamicPageView` (`forcedSlug="events"`) | `GET /api/v1/public/pages/events` |
| `/contact` | `ContactPage` | `POST /api/v1/public/contact` |

## Travel API Endpoints (`/api/v1`)
- **Public:** `GET /public/destinations`, `GET /public/destinations/:slug`, `GET /public/packages`, `GET /public/packages/:slug`, `POST /public/contact`
- **Admin Destinations (`destinations:*`):** `GET /destinations/meta/locations`, `GET /destinations`, `GET /destinations/:id`, `POST /destinations`, `PUT /destinations/:id`, `DELETE /destinations/:id`
- **Admin Tour Packages (`packages:*`):** `GET /packages/dashboard`, `GET/POST/PUT/DELETE /packages/categories(/:id)`, `PATCH /packages/bulk`, `GET /packages`, `GET /packages/:id`, `POST /packages`, `POST /packages/:id/duplicate`, `PUT /packages/:id`, `DELETE /packages/:id`
- **Admin Dashboard:** `GET /dashboard` (includes `summary.destinations`, `summary.packages`, `summary.contacts`, `recentEnquiries`, `recentDestinations`, `recentPackages`)

