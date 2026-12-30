# RepoProof AI — Pre-Commit Production Readiness Audit Report

**Audit Date:** December 29, 2026  
**Mode:** Strictly Read-Only Audit (no source files modified, no commits, no pushes, no deployments)  
**Branch:** `main` (unborn branch — 0 commits yet, 0 tracked files, 117 untracked candidate files)  
**Verdict:** **READY AFTER FIXES**

---

## 1. Executive Summary

RepoProof AI's core production-authenticity transformation is largely complete and clean:
- Demo login bypasses, `x-demo-user` header authentication, `SEED_*` frontend constants, hardcoded `expressjs/express` fallback files, `GEMINI_MOCK_TEST` production shortcut, and silent in-memory database fallbacks have **all been removed** from production source code (`backend/src` and `frontend/src`).
- Both **backend** (`tsc --noEmit` + `tsc`) and **frontend** (`tsc --noEmit` + `vite build`) build cleanly with **0 errors**.
- Secret scanning passes with **0 violations across 117 candidate files**, and `.env` / `backend/.env` / `frontend/.env` / `dist` / `node_modules` / `test.txt` are strictly ignored by `.gitignore`.
- No secrets appear in the compiled frontend bundle (`frontend/dist/assets/index-DwRne_Db.js`).

However, this read-only audit identified **several concrete security, reliability, and test-hygiene issues** that should be addressed before committing to production (including an overly permissive `*.vercel.app` credentialed CORS regex, unencrypted unused `customGeminiApiKey` storage, `GeminiService` constructor fallback bug when explicitly passed `''`, `Interview.fileCitation` validation mismatch, production `err.message` exposure inside controller `catch` blocks, and critical/high `npm audit` advisories in `mongodb`/`mongoose`, `zod`, `react-router-dom`, and `axios`).

---

## 2. Git Status & Changed-File Summary

### Git Command Results
| Command | Result |
|---|---|
| `git status --short` | `?? .env.example`, `?? .gitignore`, `?? README.md`, `?? backend/`, `?? docs/`, `?? frontend/`, `?? render.yaml` |
| `git diff --stat` | *(empty — 0 tracked files exist yet)* |
| `git diff --check` | *(empty — 0 whitespace/conflict errors on tracked diff)* |
| `git log --oneline -n 5` | `fatal: your current branch 'main' does not have any commits yet` |
| `git ls-files` count | `0` tracked files |
| `git add --dry-run .` count | `117` untracked files would be staged |

### `.gitignore` Verification (`git check-ignore -v`)
| Path | Rule | Status |
|---|---|---|
| `.env` | `.gitignore:25:*.env` | IGNORED |
| `backend/.env` | `.gitignore:26:backend/.env` | IGNORED |
| `frontend/.env` | `.gitignore:28:frontend/.env` | IGNORED |
| `backend/dist` | `.gitignore:13:*/dist/` | IGNORED |
| `frontend/dist` | `.gitignore:13:*/dist/` | IGNORED |
| `backend/node_modules` | `.gitignore:7:*/node_modules/` | IGNORED |
| `frontend/node_modules` | `.gitignore:7:*/node_modules/` | IGNORED |
| `test.txt` | `.gitignore:50:test.txt` | IGNORED |

### Candidate Untracked Files Breakdown (117 total)
- **Root (4 files):** `.env.example`, `.gitignore`, `README.md`, `render.yaml`
- **Backend (56 files):** `backend/.env.example`, `backend/package.json`, `backend/package-lock.json`, `backend/tsconfig.json`, `backend/scripts/*` (11 scripts), `backend/src/**` (41 TypeScript source files)
- **Docs (17 files):** `docs/api/api-spec.md`, `docs/architecture/*` (2), `docs/audit-runner.ps1`, `docs/phase1-audit.md` through `docs/phase5-render-preflight-audit.md`, `docs/production-authenticity-audit.md`
  *(Note: `docs/pre-commit-production-readiness-report.md` is added by this audit.)*
- **Frontend (40 files):** `frontend/.env.example`, `frontend/index.html`, `frontend/package.json`, `frontend/package-lock.json`, `frontend/postcss.config.js`, `frontend/tailwind.config.js`, `frontend/tsconfig.json`, `frontend/tsconfig.node.json`, `frontend/vercel.json`, `frontend/vite.config.ts`, `frontend/src/**` (30 source files)

