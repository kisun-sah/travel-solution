# Travel CMS Implementation Plan

**Repository:** `https://github.com/kisun-sah/travel-solution.git`  
**Branch:** `feat/public-popup-responsive-audit`  
**Baseline Commit:** `91f72d0dccb17c5c7bc5c152c2d9992e51a66e3a`  
**Scope:** Backend + Admin CMS only (**public frontend remains untouched in this phase**).  
**Status:** Audit complete — awaiting approval before modifying any application source code.

---

## 1. Current Architecture (Verified)

### Stack
- **Frontend:** React 18, Vite 6 (dual entry: `index.html` public + `admin.html` admin), React Router 7, Tailwind CSS 3, Framer Motion 11, Lucide icons, Tiptap rich text editor.
- **Backend:** Node.js ESM, Express 4, MongoDB / Mongoose 8, `express-session` + `connect-mongo`, `sanitize-html`, `@google/genai`, `supertest` / `node:test`.
- **API Conventions:** `/api/v1/*` authenticated admin endpoints (`requireAuth` + `requirePermission`) and `/api/v1/public/*` read-only endpoints. Standard envelope `{ success, data, meta }` / `{ success: false, error: { code, message } }`.

### Existing Completed Backend Travel Work (in commit `91f72d0`)
The following backend files are **already implemented and non-empty**:
- **Models:**
  - `server/src/models/Destination.js` (3,306 bytes)
  - `server/src/models/PackageCategory.js` (1,147 bytes)
  - `server/src/models/TravelPackage.js` (6,204 bytes)
  - `server/src/models/ContactSubmission.js` (extended with optional `packageRef`, `packageSlug`, `packageTitle`, `preferredTravelDate`, `travelerCount`)
  - `server/src/models/SeoAuditLog.js` (extended with `breakdown.destinations` and `breakdown.packages`)
  - `server/src/models/AiSettings.js` (default `enabledModules` includes `'destination'` and `'package'`)
- **Controllers & Routes:**
  - `server/src/controllers/destinationsController.js` (22,035 bytes) & `server/src/routes/destinationsRoutes.js` (961 bytes)
  - `server/src/controllers/packagesController.js` (44,641 bytes) & `server/src/routes/packagesRoutes.js` (1,535 bytes)
  - Mounted in `server/src/routes/index.js` (`/destinations`, `/packages`) and `server/src/routes/publicRoutes.js` (`/destinations`, `/destinations/:slug`, `/packages`, `/packages/:slug`)
- **Integrations:**
  - `server/src/controllers/contactController.js` (validates package references, `enquiryType` filter, extended CSV export)
  - `server/src/controllers/dashboardController.js` (counts + search map for `destination`/`package`)
  - `server/src/controllers/mediaController.js` (delete reference checks cover `Destination` & `TravelPackage`)
  - `server/src/controllers/seoController.js` (sitemap includes `/destinations/*` and `/packages/*` where primary destination is published)
  - `server/src/services/seoAuditService.js` (audits published destinations & visible packages)
  - `server/src/services/crmToolsService.js` (`MODULE_DEFINITIONS` includes `destination` and `package`)
  - `server/src/controllers/aiStudioController.js` (`CRUD_MODULES` includes `'destination'`, `'package'`)
  - `server/src/utils/seed.js` (idempotent `$addToSet` permissions for `destinations:*` and `packages:*`; legacy IT demo gated behind `SEED_LEGACY_AGENCY_DEMO=true`)
  - `server/src/utils/seedTravelDemo.js` & `server/src/utils/migrateToTravel.js` (dry-run-capable)
  - `server/src/docs/openapi.json` (documents travel endpoints)

### Legacy Collections Preserved Intact
- `Service`, `PortfolioItem` (`project` / `product`), `PortfolioCategory`, `Technology`, `JobVacancy`, `JobApplication`, `GalleryAlbum`, `GalleryImage`, `BlogPost`, `Page`, `Slider`, `Popup`, `Testimonial`, `TeamMember`, `Partner`, `FAQ`.

