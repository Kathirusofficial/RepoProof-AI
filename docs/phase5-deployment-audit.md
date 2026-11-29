# RepoProof AI — Phase 5: Production Deployment & Reliability Audit

## Executive Summary
This document provides a comprehensive production readiness audit of **RepoProof AI** prior to production deployment across the target infrastructure:
- **MongoDB Atlas**: Production database (M0/M10 managed cluster)
- **Render**: Backend Node.js/Express REST API service
- **Vercel**: Frontend React (Vite + TypeScript) single-page application
- **Google Gemini API**: Live AI analysis and technical reasoning (`gemini-3.1-flash-lite`)
- **GitHub REST API**: Public repository inspection and code extraction

The audit evaluates environment variables, build processes, API communication, CORS policies, database connectivity and fallbacks, authentication security, rate limiting, error handling, PDF generation mechanics, and health check observability.

---

## 1. Audit Scope & Component Matrix

| Component | Target Platform | Current Status | Audit Finding | Action Required |
|---|---|---|---|---|
| **Frontend Web App** | Vercel | Vite + React + TS | SPA client-side routing lacks Vercel rewrite configuration (`vercel.json`). Deep links (e.g. `/reports/:id`, `/verify/:token`) will 404 on direct page reload. | Create `frontend/vercel.json` with SPA routing rewrites. |
| **Backend API Service** | Render | Node.js + Express | CORS origin is hardcoded to static list. Lacks dynamic regex matching for Vercel preview domains (`https://*.vercel.app`). Server shutdown does not disconnect Mongoose. | Update CORS with dynamic origin validator and regex support. Add Mongoose connection teardown to `SIGTERM`/`SIGINT`. |
| **Database** | MongoDB Atlas | Mongoose ODM | Connection logic silently falls back to local MongoDB or in-memory mode if connection fails, even in production. | Enforce strict Atlas URI requirement and fatal startup refusal when `NODE_ENV === 'production'`. |
| **AI Engine** | Google Cloud / AI Studio | `@google/generative-ai` | Successfully verified with `gemini-3.1-flash-lite`. Safe heuristic fallback for unconfigured environments. | Ensure `GEMINI_API_KEY` is documented in Render env var list. |
| **Repository Integration** | GitHub REST API | Axios | Token-optional integration works. Token increases rate limits from 60 to 5,000 req/hr. Cached analysis fallback in place. | Ensure `GITHUB_TOKEN` is supported and documented for Render deployment. |
| **PDF Generation Engine** | Render (In-Memory) | `pdfkit` | PDF generation produces pure in-memory buffers; no disk filesystem writes required. Ephemeral-safe. | Fully compliant with containerized cloud environments. |

---

## 2. Environment Variables & Secret Management

### Backend Variables (`backend/.env` / Render Dashboard)

| Variable | Required | Production Value / Pattern | Sensitive | Purpose |
|---|---|---|---|---|
| `NODE_ENV` | Yes | `production` | No | Enables production optimizations, disables stack traces, enforces Atlas DB. |
| `PORT` | Yes | Dynamic (Render sets `10000` or arbitrary port) | No | Port on which Express server listens. |
| `CLIENT_URL` | Yes | `https://repoproof.vercel.app` | No | Primary frontend production domain for CORS and link generation. |
| `FRONTEND_URL` | Optional | Additional frontend URL (alias for `CLIENT_URL`) | No | Secondary CORS origin support. |
| `CORS_ORIGIN` | Optional | Comma-delimited list of allowed origins | No | Flexible multi-origin CORS configuration. |
| `MONGODB_URI` | Yes | `mongodb+srv://<user>:<pwd>@cluster0.xxx.mongodb.net/repoproof?retryWrites=true&w=majority` | **Yes** | Connection string to MongoDB Atlas production cluster. |
| `JWT_SECRET` | Yes | High-entropy random 64-char string | **Yes** | Secret used to sign and verify JWT authentication tokens. |
| `JWT_EXPIRES_IN` | Optional | `7d` | No | Expiration duration for user sessions. |
| `GEMINI_API_KEY` | Optional | `AIzaSy...` | **Yes** | Google Gemini API key for structured AI analysis and interviews. |
| `GEMINI_MODEL` | Optional | `gemini-3.1-flash-lite` | No | Gemini model identifier (cost-efficient, low-latency, stable). |
| `GITHUB_TOKEN` | Optional | `ghp_...` or fine-grained PAT | **Yes** | GitHub Personal Access Token for high-throughput repository inspection. |
| `RATE_LIMIT_WINDOW_MS` | Optional | `900000` (15 minutes) | No | Time window for API request rate limiting. |
| `RATE_LIMIT_MAX_REQUESTS`| Optional | `100` | No | Max API requests per window per IP. |