### Notable Repository Hygiene Observations
- **No build outputs or secrets** are included in the candidate file list.
- `README.md:193` links to a `LICENSE` file that does not exist in the repository root.
- `backend/scripts/` contains older test/eval scripts that still reference legacy demo auth (`x-demo-user`, `developer@repoproof.ai`, `GEMINI_MOCK_TEST`).

---

## 3. Backend Security Review Findings

### What Passed
- **Password hashing & login:** `authController.ts` uses `bcryptjs` (`genSalt(10)` + `compare`), selects `+passwordHash` explicitly, lowercases/trims email, and returns generic `401` on invalid credentials.
- **No demo auth bypasses:** Zero occurrences of `demo-user-id-001`, `x-demo-user`, `Alex Rivera`, `dummy_client_id`, `GEMINI_MOCK_TEST`, `getMockResponseForPrompt`, or `memoryStore` in `backend/src`.
- **Production config gating:** `config/env.ts` throws fatally if `NODE_ENV === 'production'` and `JWT_SECRET` is missing, `<32` chars, or contains placeholder text (`dev-jwt-secret`, `placeholder`, `changeme`). `config/db.ts` throws fatally if `MONGODB_URI` is missing or not an Atlas URI in production.
- **MongoDB persistence without silent fallbacks:** `repoController.ts`, `analysisController.ts`, `skillController.ts`, `interviewController.ts`, `reportController.ts`, `userController.ts`, `analysisService.ts`, and `reportService.ts` persist directly to MongoDB and fail loudly on DB errors.
- **Ownership checks:** Verified present on all repository, analysis, skill, interview, and report handlers (`userId` checked against record owner).
- **Share-token security:** CSPRNG `crypto.randomBytes(24).toString('hex')` (48 hex chars), private by default, token omitted when `isPublic === false`, token rotated on both enable and disable (`reportService.ts:446–454`), strict hex format regex on public lookup (`reportService.ts:386`), and `getPublicReportByToken` strips `userId`, `email`, and internal metadata.
- **Gemini API key transport:** Sent via `x-goog-api-key` header (`geminiService.ts:81`) rather than URL query parameter.
- **SSRF protection:** `githubService.ts:110–145` validates URL hostname strictly against `github.com` / `www.github.com`, checks owner/repo regex, and blocks `.` / `..` traversal.
- **Prompt-injection delimiting:** `geminiContextBuilder.ts:150–157` escapes closing delimiter tags and instructs Gemini to treat repo contents strictly as untrusted data.
- **No code execution:** Zero `eval`, `exec`, `execSync`, or `spawn` calls in `backend/src` (only matched inside a regex pattern in `weaknessValidator.ts:89`).

### Issues Found (See Section 6 for Severity Matrix)
1. **Wildcard `*.vercel.app` credentialed CORS (`backend/src/index.ts:27, 40–42, 46`)**: Any third-party app deployed to `*.vercel.app` is authorized to send cross-origin requests with `credentials: true`.
2. **CORS rejection returns HTTP 500 instead of 403 (`backend/src/index.ts:44`, `middleware/errorHandler.ts:29`)**: `new Error(...)` has no `statusCode`, so rejected origins produce noisy 500 errors.
3. **`npm audit --omit=dev` backend vulnerabilities (`backend/package.json` / `package-lock.json`)**:
   - `mongodb` (via `mongoose@^8.10.1`): **2 critical** advisories (`GHSA-qmhq-mh7j-xr7c`, `GHSA-77w5-j825-v4qm`, `GHSA-c5cf-gf4q-92vj` — fix suggests breaking `mongoose@9.13.7`).
   - `zod@^3.24.2`: **1 high** advisory (`GHSA-mrhx-c7xc-m3w5` — fix suggests breaking `zod@4.6.7`).
   - `axios@^1.7.9`: **1 moderate** advisory (`GHSA-26pv-57r2-4g6r` — non-breaking fix available).
