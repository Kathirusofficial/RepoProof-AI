# RepoProof AI — Security Remediation Report

**Remediation Date:** December 29, 2026  
**Source of Truth:** `docs/pre-commit-production-readiness-report.md`  
**Mode:** Incremental remediation with verification (no commits, no pushes, no deployments, no secret exposure)  
**Final Verdict:** **READY FOR REVIEW**

---

## 1. Repository Identity Verification

Verified before making any changes:

| Field | Value |
|---|---|
| **Working Directory** | `C:\Users\Administrator\Downloads\RepoProof AI` |
| **Git Root (`git rev-parse --show-toplevel`)** | `C:/Users/Administrator/Downloads/RepoProof AI` |
| **Branch (`git branch --show-current`)** | `main` (unborn branch — 0 commits yet) |
| **Remote (`git remote -v`)** | *(none configured)* |
| **Git History (`git log --oneline -n 5`)** | `fatal: your current branch 'main' does not have any commits yet` |
| **Top-Level Untracked Entries** | `.env.example`, `.gitignore`, `README.md`, `backend/`, `docs/`, `frontend/`, `render.yaml` |

No `git reset`, `git clean`, commit, push, or history rewrite was performed.

---

## 2. Files Changed & Reasons

### Backend Configuration, Middleware & Utilities
- `backend/src/config/env.ts` — Stopped defaulting `CLIENT_URL` to `http://localhost:5173` when `NODE_ENV === 'production'`.
- `backend/src/index.ts` — Replaced wildcard `*.vercel.app` credentialed CORS regex with exact configured origins (`CLIENT_URL`, `FRONTEND_URL`, `CORS_ORIGIN`) plus same-project Vercel preview regex derived only from an explicitly configured `https://<slug>.vercel.app` origin; excluded localhost origins in production; rejected unauthorized origins with HTTP `403` (`CORS_ORIGIN_DENIED`).
- `backend/src/middleware/auth.ts` — Pinned `jwt.verify` to `{ algorithms: ['HS256'] }` in both `authenticate` and `optionalAuthenticate`.
- `backend/src/middleware/rateLimiter.ts` — Added dedicated limiters: `aiRateLimiter` (15 req / 15m), `githubRateLimiter` (30 req / 15m), `pdfRateLimiter` (25 req / 15m), and `publicReportRateLimiter` (40 req / 15m).
- `backend/src/middleware/validate.ts` — Migrated `ZodSchema` → `ZodTypeAny` and `error.errors` → `error.issues` for Zod v4 compatibility.
- `backend/src/utils/response.ts` — Enforced central production HTTP `500` masking (`'Internal server error occurred'`, omitting internal `details`).

### Backend Routes, Controllers, Models & Services
- `backend/src/routes/repo.routes.ts` — Protected `GET /lookup-public` with `authenticate` + `githubRateLimiter`; applied `githubRateLimiter` to `/import`, `/:id/files`, `/:id/analyze`; applied `aiRateLimiter` to `/:id/ai-analysis` and `/:id/interviews/generate`.
- `backend/src/routes/analysis.routes.ts` — Applied `githubRateLimiter` to `/trigger` and `/:id/tree`.
- `backend/src/routes/interview.routes.ts` — Applied `aiRateLimiter` to `/generate` and `/:id/answer`.
- `backend/src/routes/report.routes.ts` — Applied `pdfRateLimiter` to `/:id/pdf`.
- `backend/src/routes/public.routes.ts` — Applied `publicReportRateLimiter` to `/reports/:token` and `publicReportRateLimiter` + `pdfRateLimiter` to `/reports/:token/pdf`.
- `backend/src/controllers/authController.ts` — Explicitly signed JWTs with `algorithm: 'HS256'`; added `logger.error` on 500 catch blocks.
- `backend/src/controllers/userController.ts` — Removed unused plaintext `customGeminiApiKey` / `hasCustomApiKey` handling; added `$unset: { 'settings.customGeminiApiKey': '' }` on updates to scrub legacy docs; added `logger.error` on 500 catch blocks.
- `backend/src/controllers/analysisController.ts` — Added `logger.error` on 500 catch blocks.
- `backend/src/controllers/skillController.ts` — Added `logger.error` on 500 catch blocks.
- `backend/src/controllers/interviewController.ts` — Passed `analysis._id.toString()` for strict Mongoose 9 typing on `InterviewSession.create`.
- `backend/src/models/User.ts` — Removed `settings.customGeminiApiKey`.
- `backend/src/models/Interview.ts` — Made `fileCitation` optional (`required: false, default: ''`) to match controller behavior.
- `backend/src/models/Analysis.ts` — Changed `aiMetadata.modelUsed` default from `'gemini-3.1-flash-lite'` to `''`.
- `backend/src/types/index.ts` — Removed `customGeminiApiKey` from `IUser.settings`; made `IInterviewQuestion.fileCitation` optional.
- `backend/src/validators/index.ts` — Removed `customGeminiApiKey` from `updateSettingsSchema`.
- `backend/src/services/geminiService.ts` — Fixed constructor fallback bug (`customKey !== undefined ? customKey : (env.GEMINI_API_KEY || '')` and same for `customModel`).
- `backend/src/services/githubService.ts` — URL-encoded owner, repo, path segments, and `ref` in `getFileContent`; propagated HTTP `429` / exhausted `403` rate-limit errors instead of silently returning `null`.
- `backend/src/services/reportService.ts` — Replaced `$or: [{ _id: idOrSlug }, { reportSlug: idOrSlug }]` with `(await Report.findById(idOrSlug)) || (await Report.findOne({ reportSlug: idOrSlug }))` for strict Mongoose 9 typing on string `_id` `Report` documents.