### Frontend Variables (`frontend/.env` / Vercel Dashboard)

| Variable | Required | Production Value / Pattern | Sensitive | Purpose |
|---|---|---|---|---|
| `VITE_API_URL` | Yes | `https://repoproof-backend.onrender.com/api/v1` | No | Backend API endpoint URL embedded at build time. |

### Secret Leakage Audit
- Verified that **no backend secrets** (`MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GITHUB_TOKEN`) are referenced in `frontend/src`.
- Root `.gitignore` correctly ignores `.env`, `.env.local`, `.env.*.local`, `dist/`, and `node_modules/`.
- Frontend bundles contain only client-safe code; all AI and GitHub API calls are proxied through backend endpoints.

---

## 3. Production Build Scripts & Toolchains

### Backend (`backend/package.json`)
```json
"scripts": {
  "build": "tsc",
  "start": "node dist/index.js",
  "dev": "tsx watch src/index.ts",
  "typecheck": "tsc --noEmit"
}
```
- **Build verification**: `npm run build` runs TypeScript compiler (`tsc`) and outputs compiled JavaScript and source maps to `backend/dist/`.
- **Start command**: `npm start` executes `node dist/index.js`.
- **Render compatibility**: Render natively uses `npm run build` as Build Command and `npm start` as Start Command.

### Frontend (`frontend/package.json`)
```json
"scripts": {
  "dev": "vite",
  "build": "tsc && vite build",
  "preview": "vite preview",
  "typecheck": "tsc --noEmit"
}
```
- **Build verification**: `npm run build` performs strict type checking via `tsc` followed by Vite bundle generation into `frontend/dist/`.
- **Vercel compatibility**: Vercel automatically detects Vite framework, executes `npm run build`, and serves the `dist/` output directory.

---

## 4. API Communication & Dynamic CORS Architecture

### Frontend API Client (`frontend/src/services/api.ts`)
```typescript
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
```
- Fully dynamic: When deployed on Vercel with `VITE_API_URL`, Vite replaces `import.meta.env.VITE_API_URL` at compile time.
- In local development, falls back gracefully to `http://localhost:5000/api/v1`.
- Axios interceptor attaches Bearer tokens from `localStorage.getItem('repoproof_token')`.

### Backend CORS Configuration Requirements
The backend must handle requests from:
1. Production Vercel domain (e.g. `https://repoproof.vercel.app`)
2. Preview / Branch deployment Vercel domains (e.g. `https://repoproof-git-*.vercel.app` or `https://*-repoproof.vercel.app`)
3. Configured `CLIENT_URL` / `FRONTEND_URL` / `CORS_ORIGIN`
4. Localhost (`http://localhost:5173`, `http://127.0.0.1:5173`) in non-production environments
5. Non-browser callers (curl, Render health check, server-to-server) where `origin` header is undefined.

---

## 5. MongoDB Atlas Connection & Gating Logic