---

## 2. Existing Problems & Dependencies (Verified)

1. **`server/src/services/crmWriteDispatcher.js` is NOT yet registered for `destination` or `package`:**
   - Searching for `destination|package` returned 0 matches.
   - AI Studio read/search (`crmToolsService.js`) knows about `destination`/`package`, and `CRUD_MODULES` includes them, but draft validation, schema templates, persistence, intent detection, and truthfulness rules in `crmWriteDispatcher.js` are still missing.
2. **Admin tracked files are still un-wired in commit `91f72d0`:**
   - `frontend/src/admin/components/layout/Sidebar.jsx` still displays `Products`, `All Products`, `Create Product`, `Services`, `Categories`, `Technologies` (gated on `services:read`).
   - `frontend/src/admin/components/layout/AppLayout.jsx` only had whitespace changes in `91f72d0`; it does NOT yet lazy-load or route `DestinationsView`, `DestinationFormView`, `TravelPackagesView`, `PackageFormView`, or `PackageCategoriesView`.
   - `frontend/src/admin/features/contacts/ContactsView.jsx` does NOT yet display `packageTitle`/`packageSlug`, `preferredTravelDate`, `travelerCount`, or an `enquiryType` filter.
3. **Audited API mismatches in legacy `frontend/src/admin/features/portfolio/ProjectsProductsView.jsx` (verified):**
   - Line 61: calls `api.get('/projects-products/stats')` instead of `/projects-products/dashboard` (and reads keys `live`, `inDevelopment`, `featured` vs `liveItems`, `inDevelopmentItems`, `featuredItems`).
   - Line 88: sends query param `itemType: typeFilter` instead of `type: typeFilter`.
   - Lines 177 & 198: call `api.post('/projects-products/bulk', ...)` with nested `payload: { status }` instead of `api.patch('/projects-products/bulk', { action, ids, status })`.
4. **Hardcoded Render URLs in `frontend/src/admin/lib/api.js`:**
   - Check/remove any hardcoded `kbrdigital.onrender.com` / `kbr-digital-api.onrender.com` fallback in favor of `VITE_BACKEND_URL` / `VITE_API_URL` and same-origin `/api/v1`.
5. **No local MongoDB running in sandbox:**
   - Unit/schema/route tests can run offline via `node:test`, while full MongoDB integration tests (`npm run test:server`) must be run locally against an active MongoDB instance.

---

## 3. Empty-File Investigation (All 13 Zero-Byte Files)

No existing file in `frontend/src/` or `server/src/` currently imports any of these 13 zero-byte files (verified by repository-wide `Select-String`).