### Frontend Files
- `frontend/vite.config.ts` — Added production build gate throwing a clear error if `VITE_API_URL` is missing during `mode === 'production'` builds.
- `frontend/src/services/api.ts` — Removed silent production `http://localhost:5000/api/v1` fallback; guarded production builds if `VITE_API_URL` is absent; dead-code-eliminated `localhost:5000` from production bundle.
- `frontend/src/pages/SettingsPage.tsx` — Removed unsupported personal Gemini API key input (`customGeminiApiKey` / `hasCustomApiKey` / `AIzaSy...` placeholder); replaced with honest backend-managed Gemini status card fed by `/api/v1/health`.
- `frontend/src/types/index.ts` — Removed obsolete `hasCustomApiKey` and `isDemo?: boolean` properties.

### Dependency Manifests & Lockfiles
- `backend/package.json` & `backend/package-lock.json`
- `frontend/package.json` & `frontend/package-lock.json`

### Test Scripts
- `backend/scripts/test-phase3-engine.ts` — Isolated `axios.post` stub so unit tests can never accidentally hit live Gemini APIs; verified `GEMINI_MOCK_TEST=true` does not bypass missing key check.
- `backend/scripts/run-full-analysis-pipeline.js` — Replaced forged `demo-user-id-001` JWT, hardcoded fallback secret, and `x-demo-user` with real `POST /api/v1/auth/register`.
- `backend/scripts/run-live-eval.js` — Removed hardcoded secret, demo token, and stale session/question IDs; now requires explicit `TEST_TOKEN`, `TEST_SESSION_ID`, `TEST_QUESTION_ID` env vars.
- `backend/scripts/test-phase2.js` — Replaced `x-demo-user` header with real `POST /api/v1/auth/register` bearer token.
- `backend/scripts/test-phase3.js` — Replaced forged `demo-user-id-001` JWT / hardcoded secret / `x-demo-user` with real `POST /api/v1/auth/register` bearer token.
- `backend/scripts/test-phase5-production.js` — Replaced seeded `developer@repoproof.ai` login assumption with real ephemeral user registration + login.
- `backend/scripts/test-production-authenticity.js` — Updated Suite 3 assertion to verify removed `customGeminiApiKey` and `hasCustomApiKey` are omitted.

---

## 3. Security Issues Fixed