### Identified Defect in Existing Code
In `backend/src/config/db.ts`:
```typescript
catch (error: any) {
  console.warn(`[DB] MongoDB connection warning: ${error.message}`);
  console.warn('[DB] Running in resilient mode. Ensure MongoDB URI is configured for persistence.');
  isConnected = false;
  return false;
}
```
In development, falling back to in-memory mode prevents disruption during offline coding. However, **in production (`NODE_ENV === 'production'`)**, silent fallback to in-memory mode would cause:
1. Silent data loss on Render service restarts or dyno sleep.
2. Inability to persist user accounts, analyses, and proof reports.
3. False appearance of a working database while running on temporary memory.

### Required Production Gating Specification
In production mode (`NODE_ENV === 'production'`):
1. `MONGODB_URI` must be defined.
2. `MONGODB_URI` must be a valid MongoDB Atlas connection string (must start with `mongodb+srv://` or contain `.mongodb.net`).
3. If `MONGODB_URI` is missing, local, or invalid, the backend must throw a fatal exception and terminate process startup with code `1`.
4. If connection to Atlas fails after retries/timeouts, the backend must throw a fatal exception and terminate process startup.
5. In-memory and local MongoDB fallbacks are strictly reserved for `NODE_ENV !== 'production'`.

---

## 6. Authentication & Security Posture

### JWT Authentication
- `backend/src/middleware/auth.ts`:
  - Enforces `Bearer <token>` authorization header.
  - In `NODE_ENV === 'production'`, development bypass header (`x-demo-user`) is disabled.
  - Expired tokens return `401 TOKEN_EXPIRED`.
  - Tampered or malformed tokens return `401 INVALID_TOKEN`.

### Error Handler (`backend/src/middleware/errorHandler.ts`)
- In `NODE_ENV === 'production'`:
  - All 500 status errors are masked to `'Internal server error occurred'`.
  - Stack traces (`err.stack`) are never sent in HTTP response bodies.
  - Known operational errors (Mongoose validation errors, duplicate key 11000, cast errors) return appropriate 400/409 codes with structured error responses.

### Rate Limiting (`backend/src/middleware/rateLimiter.ts`)
- General API limiter: 100 requests per 15 minutes per IP on `/api/*`.
- Auth limiter: 20 requests per 15 minutes per IP on `/api/v1/auth/*`.
- Standard headers (`RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`) enabled.

---

## 7. Stateless PDF Generation & Storage

- `backend/src/services/pdfReportService.ts`:
  - Generates multi-page PDF documents entirely in memory using Node.js `Buffer`.
  - No temporary files are written to the local filesystem (`/tmp` or working directory).
  - Clean streaming directly to the HTTP response (`Content-Type: application/pdf`, `Content-Disposition: inline`).
  - Ideal for stateless containers on Render without requiring persistent disk attachments.

---

## 8. Health & Observability Endpoints

- `GET /api/v1/health`:
  - Returns JSON with `status: 'healthy'`, current ISO `timestamp`, `environment`, `database` status (connection state, storage mode, host), and `aiEngine` configuration.
  - Also provide root redirect `GET /health` -> `GET /api/v1/health` for third-party uptime monitoring tools (Render Health Check, UptimeRobot, Pingdom).

---

## 9. Conclusion & Action Items

| Item | Priority | Assigned File | Status |
|---|---|---|---|
| Enforce strict MongoDB Atlas production gating | Critical | `backend/src/config/db.ts` | Ready to Implement |
| Implement dynamic CORS with Vercel regex | High | `backend/src/index.ts`, `backend/src/config/env.ts` | Ready to Implement |
| Add graceful shutdown with Mongoose disconnect | High | `backend/src/index.ts` | Ready to Implement |
| Create Vercel SPA routing configuration | High | `frontend/vercel.json` | Ready to Implement |
| Create Render blueprint specification | High | `render.yaml` | Ready to Implement |
| Author Phase 5 automated verification script | High | `backend/scripts/test-phase5-production.js` | Ready to Implement |
| Author Step-by-Step Production Deployment Guide | High | `docs/phase5-deployment-guide.md` | Ready to Implement |