| File | Category | Expected Responsibility | Phase Action |
|---|---|---|---|
| `frontend/src/admin/features/destinations/DestinationsView.jsx` | **Admin (In Scope)** | Destinations list table with search, country/region/status filters, pagination, publish toggle, linked package count, confirmed soft delete. | **Implement in Step 4** |
| `frontend/src/admin/features/destinations/DestinationFormView.jsx` | **Admin (In Scope)** | 7-section editor (`Basic`, `Location`, `Travel Information`, `Highlights`, `Media Gallery`, `SEO`, `Publishing`), gallery picker, read-only linked packages, archive warning. | **Implement in Step 4** |
| `frontend/src/admin/features/packages/TravelPackagesView.jsx` | **Admin (In Scope)** | Tour packages list table with `/packages/dashboard` stats, search, destination/category/status filters, pagination, duplicate as draft, featured toggle, bulk actions via `PATCH /packages/bulk`. | **Implement in Step 4** |
| `frontend/src/admin/features/packages/PackageFormView.jsx` | **Admin (In Scope)** | 9-tab editor (`Basic & Destination`, `Pricing & Duration`, `Itinerary`, `Trip Details`, `Gallery`, `Reviews`, `FAQs`, `SEO`, `Publishing`), destination selector, day reordering, inclusions/exclusions, unsaved-change warning. | **Implement in Step 4** |
| `frontend/src/admin/features/packages/PackageCategoriesView.jsx` | **Admin (In Scope)** | CRUD UI for scoped `/api/v1/packages/categories` taxonomy. | **Implement in Step 4** |
| `server/tests/travelConversion.test.js` | **Test (In Scope)** | Offline `node:test` suite verifying schemas, `validatePackagePayload`, slug normalization, static-before-`/:id` route ordering, `ContactSubmission`, `SeoAuditLog`, `AiSettings`, `MODULE_DEFINITIONS`, and `crmWriteDispatcher` intent detection. | **Implement in Step 5** |
| `frontend/src/public/components/layout/DestinationMegaMenu.jsx` | Public (Out of Scope) | Grouped-by-country destination mega menu. | **Leave untouched** |
| `frontend/src/public/pages/DestinationsPage.jsx` | Public (Out of Scope) | Public `/destinations` listing page. | **Leave untouched** |
| `frontend/src/public/pages/DestinationDetailPage.jsx` | Public (Out of Scope) | Public `/destinations/:slug` detail page. | **Leave untouched** |
| `frontend/src/public/pages/PackagesPage.jsx` | Public (Out of Scope) | Public `/packages` listing page. | **Leave untouched** |
| `frontend/src/public/pages/PackageDetailPage.jsx` | Public (Out of Scope) | Public `/packages/:slug` detail page. | **Leave untouched** |
| `frontend/src/public/utils/packageHelpers.js` | Public (Out of Scope) | Pure duration/price/group-size/WhatsApp/JSON-LD helpers. | **Leave untouched** |
| `frontend/test/packageHelpers.test.js` | Public Test (Later) | Unit tests for `packageHelpers.js`. | **Leave untouched** |

---

## 4. Proposed Database Schemas (Verified Against Existing Models)

### `Destination` (`destinations` collection — already created)
- `title` (required, trimmed), `slug` (required, unique, lowercase, indexed)
- `shortDescription`, `content` (sanitized rich HTML)
- `country`, `region`, `city` (indexed), `mapUrl`
- `bestSeason`, `climateNotes`, `travelTips`
- `highlights[]` (`title`, `description`, `order`)
- `featuredImage`, `gallery[]` (`url`, `caption`, `altText`, `order`)
- `status` (`draft | published | archived`, default `draft`), `featured`, `order`
- `seo` (shared SEO sub-schema), `timestamps`, soft delete (`isDeleted`, `deletedAt`, `deletedOriginalSlug`), `createdBy`, `updatedBy`
- **Indexes:** `{ status: 1, isDeleted: 1, order: 1 }`, `{ country: 1, region: 1, status: 1, isDeleted: 1 }`.

### `PackageCategory` (`packagecategories` collection — already created)
- `name` (required), `slug` (required, unique, lowercase), `description`, `icon`, `status` (`active | inactive`), `order`, soft delete fields.

### `TravelPackage` (`travelpackages` collection — already created)
- `title` (required), `slug` (required, unique, lowercase, indexed)
- `shortDescription`, `fullDescription` (sanitized rich HTML)
- `category`, `tripStyle`
- `primaryDestination` (required `ObjectId` ref `Destination`, indexed)
- `additionalDestinations[]` (ordered `ObjectId` refs `Destination`)
- `durationDays` (int ≥ 1), `durationNights` (int ≥ 0)
- `startingPrice` (number ≥ 0 or `null`), `currency` (3-letter ISO), `priceUnit` (`per person | per group`)
- `groupSize` (`min`, `max`; `min <= max`), `difficulty` (`'' | easy | moderate | challenging | extreme`)
- `highlights[]` (`title`, `description`, `order`)
- `itinerary[]` (unique positive `dayNumber`, `title`, sanitized `description`, `meals`, `accommodation`)
- `inclusions[]`, `exclusions[]`, `departureInfo`
- `featuredImage`, `gallery[]` (`url`, `caption`, `altText`, `order`)
- `reviews[]` (`travelerName`, `travelerOrigin`, `rating` 1–5, `quote`, `tripDate`, `reviewerPhoto`, `isFeatured`)
- `faqs[]` (`question`, `answer`, `order`)
- `enquiryCtaLabel`, `status` (`draft | published | archived`), `isFeatured`, `order`, `publishedAt`
- `seo`, `timestamps`, soft delete fields, `createdBy`, `updatedBy`.