| # | Issue (from Pre-Commit Audit) | Fix Implemented | Verified |
|---|---|---|---|
| 1 | Critical `mongodb` / `mongoose` CVEs (`GHSA-qmhq-mh7j-xr7c`, `GHSA-77w5-j825-v4qm`, `GHSA-c5cf-gf4q-92vj`) | Investigated `mongoose@8.x` (latest `8.24.15` still depends on vulnerable `mongodb@~6.20.0`). Upgraded to `mongoose@9.13.7` (`mongodb@7.9.1`), fixed Mongoose 9 strict typing in `interviewController.ts` and `reportService.ts`, and verified CRUD/share/auth against local MongoDB. | ✅ (`0` prod vulns + DB tests passed) |
| 2 | Open `*.vercel.app` credentialed CORS regex | Restricted to explicit `CLIENT_URL` / `FRONTEND_URL` / `CORS_ORIGIN` + same-project Vercel preview pattern derived strictly from configured `CLIENT_URL`/`FRONTEND_URL`. | ✅ (allowed exact & preview; blocked `attacker-app.vercel.app`) |
| 3 | Localhost origins unconditionally allowed in production CORS | Excluded localhost origins when `NODE_ENV === 'production'`; stopped defaulting `CLIENT_URL` to localhost in production. | ✅ (`localhost:5173` rejected with HTTP `403`) |
| 4 | CORS rejection returned HTTP `500` | Attached `{ statusCode: 403, code: 'CORS_ORIGIN_DENIED' }` to rejected-origin error. | ✅ (HTTP `403`) |
| 5 | Production HTTP `500` exposed raw `err.message` | Centrally masked `statusCode === 500` message & omitted `details` in `sendError` when `NODE_ENV === 'production'`, and added `logger.error` in controllers that lacked internal logging. | ✅ (verified message masked & details omitted) |
| 6 | Plaintext unused `customGeminiApiKey` BYOK field | Removed from `User` model, `userController`, `validators`, `types`, `SettingsPage`; added `$unset` on settings update to scrub any legacy DB documents. | ✅ (`User.schema.paths`, Settings UI, bundle, authenticity test) |
| 7 | `GeminiService('')` fell back to `env.GEMINI_API_KEY` | Switched to explicit `!== undefined` check for `customKey` and `customModel`. | ✅ (`test-phase3-engine.ts` Test 5 passed) |
| 8 | `Interview.fileCitation` required vs controller `''` mismatch | Made `fileCitation` optional with `default: ''` in `Interview` model & `IInterviewQuestion` type. | ✅ (Mongoose 9 persistence check passed) |
| 9 | `jwt.verify` omitted `algorithms` restriction | Pinned `verify` to `{ algorithms: ['HS256'] }` and `sign` to `algorithm: 'HS256'`. | ✅ (`HS384` rejected HTTP `401`, `HS256` accepted) |
| 10 | Unauthenticated `lookup-public` & missing expensive-route rate limiters | Added `authenticate` + `githubRateLimiter` to `lookup-public`; added `aiRateLimiter`, `githubRateLimiter`, `pdfRateLimiter`, `publicReportRateLimiter` to corresponding routes. | ✅ (`lookup-public` HTTP `401`, limiter headers `15`/`30`/`25`) |
| 11 | `axios` moderate advisory (`GHSA-26pv-57r2-4g6r`) | Upgraded `axios` to `1.23.0` in both backend and frontend. | ✅ (`0` prod vulns) |
| 12 | `zod` high advisory (`GHSA-mrhx-c7xc-m3w5`) | Upgraded `zod` to `4.6.7` and updated `validate.ts` to use `ZodTypeAny` / `error.issues`. | ✅ (`0` prod vulns + build + SSRF 422 test) |
| 13 | `react-router` / `react-router-dom` high advisories | Upgraded `react-router-dom` to `7.18.8` (`react-router@7.18.8`). | ✅ (`0` prod vulns + frontend typecheck & build) |
| 14 | Silent `localhost:5000` API fallback in production frontend | Added Vite production build-time failure when `VITE_API_URL` is unset and eliminated `localhost:5000` from production bundle. | ✅ (exit `1` without env, exit `0` with env, bundle clean) |
| 15 | `getFileContent` unencoded path segments & swallowed rate limits | URL-encoded path segments/`ref` and rethrew `429` / exhausted `403` rate-limit errors. | ✅ (compiled & typechecked) |
| 16 | `Analysis.aiMetadata.modelUsed` misleading default | Changed schema default from `'gemini-3.1-flash-lite'` to `''`. | ✅ (verified `""` before AI run) |
| 17 | Obsolete `isDemo` types & 6 legacy test scripts | Removed `isDemo` from `frontend/src/types/index.ts`; updated all 6 legacy scripts to remove demo bypasses, hardcoded secrets, and live-Gemini accidents. | ✅ (12/12 stubbed engine tests + grep check clean) |

---

## 4. Dependency Versions Before & After

