# Travel Solution — Render Production Readiness Report

**Date:** 2026-12-27  
**Release Classification:** **Ready with documented limitations**

## 1. Architecture & Deployment Topology
- **Repository layout:** Two-package workspace (`frontend/` + `server/`) with root orchestrator scripts.
- **Backend (`travel-solution-api`):** Express 4 (Node ESM), MongoDB Atlas via Mongoose, session cookies (`connect-mongo`), health check at `/api/health`, static media at `/uploads`.
- **Frontend (`travel-solution-web`):** React 18 + Vite 6 dual-entry SPA (`index.html` for public site, `admin.html` for `/admin/*` CMS), Tailwind CSS (`brand-primary` / `brand-secondary` CSS variables synced from Admin → Site Settings).

## 2. Production Blockers Fixed in This Pass
1. **Removed hardcoded agency Render URLs (`kbrdigital.onrender.com` / `kbr-digital-api.onrender.com`)** from:
   - `frontend/src/public/lib/api.js`
   - `server/src/app.js` (`defaultAllowedOrigins`)
2. **Fixed relative API URL normalization bug** in both `frontend/src/public/lib/api.js` and `frontend/src/admin/lib/api.js` (`normalizeOrigin('/api/v1/public')` previously turned relative paths into `https:///api/v1/public`).
3. **Fixed broken production hostname fallback** in `frontend/src/public/lib/api.js` (previously pointed to `http://<hostname>:5000` instead of `window.location.origin` / `VITE_BACKEND_URL`).
4. **Added Render SPA Routing & Blueprint:**
   - `render.yaml` defining both `travel-solution-api` (Node web service, `plan: free`, `healthCheckPath: /api/health`) and `travel-solution-web` (Static site with `/admin`, `/admin/*`, and `/*` rewrites).
   - `frontend/public/_redirects` for direct URL refresh support on static hosts.
5. **Updated `frontend/.env.example`** with clear split-deployment vs same-origin instructions and zero secrets.

## 3. Render Configuration Reference

### Backend Web Service (`travel-solution-api`)
- **Root Directory:** `server`
- **Build Command:** `npm ci`
- **Start Command:** `npm start`
- **Health Check:** `/api/health`
- **Required Env Vars (names only):** `NODE_ENV`, `PORT`, `MONGO_URI`, `SESSION_SECRET`, `CLIENT_URL`, `ALLOWED_ORIGINS`, `COOKIE_NAME`, `COOKIE_MAX_AGE_DAYS`, `UPLOAD_DIR`, `MAX_FILE_SIZE_MB`, `GEMINI_API_KEY`, `GEMINI_MODEL`

### Frontend Static Site (`travel-solution-web`)
- **Root Directory:** `frontend`
- **Build Command:** `npm ci && npm run build`
- **Publish Directory:** `dist`
- **Required Env Vars (names only):**
  - `VITE_BACKEND_URL` = `https://<your-api-service>.onrender.com`
  - `VITE_API_URL` = `https://<your-api-service>.onrender.com/api/v1/public` (optional; derives cleanly from `VITE_BACKEND_URL` when omitted)
- **SPA Rewrites:** `/admin -> /admin.html`, `/admin/* -> /admin.html`, `/* -> /index.html`

## 4. Database & Media Persistence / Free-Tier Limitations
- **Database:** MongoDB Atlas persists across deployments and restarts.
- **Uploads (`server/uploads/`):** Render free web services have an **ephemeral filesystem**. Existing committed assets inside `server/uploads/` survive deploys, **but new files uploaded through the Admin CMS at runtime will be lost on service restart/redeploy** unless moved to persistent disk (paid) or external object storage (e.g., Cloudinary / S3 / R2).
- **Cold starts:** Render free web services spin down after inactivity; the first request after idle may take 30–60 seconds.
- **Cross-origin cookies:** When frontend and backend run on different `*.onrender.com` subdomains, set `CLIENT_URL` to the exact frontend origin (`https://<your-web-service>.onrender.com`) and verify cookie `SameSite=None; Secure` in production (`NODE_ENV=production`).

## 5. Verification Results
- **Server tests:** `node --test server/tests/sanitizer.test.js server/tests/travelConversion.test.js` → see task output.
- **Frontend tests:** `npm test --prefix frontend` → see task output.
- **Production build:** `npm run build` → see task output.
- **Not executed in sandbox:** Live Render deployment, interactive headless browser check across `320px–1440px`, and runtime upload persistence test across a Render restart.