4. **Controllers bypass `errorHandler` production error masking**: Across `authController.ts`, `repoController.ts`, `analysisController.ts`, `skillController.ts`, `interviewController.ts`, `reportController.ts`, and `userController.ts`, `catch` blocks send `err.message` directly even on HTTP `500` in production (risking internal Mongoose/driver message disclosure).
5. **`customGeminiApiKey` stored in plaintext & never used (`models/User.ts:57`, `controllers/userController.ts:139–140`, `services/geminiService.ts`)**: `select: false` hides it from API reads, but it is neither encrypted at rest nor actually passed to `GeminiService`.
6. **`GeminiService` constructor empty-string fallback (`backend/src/services/geminiService.ts:32`)**: `customKey || env.GEMINI_API_KEY || ''` falls back to `env.GEMINI_API_KEY` even when a caller explicitly passes `''` (using `??` would prevent unintended fallback). Confirmed directly when `test-phase3-engine.ts` Test 5 unexpectedly hit live Gemini!
7. **Unauthenticated GitHub lookup endpoint (`backend/src/routes/repo.routes.ts:22`)**: `GET /api/v1/repositories/lookup-public` has no `authenticate` middleware, allowing unauthenticated users to exhaust the server's `GITHUB_TOKEN` rate limit.
8. **`Interview.fileCitation` validation mismatch (`models/Interview.ts:43`, `controllers/interviewController.ts:154`)**: `InterviewSchema` marks `fileCitation` as `required: true`, while `interviewController.ts` writes `q.fileCitation || ''`. If Gemini omits `fileCitation`, `Interview.insertMany` throws a `ValidationError` and returns HTTP `500` *after* `InterviewSession` was already saved.
9. **No dedicated rate limiter for expensive AI/PDF/GitHub endpoints (`backend/src/middleware/rateLimiter.ts`)**: Only `apiRateLimiter` (100/15m) and `authRateLimiter` (20/15m) exist.
10. **`jwt.verify` omits explicit `algorithms` option (`backend/src/middleware/auth.ts:30, 56`)**: Should restrict to `algorithms: ['HS256']`.
11. **`getFileContent` swallows rate-limit 403/429 errors (`backend/src/services/githubService.ts:265–268`)** and does not URL-encode path segments (`githubService.ts:247`).
12. **`Analysis.aiMetadata.modelUsed` has default `'gemini-3.1-flash-lite'` (`backend/src/models/Analysis.ts:154`)** even when AI analysis has never run.
13. **`devDependencies` note in `render.yaml` vs `backend/package.json`**: Works with `npm install --include=dev && npm run build`, though `backend/src/index.ts:18–25` also includes `http://localhost:5173`, `http://127.0.0.1:5173`, and `http://localhost:3000` unconditionally in `allowedExplicitOrigins` even in production.
14. **Legacy `validateBody` missing on `POST /interviews/generate` and `POST /repositories/:id/interviews/generate`** (`routes/interview.routes.ts:15`, `routes/repo.routes.ts:35`), even though `generateInterviewSchema` exists in `validators/index.ts:39–43`.
15. **Non-atomic `Analysis.create` + `Skill.deleteMany` + `Skill.insertMany`** (`services/analysisService.ts:199–215`) and `deleteRepository` (`controllers/repoController.ts:320–323`) leaves orphaned `Interview`/`InterviewSession`/`Report` records when a repository is deleted.
16. **Inconsistent `ObjectId` vs `Schema.Types.Mixed` for `userId`/`repositoryId`** (`models/Repository.ts:9`, `models/Analysis.ts:9,15`, `models/Skill.ts:9,15,21`, `models/Report.ts:15,20,25` vs `models/Interview.ts:9,14,20` and `models/InterviewSession.ts:57,63,69`). Works for valid ObjectIds, but weakens relational schema consistency.
17. **Raw `console.log` calls in `config/db.ts`** instead of `logger` utility (minor).
18. **`Report.overallScore` duplicates `assessment.technicalBreadth.score`** (`reportService.ts:325`) while `methodologyNote` emphasizes not inventing a single overall score (minor UX/clarity mismatch).

---

## 4. Frontend Integration Review Findings