| App | Package | Before | After (Installed) | Advisories Resolved |
|---|---|---|---|---|
| **Backend** | `axios` | `^1.7.9` | `^1.23.0` (`1.23.0`) | `GHSA-26pv-57r2-4g6r` (moderate) |
| **Backend** | `zod` | `^3.24.2` | `^4.6.7` (`4.6.7`) | `GHSA-mrhx-c7xc-m3w5` (high) |
| **Backend** | `mongoose` | `^8.10.1` | `^9.13.7` (`9.13.7`) | Pulls `mongodb@7.9.1`, resolving all 3 driver CVEs |
| **Backend** | `mongodb` *(transitive)* | `~6.13.0` | `7.9.1` | `GHSA-qmhq-mh7j-xr7c` (critical), `GHSA-77w5-j825-v4qm` (high), `GHSA-c5cf-gf4q-92vj` (moderate) |
| **Frontend** | `axios` | `^1.7.9` | `^1.23.0` (`1.23.0`) | `GHSA-26pv-57r2-4g6r` (moderate) |
| **Frontend** | `react-router-dom` | `^6.28.2` | `^7.18.8` (`7.18.8`) | Resolves all `react-router` / `react-router-dom` advisories |
| **Frontend** | `react-router` *(transitive)* | `6.x` | `7.18.8` | `GHSA-wrjc-x8rr-h8h6`, `GHSA-337j-9hxr-rhxg`, `GHSA-7m2v-44vx-v55w`, `GHSA-x8j4-g9rr-8j87` |

**Why Mongoose 9 was chosen after investigation:**  
`npm view mongoose@8 dependencies.mongodb` confirmed the latest Mongoose 8 release (`8.24.15`) still pins `mongodb@~6.20.0`, which remains affected by the critical SRV validation advisory (`>=3.3.3 <7.8.0`), the high timeout response-leak advisory (`>=6.11.0 <6.22.0`), and the moderate OIDC advisory (`>=6.7.0 <7.9.0`). `mongoose@9.13.7` ships `mongodb@7.9.1` (Node `>=20.19.0`; local Node is `v25.8.1`), resolving all three advisories cleanly after fixing two strict-typing sites (`interviewController.ts` and `reportService.ts`). `npm audit fix --force` was never run.

---

## 5. Exact Test Commands & Results

| Check / Command | Exit Code | Result |
|---|:---:|---|
| `cd frontend; npm run typecheck` | `0` | Passed, 0 TypeScript errors |
| `cd frontend; Remove-Item Env:VITE_API_URL; npm run build` | `1` *(expected)* | Failed cleanly with `[BUILD ERROR] VITE_API_URL is required for production builds.` |
| `cd frontend; $env:VITE_API_URL="https://api.example.invalid/api/v1"; npm run build` | `0` | Built cleanly (`dist/index.html` 1.35 kB, CSS 35.35 kB, JS 478.99 kB) |
| Frontend bundle inspection (`dist/assets/index-BQ3UoVD2.js`) | `0` | `localhost:5000=false`, `AIzaSy=false`, `customGeminiApiKey=false`, `hasCustomApiKey=false`, `mongodb+srv=false`, `JWT_SECRET=false`, `GITHUB_TOKEN=false` |
| `cd backend; npm run typecheck; npm run build` | `0` | Passed, 0 TypeScript errors, compiled to `backend/dist/` |
| `cd backend; npm audit --omit=dev` | `0` | **`found 0 vulnerabilities`** |
| `cd frontend; npm audit --omit=dev` | `0` | **`found 0 vulnerabilities`** |
| `node backend/scripts/scan-secrets.js` | `0` | **`0 secret violations detected`** across 118 candidate files; `.env`, `backend/.env`, `frontend/.env`, `test.txt` properly ignored |
| `cd backend; npx tsx scripts/test-weakness-evidence.ts` | `0` | **6 / 6 passed (100%)** |
| `cd backend; npx tsx scripts/test-phase3-engine.ts` | `0` | **12 / 12 passed (100%)** (isolated `axios.post` stub — zero live Gemini calls; `GEMINI_MOCK_TEST=true` ignored) |
| `cd backend; node scripts/test-production-authenticity.js` | `0` | **23 / 23 passed** against local MongoDB (real auth, demo bypass blocked, ownership/settings, SSRF 422, honest GitHub HTTP 429 when rate-limited) |
| Targeted security & Mongoose 9 suite (`scratch/verify-remediation.ts`) | `0` | **14 / 14 passed** (500 masking, HS256 enforcement, CORS allow/preview/block `403`, `lookup-public` `401`, rate-limiter headers, Mongoose 9 CRUD for `User`/`Repository`/`Analysis`/`Interview`/`InterviewSession`/`Report`) |
| `ReportService` lookup & share rotation smoke test (local MongoDB) | `0` | All 7 assertions `true` (`byId`, `bySlug`, `privateTokenHidden`, `otherBlocked`, `shareEnabled`, `revokedPrivate`, `pubBlockedAfterRevoke`) |