### `ContactSubmission` (extended — already created)
- Preserves all generic contact fields.
- Adds optional `packageRef` (`ObjectId` ref `TravelPackage`), `packageSlug`, `packageTitle`, `preferredTravelDate`, `travelerCount`.

---

## 5. Backend API Plan

| Method | Path | Auth / Permission | Status |
|---|---|---|---|
| `GET` | `/api/v1/destinations/meta/locations` | `destinations:read` | Done |
| `GET` | `/api/v1/destinations` | `destinations:read` | Done |
| `GET` | `/api/v1/destinations/:id` | `destinations:read` | Done |
| `POST` | `/api/v1/destinations` | `destinations:create` | Done |
| `PUT` | `/api/v1/destinations/:id` | `destinations:update` | Done |
| `DELETE` | `/api/v1/destinations/:id` | `destinations:delete` | Done |
| `GET` | `/api/v1/packages/dashboard` | `packages:read` | Done |
| `GET/POST/PUT/DELETE` | `/api/v1/packages/categories(/:id)` | `packages:read\|create\|update\|delete` | Done |
| `PATCH` | `/api/v1/packages/bulk` | `packages:update` | Done |
| `GET` | `/api/v1/packages` | `packages:read` | Done |
| `GET` | `/api/v1/packages/:id` | `packages:read` | Done |
| `POST` | `/api/v1/packages` | `packages:create` | Done |
| `POST` | `/api/v1/packages/:id/duplicate` | `packages:create` | Done |
| `PUT` | `/api/v1/packages/:id` | `packages:update` | Done |
| `DELETE` | `/api/v1/packages/:id` | `packages:delete` | Done |
| `GET` | `/api/v1/public/destinations(/:slug)` | Public (published only) | Done |
| `GET` | `/api/v1/public/packages(/:slug)` | Public (published + published primaryDest) | Done |
| `POST` | `/api/v1/public/contact` | Public (validated + honeypot) | Done |

**Remaining backend gap to complete in Step 1:**
- Update `server/src/services/crmWriteDispatcher.js` to register `destination` and `package` validation, schema templates, persistence, intent aliases, and anti-fabrication rules.

---

## 6. Admin UI Implementation Plan

1. **Destinations Module:**
   - Implement `DestinationsView.jsx` (reusing `DataTable`, `StatusBadge`, `ConfirmDialog`).
   - Implement `DestinationFormView.jsx` (reusing `FormPageShell`, `RichTextEditor`, `MediaPickerModal`, `SEOPanel`).
2. **Tour Packages Module:**
   - Implement `TravelPackagesView.jsx` (stats from `/packages/dashboard`, filters, duplicate, featured toggle, bulk `PATCH /packages/bulk`).
   - Implement `PackageFormView.jsx` (9 tabs, destination selector, additional stops, itinerary day add/remove/reorder, inclusions/exclusions, gallery, reviews, FAQs, SEO, publishing).
   - Implement `PackageCategoriesView.jsx` (scoped taxonomy CRUD).