### What Passed
- **Demo login & fake session removed:** No `loginAsDemo`, `loadDemoSession`, `demo-jwt-token-active`, `Alex Rivera`, or `alexrivera-dev` anywhere in `frontend/src` (only `localStorage.removeItem` cleanup calls remain in `AuthContext.tsx:28–29, 56–57`).
- **Seeded data removed:** Zero `SEED_*` constants in `RepoContext.tsx`; state initializes empty.
- **Protected routes enforced:** `App.tsx` wraps all app shell routes inside `<ProtectedRoute>`, redirecting unauthenticated users to `/login`.
- **Expired token handling:** `services/api.ts:22–35` intercepts `401` responses (excluding login/register/public report endpoints), clears `localStorage`, and dispatches `repoproof:unauthorized`, triggering `logout()` in `AuthContext.tsx`.
- **Real backend calls:** Registration, login, `/auth/me`, repository CRUD, static scan, AI analysis, interview sessions/answers, reports, PDF download, profile edits, and settings saves all call live backend endpoints.
- **Honest OAuth & AI status:** `AppLayout.tsx` and `DashboardPage.tsx` query `/health` for real Gemini status; `AuthPage.tsx` and `SettingsPage.tsx` report OAuth `503` unconfigured status honestly without faking connections.
- **No XSS sinks:** Zero occurrences of `dangerouslySetInnerHTML`, `innerHTML`, or `eval`.
- **Compiled bundle check (`frontend/dist/assets/index-DwRne_Db.js`):**
  - Live `AIzaSy...` key (`>=35 chars`): `false`
  - `AIzaSy...` placeholder text: `true` (from `SettingsPage.tsx:209`)
  - `GEMINI_API_KEY` instructional label occurrences: `5`
  - `mongodb+srv` / `JWT_SECRET` / `GITHUB_TOKEN`: `0` occurrences
  - `http://localhost:5000` fallback occurrences: `1` (from `services/api.ts:3`)

### Issues Found
1. **Localhost API URL fallback (`frontend/src/services/api.ts:3`)**: If `VITE_API_URL` is accidentally omitted in Vercel, the production bundle silently points to `http://localhost:5000/api/v1`.
2. **Unused `isDemo?: boolean` fields left on frontend types (`frontend/src/types/index.ts:40, 122, 197, 269`)**: Harmless, though redundant after demo removal.
3. **Unused `SettingsPage` placeholder `AIzaSy...` (`frontend/src/pages/SettingsPage.tsx:209`)**: Matches secret-scanner heuristics conceptually (safe placeholder, not a real key) and the saved custom key is not yet wired into backend `GeminiService`.
4. **`TechnicalInterviewPage.tsx` lacks a redirect/empty guard notice when `activeRepo` is null** in browse mode (relies on existing EmptyState/buttons; no crash observed in build).
5. **Client-side `DeveloperReportPage.tsx` / `PublicReportPage.tsx`** not exercised interactively in a browser during this read-only audit (verified via TypeScript, Vite build, and backend API tests only).
6. **`npm audit --omit=dev` frontend vulnerabilities (`frontend/package.json:13, 19`)**:
   - `react-router` (`6.0.0 - 7.18.2`) / `react-router-dom` (`^6.28.2`, vulnerable range `6.0.0-alpha.0 - 7.17.0`): **high** advisories (`GHSA-wrjc-x8rr-h8h6` open redirect via backslash, `GHSA-337j-9hxr-rhxg` arbitrary constructor injection in SSR hydration, `GHSA-7m2v-44vx-v55w` open redirect via tab char, `GHSA-x8j4-g9rr-8j87` ReDoS in `matchPath`/`matchRoutes` — fix requires breaking `react-router-dom@7.18.8`).
   - `axios` (`^1.7.9`, vulnerable range `1.0.0 - 1.21.1`): **moderate** advisory (`GHSA-26pv-57r2-4g6r` — non-breaking `npm audit fix` available).

---

## 5. Build and Test Results