---

## 6. Remaining Vulnerabilities & Blockers

1. **Frontend `devDependencies` (not shipped to production runtime):** `npm audit` (including dev tools) reports 2 dev-only advisories: `vite` (`<=6.4.5`, critical) and `esbuild` (`<=0.24.2`, moderate). `npm audit --omit=dev` is **0 vulnerabilities**. Upgrading Vite to v7/v8 should be planned separately with interactive browser verification.
2. **Mongoose 9 deprecation warning (non-blocking):** `{ new: true }` in `findOneAndUpdate` emits a deprecation notice recommending `{ returnDocument: 'after' }`. Safe to clean up in a follow-up maintenance PR.
3. **Unauthenticated GitHub rate limit:** Local environment lacks `GITHUB_TOKEN`, so GitHub-dependent end-to-end tests in `test-production-authenticity.js` returned honest HTTP `429` (`Remaining: 0`, resetting at `3:02:28 PM`). Setting a read-only `GITHUB_TOKEN` raises the limit from 60 to 5,000 req/hr.
4. **MongoDB Atlas IP allowlist:** Local Atlas connectivity was previously blocked because the current dev IP is not allowlisted; production deployment requires setting Atlas Network Access and Render/Vercel environment variables (`MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `GEMINI_API_KEY`, `VITE_API_URL`, etc.).
5. **Interactive browser walkthrough:** Not executed in this session after upgrading `react-router-dom` from v6 to v7 (TypeScript + Vite build passed cleanly; manual route/navigation click-through in a browser is recommended before production launch).
6. **Pre-existing low-severity items (deferred, non-blocking):** `deleteRepository` orphan cleanup (`Interview`/`InterviewSession`/`Report`), raw `console.log` in `config/db.ts`, broken `LICENSE` link in `README.md:193`, and `Report.overallScore` framing note.

---

## 7. Functionality Removed or Affected

- **Removed:** Unused, plaintext-stored personal `customGeminiApiKey` / BYOK UI setting (`SettingsPage.tsx`, `User` schema, `userController.ts`, `validators/index.ts`, `types/index.ts`). Backend-managed `GEMINI_API_KEY` remains the sole Gemini credential path. Legacy `settings.customGeminiApiKey` values are automatically `$unset` on settings update.
- **Changed behavior:**
  - `GET /api/v1/repositories/lookup-public` now requires a valid `HS256` Bearer JWT and is rate-limited (`30` req / 15m).
  - Production CORS no longer accepts arbitrary `*.vercel.app` origins or localhost origins; rejected origins now return HTTP `403` instead of `500`.
  - Frontend production builds (`vite build`) now **fail** if `VITE_API_URL` is missing, preventing accidental deployment targeting `localhost:5000`.
  - `backend/scripts/run-live-eval.js` now requires explicit `TEST_TOKEN`, `TEST_SESSION_ID`, and `TEST_QUESTION_ID` environment variables instead of using hardcoded credentials.
- **Removed obsolete TS props:** `isDemo?: boolean` removed from `frontend/src/types/index.ts`. (Backend schemas retained `isDemo` for backwards compatibility with any legacy DB documents.)

---

## 8. Final Verdict

# **READY FOR REVIEW**

All critical and high-severity production security issues from `pre-commit-production-readiness-report.md` have been remediated, production `npm audit --omit=dev` reports **0 vulnerabilities** in both backend and frontend, secret scanning reports **0 violations**, and all executed builds, unit tests, and integration checks passed. Before deploying to production, perform a quick interactive browser smoke test of the upgraded React Router v7 navigation, re-run full GitHub-dependent E2E checks once `GITHUB_TOKEN` is set or quota resets, and configure required Atlas/Render/Vercel environment variables.