3. **Navigation, Routing & Existing Fixes:**
   - Update `Sidebar.jsx` to replace `Products` / `Services` menu entries with `Tour Packages` (`All Tour Packages`, `Create Package`, `Package Categories`) and `Destinations` (using `packages:*` / `destinations:*` permissions). Keep legacy routes reachable directly if needed.
   - Update `AppLayout.jsx` to lazy-load and route `destinations`, `packages`, and `package-categories`.
   - Update `ContactsView.jsx` to show package context, travel date, traveler count, and `enquiryType` filter.
   - Fix `ProjectsProductsView.jsx` API mismatches (`/dashboard`, `type`, `PATCH /bulk`).
   - Clean any hardcoded Render URLs in `frontend/src/admin/lib/api.js`.

---

## 7. Data Safety & Migration Strategy

- `Service` and `PortfolioItem` collections remain **100% intact** — no renames, no drops, no deletions.
- `PortfolioCategory` and `Technology` are **NOT renamed**; `PackageCategory` provides an isolated taxonomy for tour packages.
- `seed.js` merges `destinations:*` and `packages:*` via `$addToSet` so existing custom role assignments are never overwritten.
- Sample travel data (`seedTravelDemo.js`) is dev-only and refuses to write when `NODE_ENV=production`.
- Legacy staging (`migrateToTravel.js`) defaults to dry-run and only copies drafts with `noindex, nofollow` when explicitly run with `--apply --confirm-drafts`.

---

## 8. Testing Strategy

- **Offline Unit & Contract Suite (`server/tests/travelConversion.test.js`):**
  - Slug normalization, `Destination` / `TravelPackage` / `PackageCategory` / `ContactSubmission` schema validation, `validatePackagePayload` rules (draft vs publish, duration, price, group size, duplicate destination, unique itinerary days, HTML sanitization, unsafe URL rejection), Express route ordering (static before `/:id`), `SeoAuditLog` breakdown, `AiSettings` defaults, `MODULE_DEFINITIONS`, and `detectAssistantCrudIntent`.
- **Existing Frontend Tests:** `npm test --prefix frontend` (without touching `packageHelpers.test.js` in this phase).
- **Production Build:** `npm run build` (must succeed cleanly with zero errors and emit all 5 admin travel chunks).
- **Local MongoDB Integration (post-approval, on developer machine):** `npm run test:server` with MongoDB running to verify real DB queries, RBAC, soft deletes, pagination, bulk updates, media reference checks, and sitemap output.

---

## 9. Step-by-Step Implementation Order (Upon Approval)

1. **Backend completion:** Register `destination` and `package` in `server/src/services/crmWriteDispatcher.js` and verify `destinationsController.js` / `packagesController.js` audit calls.
2. **Admin UI views:** Implement the 5 zero-byte admin view files (`DestinationsView.jsx`, `DestinationFormView.jsx`, `TravelPackagesView.jsx`, `PackageFormView.jsx`, `PackageCategoriesView.jsx`).
3. **Admin wiring & bug fixes:** Update `Sidebar.jsx`, `AppLayout.jsx`, `ContactsView.jsx`, `ProjectsProductsView.jsx`, and `admin/lib/api.js`.
4. **Tests:** Implement `server/tests/travelConversion.test.js`.
5. **Verification:** Run `node --test server/tests/sanitizer.test.js server/tests/travelConversion.test.js`, `npm test --prefix frontend`, and `npm run build`. Report exact results and await approval before touching any public frontend files.

---

## 10. Rollback Strategy

- **Source code:** All changes will remain strictly on `feat/public-popup-responsive-audit` above baseline commit `91f72d0dccb17c5c7bc5c152c2d9992e51a66e3a`. Rollback is clean by reverting the phase commit(s) without affecting `original-cms` (`Master-Admin-CMS.git`).
- **Database:** New collections (`destinations`, `packagecategories`, `travelpackages`) are purely additive. Legacy `services`, `portfolioitems`, `portfoliocategories`, and `technologies` collections remain untouched.
- **Public frontend:** Zero public frontend files will be modified in this phase, so the live public site behavior remains completely unchanged.