### Executed During This Audit
| Check | Command | Exit Code | Output Summary |
|---|---|:---:|---|
| Frontend typecheck | `cd frontend; npm run typecheck` | `0` | Passed, 0 errors |
| Frontend production build | `cd frontend; npm run build` | `0` | Built cleanly (`dist/index.html` 1.35 kB, CSS 35.35 kB, JS 456.25 kB) |
| Backend typecheck | `cd backend; npm run typecheck` | `0` | Passed, 0 errors |
| Backend production build | `cd backend; npm run build` | `0` | Compiled cleanly to `backend/dist/` |
| Pre-push secret scanner | `node backend/scripts/scan-secrets.js` | `0` | `0` violations across `117` files; local `.env` & `test.txt` verified ignored |
| Weakness evidence unit test | `cd backend; npx tsx scripts/test-weakness-evidence.ts` | `0` | **6 / 6 passed (100%)** |
| Phase 3 engine test | `cd backend; npx tsx scripts/test-phase3-engine.ts` | `1` | Tests 1–4 & 6–9 passed (note: Tests 6–9 actually hit **live Gemini** due to `GeminiService('')` bug above!); Test 5 **FAIL** (same constructor bug); Test 10 errored on transient `ECONNRESET` / `ENOTFOUND generativelanguage.googleapis.com` |
| Backend dependency audit | `cd backend; npm audit --omit=dev` | `1` | **4 vulnerabilities**: 1 moderate (`axios`), 1 high (`zod`), 2 critical (`mongodb` via `mongoose`) |
| Frontend dependency audit | `cd frontend; npm audit --omit=dev` | `1` | **3 vulnerabilities (2 moderate, 1 high)**: `axios` (`GHSA-26pv-57r2-4g6r`, moderate), `react-router` / `react-router-dom` (`GHSA-wrjc-x8rr-h8h6`, `GHSA-337j-9hxr-rhxg`, `GHSA-7m2v-44vx-v55w`, `GHSA-x8j4-g9rr-8j87`, high) |

### Prior-Turn Verification Context (Not Re-Run in This Read-Only Pass)
- `node scripts/test-production-authenticity.js` previously passed **43 / 43** against local MongoDB + real GitHub (`expressjs/express`), prior to changing one synthetic test key literal (`testFakeKey`) inside that script.
- Direct live Gemini call (`gemini-3.1-flash-lite`) returned **HTTP 200** (`promptTokenCount: 11`, `candidatesTokenCount: 9`) and repo AI analysis on `expressjs/express` returned **HTTP 200** (`promptTokens: 2182`, `candidateTokens: 891`, `processingTimeMs: 3284`).
- Live interview E2E post `InterviewSession._id` schema fix was **BLOCKED** by unauthenticated GitHub rate limit (`HTTP 429`), while direct Mongoose schema persistence passed.

### Legacy Test Scripts Outdated After Demo Removal (Not Run)
- `backend/scripts/run-full-analysis-pipeline.js:21` (uses `x-demo-user`)
- `backend/scripts/run-live-eval.js:26` (uses `x-demo-user`)
- `backend/scripts/test-phase2.js:22` (uses `x-demo-user`)
- `backend/scripts/test-phase3.js:20,38` (uses `developer@repoproof.ai` and `x-demo-user`)
- `backend/scripts/test-phase5-production.js:355` (uses `developer@repoproof.ai`)
- `backend/scripts/test-phase3-engine.ts:122–138` (sets removed `GEMINI_MOCK_TEST` env flag)

---

## 6. Issues by Severity

### Critical
1. **`mongodb` / `mongoose` dependency advisories (`backend/package.json:22`)** — 2 critical CVEs reported by `npm audit --omit=dev` (`GHSA-qmhq-mh7j-xr7c`, `GHSA-77w5-j825-v4qm`, `GHSA-c5cf-gf4q-92vj`). Requires carefully tested Mongoose upgrade (npm suggests breaking `mongoose@9.13.7` — do not blindly run `--force`).

### High
2. **Overly permissive credentialed CORS regex (`backend/src/index.ts:27, 40–42, 46`)** — Any `*.vercel.app` origin can make credentialed requests to the backend. Restrict to explicit `CLIENT_URL` / `CORS_ORIGIN` or a project-scoped preview regex.
3. **`zod` high-severity advisory (`backend/package.json:25`)** — `GHSA-mrhx-c7xc-m3w5` (memory exhaustion on oversized constrained collections; partially mitigated by `1mb` JSON body limit).
4. **`react-router` / `react-router-dom` high-severity advisories (`frontend/package.json:19`)** — `GHSA-wrjc-x8rr-h8h6` (open redirect via backslash), `GHSA-337j-9hxr-rhxg` (arbitrary constructor injection in SSR hydration — note app is SPA-only, not SSR), `GHSA-7m2v-44vx-v55w` (open redirect via tab char), `GHSA-x8j4-g9rr-8j87` (ReDoS in `matchPath`/`matchRoutes`). `npm audit fix --force` suggests breaking `react-router-dom@7.18.8`.
5. **Controllers return raw `err.message` on HTTP 500 in production** (`backend/src/controllers/*.ts`) — Bypasses `errorHandler.ts:30–33` masking.
6. **`customGeminiApiKey` plaintext storage & unimplemented runtime wiring** (`backend/src/models/User.ts:57`, `backend/src/controllers/userController.ts:139–140`) — Saved without encryption and never read by `GeminiService`.

### Medium
7. **`GeminiService` empty-string key fallback bug (`backend/src/services/geminiService.ts:32`)** — `customKey || env.GEMINI_API_KEY` prevents callers from passing `''` to simulate unconfigured state and breaks `test-phase3-engine.ts` Test 5.
8. **`Interview.fileCitation` required-field mismatch (`backend/src/models/Interview.ts:43`, `backend/src/controllers/interviewController.ts:154`)** — Can throw `ValidationError` (HTTP `500`) after `InterviewSession` is already saved if Gemini omits `fileCitation`.
9. **Unauthenticated `GET /api/v1/repositories/lookup-public` (`backend/src/routes/repo.routes.ts:22`)** — Exposes backend `GITHUB_TOKEN` quota to unauthenticated traffic.
10. **No dedicated rate limiter for expensive AI/analysis/PDF endpoints (`backend/src/middleware/rateLimiter.ts`)**.
11. **Frontend `http://localhost:5000/api/v1` fallback (`frontend/src/services/api.ts:3`)** — Fails silently toward localhost if `VITE_API_URL` is unset during a Vercel build.
12. **`jwt.verify` omits explicit `algorithms: ['HS256']` (`backend/src/middleware/auth.ts:30, 56`)**.
13. **`axios` moderate advisory (`backend/package.json:14`, `frontend/package.json:13`)** — `GHSA-26pv-57r2-4g6r` (non-breaking patch available).
14. **`getFileContent` silently returns `null` on rate-limit 403/429 and does not encode path segments (`backend/src/services/githubService.ts:247, 265–268`)**.
15. **Missing `validateBody(generateInterviewSchema)` on interview generation routes (`backend/src/routes/interview.routes.ts:15`, `backend/src/routes/repo.routes.ts:35`)**.
16. **Stale legacy test scripts** (6 scripts still use removed demo auth or `GEMINI_MOCK_TEST`).

### Low
17. **CORS rejection returns HTTP `500` instead of `403` (`backend/src/index.ts:44`)** and localhost origins remain in `allowedExplicitOrigins` in production (`backend/src/index.ts:22–24`).
18. **Orphaned records on `deleteRepository` (`backend/src/controllers/repoController.ts:320–323`)** — Does not delete `Interview`, `InterviewSession`, or `Report` documents tied to the repo.
19. **`Analysis.aiMetadata.modelUsed` defaults to `'gemini-3.1-flash-lite'` (`backend/src/models/Analysis.ts:154`)** even before AI analysis runs.
20. **Broken `LICENSE` link in `README.md:193`**.
21. **Unused `isDemo?: boolean` properties** on `frontend/src/types/index.ts:40,122,197,269` and backend schemas (`Analysis.ts:88`, `Repository.ts:74`, `Skill.ts:54`) — kept harmlessly for backwards DB compatibility.
22. **Raw `console.log` in `backend/src/config/db.ts`** instead of `logger`.
23. **Duplicate `overallScore` vs `methodologyNote` framing** (`backend/src/services/reportService.ts:325`).

---

## 7. Remaining Manual Configuration (Variable Names Only)

| Platform | Required Variables | Optional / Recommended Variables |
|---|---|---|
| **MongoDB Atlas** | Network access allowlist (Render IPs or `0.0.0.0/0` for free tier; dev IP for local testing), DB user with `readWrite` on `repoproof` | — |
| **Render (Backend)** | `NODE_ENV=production`, `PORT`, `MONGODB_URI`, `JWT_SECRET` (32+ random chars, no placeholder words), `CLIENT_URL`, `GEMINI_API_KEY` | `GEMINI_MODEL`, `JWT_EXPIRES_IN`, `FRONTEND_URL`, `CORS_ORIGIN`, `GITHUB_TOKEN`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS`, `DISABLE_DNS_OVERRIDE` |
| **Vercel (Frontend)** | `VITE_API_URL` (must point to deployed Render `/api/v1` URL — never leave unset) | — |
| **GitHub** | — | Read-only `GITHUB_TOKEN` (raises limit 60 → 5,000 req/hr); OAuth app `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` if enabling OAuth login |
| **Google Gemini** | Active `GEMINI_API_KEY` with quota for `gemini-3.1-flash-lite` (backend-only) | — |

---

## 8. Deployment Readiness Assessment

| Component / Verification Layer | Locally Verified | Source-Code Verified | Live API Verified | Cloud Deployment Verified | Not Verified / Blocked |
|---|:---:|:---:|:---:|:---:|:---:|
| **Backend Build & Typecheck** | ✅ | ✅ | — | ❌ | Not yet deployed on Render |
| **Frontend Build & Typecheck** | ✅ | ✅ | — | ❌ | Not yet deployed on Vercel |
| **Auth, RBAC & Ownership** | ✅ *(prior run 43/43)* | ✅ | — | ❌ | Re-run pending after `testFakeKey` edit |
| **GitHub REST Integration** | ✅ *(prior run)* | ✅ | ✅ *(import & tree)* | ❌ | Re-test blocked by unauth 60/hr rate limit |
| **Gemini AI Integration** | — | ✅ | ✅ *(direct + repo AI)* | ❌ | Post-fix Interview E2E blocked by GitHub 429 |
| **MongoDB Atlas** | ❌ | ✅ | ❌ | ❌ | **BLOCKED** — local IP not whitelisted |
| **Local MongoDB Persistence** | ✅ | ✅ | — | — | `InterviewSession` fix verified via Mongoose |
| **PDF & Public Sharing** | ✅ *(prior run)* | ✅ | — | ❌ | Browser UI download/share not visually checked |
| **Secret Hygiene** | ✅ | ✅ | — | — | 0 violations across 117 files |
| **Backend `npm audit`** | ✅ *(4 advisories)* | — | — | — | 1 mod, 1 high, 2 critical require triage |
| **Frontend `npm audit`** | ✅ *(3 advisories)* | — | — | — | 2 mod, 1 high require triage (`react-router-dom@7.18.8` breaking) |
| **Render (`render.yaml`)** | — | ✅ | — | ❌ | Not deployed (`npm install --include=dev && npm run build`) |
| **Vercel (`vercel.json`)** | — | ✅ | — | ❌ | Not deployed (SPA rewrite + security headers present) |

---

## 9. Exact Recommended Next Steps

1. **Tighten CORS** in `backend/src/index.ts` (replace open `*.vercel.app` regex with explicit origins or project-specific preview pattern, return HTTP `403` on rejection, exclude localhost in production).
2. **Fix `GeminiService` constructor** (`customKey !== undefined ? customKey : env.GEMINI_API_KEY`) and **fix `Interview.fileCitation`** optionality or fallback in `interviewController.ts`.
3. **Mask 500 error messages in production** inside controller `catch` blocks (or forward errors to `errorHandler` via `next(err)`).
4. **Encrypt or remove unused `customGeminiApiKey`** in `SettingsPage` / `User` model / `userController` until BYOK is wired end-to-end.
5. **Add `algorithms: ['HS256']`** to `jwt.verify` in `middleware/auth.ts`, add stricter rate limiting on AI/GitHub/PDF routes, and authenticate or tightly rate-limit `GET /repositories/lookup-public`.
6. **Guard `VITE_API_URL`** in production builds (or document strictly as required in Vercel before deploying).
7. **Address dependency advisories** (apply non-breaking `axios` patch in both backend and frontend; plan and test `mongoose`, `zod`, and `react-router-dom` upgrades separately — never run `npm audit fix --force` blindly).
8. **Update legacy test scripts** (or delete obsolete demo scripts) so all test suites use real registration/login.
9. **Re-run** `test-production-authenticity.js`, `test-phase3-engine.ts`, and full live Interview E2E once `GITHUB_TOKEN` is set (or quota resets), then commit and proceed to Render/Vercel/Atlas deployment.

---

## Final Verdict

# **READY AFTER FIXES**

The demo-removal and production-authenticity refactor is solid, builds cleanly, and leaks zero secrets, **but** commit/production rollout should wait until the security hardening items (CORS allowlist, controller 500 error masking, `customGeminiApiKey` plaintext/unused state, `GeminiService` constructor fallback, `Interview.fileCitation` mismatch, and dependency CVE triage across `mongoose`, `zod`, `react-router-dom`, and `axios`) are resolved and verified.
