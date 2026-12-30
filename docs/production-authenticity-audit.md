# RepoProof AI — Production Authenticity Transformation Audit Report

**Audit Date:** December 29, 2026  
**Scope:** Complete Frontend (`frontend/src/**`) & Backend (`backend/src/**`)  
**Objective:** Identify and remediate every demo, mock, seeded, simulated, hardcoded, or silent-fallback behavior so that 100% of production user flows run on genuine authenticated backend operations, live GitHub/Gemini APIs, and persisted MongoDB records.

---

## Executive Summary

| Category | Issues Found | Severity |
|---|:---:|:---:|
| Hardcoded Demo Users, Passwords Bypass & Fake JWTs | 6 | **Critical** |
| Hardcoded Seeded Data (`SEED_REPOSITORIES`, `SEED_ANALYSIS`, `SEED_SKILLS`, `SEED_INTERVIEWS`) | 4 | **Critical** |
| Silent In-Memory / Cached Mock Fallbacks (Masking DB/GitHub/Gemini Failures) | 9 | **Critical** |
| Fake GitHub Connection Toggles & OAuth Stubs | 5 | **High** |
| Missing Ownership Checks / Authorization Gaps | 5 | **Critical** |
| Fake UI Statistics, Hardcoded Scores & Unpersisted Buttons | 9 | **High** |
| Stale/Hardcoded Model Labels (`Gemini 1.5`) & Misleading Copy | 6 | **Medium** |
| **Total Findings** | **44** | — |

---

## 1. Backend Findings & Proposed Fixes

### 1.1 Authentication, Authorization & Demo Bypass (Critical)

| # | File Path | Lines | Issue | Proposed Fix |
|---|---|---|---|---|
| B1 | `backend/src/controllers/authController.ts` | 68–91 | **Demo login bypass**: `email === 'demo@repoproof.ai' \|\| email === 'developer@repoproof.ai'` mints a valid JWT for `demo-user-id-001` (`Alex Rivera (Demo)`) with **no password check** and **no DB lookup**. | Remove bypass completely. All logins must verify email + bcrypt password hash against MongoDB `User` collection. |
| B2 | `backend/src/controllers/authController.ts` | 135–148 | **Hardcoded `/auth/me` response** for `demo-user-id-001`. | Remove hardcoded branch. Always fetch real user from MongoDB by `req.user.userId`; return 404 if missing. |
| B3 | `backend/src/controllers/authController.ts` | 162–170 | **Fake OAuth URL fallback**: `env.GITHUB_CLIENT_ID \|\| 'dummy_client_id'`. | Return HTTP 503 (`GITHUB_OAUTH_NOT_CONFIGURED`) if `GITHUB_CLIENT_ID` is not set instead of emitting a broken dummy URL. |
| B4 | `backend/src/middleware/auth.ts` | 20–28 | **Development header auth bypass**: `req.headers['x-demo-user']` injects `demo-user-id-001` without JWT verification. | Remove header bypass completely. All protected endpoints require a valid signed Bearer JWT. |
| B5 | `backend/src/config/env.ts` | 13 | **Hardcoded default JWT secret** in all environments if `JWT_SECRET` is missing. | Throw fatal error in production (`NODE_ENV === 'production'`) if `JWT_SECRET` is missing, shorter than 32 chars, or uses a dev placeholder. Keep explicit dev-only check. |
| B6 | `backend/src/controllers/userController.ts` | 11, 17–39, 66–69, 82–90, 104–107 | **Demo profile/settings stubs**: Returns hardcoded `Alex Rivera` profile, `verificationRate: '94%'`, and fake `"Profile updated (Demo mode)"` / `"Settings updated (Demo mode)"` responses. Also `bio` is missing from `UserSchema` so Mongoose silently discards `bio` updates. | Remove all `demo-user-id-001` branches. Require `req.user.userId`. Add `bio` to `UserSchema` and `IUser`. Compute real verification rate from actual `Skill` records (`N/A` if 0). Never return `customGeminiApiKey`; return `hasCustomApiKey` boolean only. |

### 1.2 Controllers Defaulting to `demo-user-id-001` & Missing Ownership Checks (Critical)

| # | File Path | Lines | Issue | Proposed Fix |
|---|---|---|---|---|
| B7 | `backend/src/controllers/repoController.ts` | 13, 43, 256, 388 | Falls back to `'demo-user-id-001'` if `req.user?.userId` is missing; `getRepositoryById` / `getRepositoryFiles` only check ownership for `isPrivate`; `analyzeRepository`, `getRepositoryEvidence`, `triggerAIAnalysis`, `getAIAnalysis`, `getRepositoryWeaknesses` lack strict ownership checks across environments. | Require authenticated `req.user.userId` (return 401 if absent). Enforce strict `repo.userId.toString() === userId` ownership checks on all repository read/analyze/evidence/delete/AI routes. |
| B8 | `backend/src/controllers/analysisController.ts` | 11, 22–105 | Falls back to `'demo-user-id-001'`; `getAnalysisById`, `getAnalysisByRepository`, `getRepositoryFileTree` have **no ownership check**. | Require `req.user.userId` and enforce ownership verification against parent `Repository` / `Analysis`. |
| B9 | `backend/src/controllers/skillController.ts` | 9, 27–82 | Falls back to `'demo-user-id-001'`; `getSkillsByRepository` and `getSkillEvidence` have **no ownership check**. | Require `req.user.userId` and filter/verify ownership on every query. |
| B10 | `backend/src/controllers/interviewController.ts` | 22, 45–49, 193–216, 222–318, 324–419 | Falls back to `'demo-user-id-001'`; ownership check skipped outside production and for `isDemo`; `getInterviewSession`, `submitInterviewAnswer`, `getInterviewSessionResults`, `getQuestionsByRepository`, `getQuestionAnswer` have **no ownership check**. | Require `req.user.userId` and enforce strict ownership on every interview read/write/answer/result endpoint in all environments. |
| B11 | `backend/src/controllers/reportController.ts` | 14, 41, 57, 79, 108, 142 | Falls back to `'demo-user-id-001'`. | Require `req.user.userId` (401 if absent). |
| B12 | `backend/src/services/reportService.ts` | 454, 588 | Ownership check bypassed when `userId === 'demo-user-id-001'`. | Remove `'demo-user-id-001'` bypass; enforce exact `report.userId?.toString() === userId`. |

### 1.3 Silent Mock / Cached / In-Memory Fallbacks (Critical)

| # | File Path | Lines | Issue | Proposed Fix |
|---|---|---|---|---|
| B13 | `backend/src/controllers/repoController.ts` | 60–91, 138–145, 166–175, 203–212, 260–268, 290–305, 369–377, 392–400, 439–448, 482–490 | **Silent fallback to memoryStore & fake GitHub metadata on rate limit** (`githubRepoId: 123456`). | Never fabricate GitHub metadata on rate limit — return HTTP 429 (`GITHUB_RATE_LIMITED`) with reset time. Remove silent MongoDB → memoryStore swallowing in production; return proper HTTP 503/500 errors if DB is unavailable. Only allow Mongoose persistence when connected. |
| B14 | `backend/src/services/analysisService.ts` | 12–19, 77–92, 200–239, 266–314, 376–382, 416–445, 520–545 | **Hardcoded `expressjs/express` fake source files** embedded inside production service (`package.json`, `lib/express.js`, `examples/multi-router/controllers/api_v1.js`, `Readme.md`) served silently when GitHub API is rate-limited! Also hardcoded `candidateTokens: 1500` and `processingTimeMs: 1200`. | Delete ALL hardcoded `expressjs/express` fallback files and fake token/timing metrics. Propagate real GitHub errors (429/404/502). Record actual `processingTimeMs` and real token counts from Gemini API `usageMetadata` (or `0`/omitted if absent). |
| B15 | `backend/src/services/geminiService.ts` | 54–56, 422–604 | **Mock response provider** (`getMockResponseForPrompt`) embedded in production `GeminiService` triggered via `GEMINI_MOCK_TEST=true`. Also hardcoded fallback defaults (`confidence: 0.85`, `score: 70`, `points: 20/25`, `awarded: true`) when Gemini omits fields. | Remove `getMockResponseForPrompt` and `GEMINI_MOCK_TEST` shortcut from production service so Gemini failures ALWAYS throw `GeminiUnavailableError` (503) or validation errors. Strictly validate Gemini JSON outputs — never invent scores or `awarded: true` when fields are missing. Use real `response.data.usageMetadata` for token counts. |
| B16 | `backend/src/services/reportService.ts` | 18–20, 411–422, 437–465, 478–493, 535–561, 574–618 | Silent in-memory `memoryReports` fallback masks DB write failures; hardcoded profile fallbacks (`Verified Developer`, `Full-Stack Software Engineer & Open-Source Contributor`); hardcoded `default: 85` on `ReportSchema.overallScore`. Also `toggleShare(id, userId, false)` keeps old `shareableToken` in DB instead of clearing/rotating it! | Fail loudly if MongoDB write fails (no silent memory fallback hiding failed persistence). Remove fabricated bio/name strings (use real user fields, omit empty bio). Remove `overallScore` default 85 (compute from real data or null). On disabling share, unset/nullify `shareableToken` in DB (or generate new on re-enable) and never return revoked token in response. |
| B17 | `backend/src/config/db.ts` | 146–149 | Non-production silently continues in in-memory mode even when MongoDB is expected. | Keep explicit health reporting (`storageMode`), and fail startup if MongoDB is unreachable in production (already enforced). Ensure local MongoDB connects cleanly when available. Note: `backend/.env` currently targets Atlas which may not whitelist current IP — report clearly without modifying `.env`. |
| B18 | `backend/src/routes/index.ts` | 26–32 | Health check says `"Using deterministic static code heuristic analyzer"` for AI Engine fallback. | Clarify honestly: `mode: configured ? '${model}-live' : 'unavailable'`, `notice: configured ? ... : 'GEMINI_API_KEY not configured. AI analysis and interview endpoints return 503.'` |
| B19 | `backend/src/services/githubService.ts` | 50, 100 | `updateRateLimit` checks `env.GITHUB_TOKEN` instead of `this.hasCustomOrEnvToken`, misleading when instantiated with custom token. Also `getFileContent` silently returns `null` on all errors, which could mask rate limits. | Track `this.isAuthenticated` properly on the instance. Re-throw 403 rate-limit errors clearly where callers need to report rate limits. |
| B20 | `backend/src/controllers/reportController.ts` | 152–159 | `disableReportShare` returns `shareableToken: updated.shareableToken` to client even though report is now private. | Never return `shareableToken` when `isPublic === false`. |

---

## 2. Frontend Findings & Proposed Fixes

### 2.1 Fake Auth & GitHub Connection Toggle (Critical / High)

| # | File Path | Lines | Issue | Proposed Fix |
|---|---|---|---|---|
| F1 | `frontend/src/context/AuthContext.tsx` | 12, 23–25, 40–48, 57–80, 98–100, 124–134, 141 | **`loadDemoSession`**, **`loginAsDemo`**, hardcoded `'demo-jwt-token-active'`, `alex.rivera@repoproof.ai`, `repoproof_is_demo`, fake `toggleGitHubConnection` flipping localStorage & setting `githubUsername: 'alexrivera-dev'`, and `isAuthenticated: Boolean(user \|\| token)` treating unverified/stale tokens as logged in. | Remove `loadDemoSession`, `loginAsDemo`, `toggleGitHubConnection`, `repoproof_is_demo`, and `repoproof_gh_connected`. Verify token strictly via `/auth/me` on mount; clear invalid tokens. Set `isAuthenticated: Boolean(user && token)`. |
| F2 | `frontend/src/App.tsx` | 30–41 | **No `ProtectedRoute` wrapper** around authenticated routes (`/dashboard`, `/repositories`, `/skills`, `/interview`, `/reports`, `/profile`, `/settings`). Unauthenticated users can directly navigate into the app shell! | Add `ProtectedRoute` component that checks real `isAuthenticated` (and shows loading spinner while verifying `/auth/me`), redirecting unauthenticated users to `/login`. |
| F3 | `frontend/src/pages/AuthPage.tsx` | 20, 43–46, 102–111, 163–176 | **"Continue with GitHub"** button calls `handleDemoLogin()`! Plus **"Instant Test Access (Simulated Demo Developer)"** button. | Remove demo login button completely. Connect "Continue with GitHub" to real `api.auth.getGitHubAuthUrl()`; if backend reports `configured: false` (503), disable/show honest message explaining GitHub OAuth is not configured on this server. Update placeholder text to neutral examples. |
| F4 | `frontend/src/pages/LandingPage.tsx` | 23–29, 46–48, 85–87, 116–186, 66 | "Try Instant Demo" & "Explore Developer Dashboard" buttons launch fake demo session; preview card shows `alexrivera-dev / event-broker-cluster` hardcoded fake evidence; mentions "Gemini 1.5". | Replace demo buttons with real navigation to `/login` and `/login?tab=register`. Clearly label the landing hero preview as an illustrative format example (no fake `alexrivera-dev` claim) or describe live platform capabilities honestly. Update Gemini label to accurate model wording. |
| F5 | `frontend/src/layouts/AppLayout.tsx` | 27, 128–192, 240–248 | Simulated Demo Mode badge; fake `toggleGitHubConnection` button showing `@alexrivera-dev (Simulated)`; hardcoded Unsplash avatar fallback & `'Alex Rivera'`; sidebar shows hardcoded `"Gemini Reasoning: Ready"` badge without checking backend health! | Remove demo badges and fake toggle. Show real GitHub status (`user.githubUsername` if present, otherwise honest link to `/settings`). Show real user initials avatar fallback instead of stock Unsplash photo. Fetch real `/health` status for Gemini badge (`Active` vs `Unavailable`). |

### 2.2 Seeded Data & Silent Fallbacks in `RepoContext.tsx` (Critical)

| # | File Path | Lines | Issue | Proposed Fix |
|---|---|---|---|---|
| F6 | `frontend/src/context/RepoContext.tsx` | 49–327 | **`SEED_REPOSITORIES`**, **`SEED_ANALYSIS`**, **`SEED_SKILLS`**, **`SEED_INTERVIEWS`** — hundreds of lines of fictional repositories (`event-broker-cluster`, `quantum-query-engine`), fake skills, fake code snippets, fake analyses, and fake interview questions initialized into live React state! | Delete ALL `SEED_*` constants. Initialize `repositories: []`, `activeRepo: null`, `activeAnalysis: null`, `activeSkills: []`, `activeInterviews: []`. |
| F7 | `frontend/src/context/RepoContext.tsx` | 344–378 | Fetches repositories on mount even before login; merges live repos with `SEED_REPOSITORIES`; silently swallows API errors. | Fetch repositories only when authenticated. Store `reposError` and surface real API error states. Never merge mock data. |
| F8 | `frontend/src/context/RepoContext.tsx` | 380–418 | `selectRepository` silently swallows failures, retains stale `activeSkills`/`activeAnalysis`/`activeFiles` from previously selected repo when new repo has none, and doesn't load real interviews! | Clear stale `activeAnalysis`, `activeSkills`, `activeFiles`, `activeInterviews`, `activeInterviewSession` immediately when switching repos. Fetch evidence, analysis, files, and interviews from real endpoints and record honest errors/empty states. |
| F9 | `frontend/src/context/RepoContext.tsx` | 470–488 | `triggerAIAnalysis` merges `{ ...prev, ...res.data.data }` blindly and doesn't refresh `activeAnalysis` properly after AI completes. | Re-fetch or cleanly update `aiAnalysis`, `weaknesses`, `qualityMetrics`, and `aiMetadata` on `activeAnalysis`. |
| F10 | `frontend/src/context/RepoContext.tsx` | 558–570 | `generateInterview` silently swallows errors (`// Keep baseline questions`). Also calls `/interviews/generate` expecting array while backend returns an `InterviewSession` object. | Fix response parsing to handle `InterviewSession` object (`session.questions`) and throw real errors to the UI so users see honest failure messages. |

### 2.3 Hardcoded UI Metrics, Demo Badges & Unpersisted Buttons (High)

| # | File Path | Lines | Issue | Proposed Fix |
|---|---|---|---|---|
| F11 | `frontend/src/pages/DashboardPage.tsx` | 27, 79–101, 143, 192, 248–256, 307–311, 365–403 | Fake `toggleGitHubConnection` banner with `@alexrivera-dev`; hardcoded `"Gemini 1.5"`; hardcoded `"88%"` Quality Index bar on every repo row; every repo row displays `activeAnalysis.detectedArchitecture.pattern` and `activeSkills.length` (from active repo, NOT that row's repo!); hardcoded `"Completed"` status badge even if `not_analyzed`! | Remove fake toggle and `"Demo"` badges. Fetch real `/health` AI status. Display real `repo.analysisStatus` badge per row and real persisted reports (`api.reports.list()`) in the Latest Verification Reports table (with honest empty state). Compute KPI counts across actual user data (`repositories.length`, `api.skills.getStats()`). |
| F12 | `frontend/src/pages/RepoExplorerPage.tsx` | 38, 80–94, 148–157, 210, 229–237 | Demo Baseline filter tab (`sourceFilter === 'demo'`), `repo.isDemo` badges, `hasAnalysis = completed \|\| isDemo`. | Remove Demo Baseline tab and all `isDemo` branches. Show honest loading, error (visible outside modal too), and empty states with Import Repository action. Allow deleting a repository via real `DELETE /api/v1/repositories/:id`. |
| F13 | `frontend/src/pages/RepoAnalysisDetailsPage.tsx` | 69–74, 76, 103–110, 177, 193–197, 297, 305, 323–325, 942–952 | **Hardcoded fallback qualityMetrics** (`modularityScore: 88, securityScore: 84, testCoverageEstimated: 75, documentationScore: 80`) shown even before analysis!; hardcoded `0.9` (90%) confidence; `"Gemini 1.5"` labels; `"Zero hardcoded production secrets detected"` hardcoded check even when never scanned! | Show actual metrics only when `analysis?.qualityMetrics` exists; otherwise show `"Pending Analysis"` / `"—"` honest states. Sync `activeRepo` with URL param `:id` on refresh/deep link! Show dynamic `modelUsed` from backend response. Replace hardcoded secret claim with actual weakness count / confirmed status. |
| F14 | `frontend/src/pages/SkillVerificationPage.tsx` | 69–77, 114, 250–258, 313 | Demo badges, `"Gemini 1.5"` label, `"100% Code-Backed"` and `"Cryptographically verified"` claims even for `detected_unverified` skills; doesn't distinguish `verificationStatus === 'detected_unverified'`. | Remove demo badges. Honestly distinguish Code-Verified (`evidenceList` of source files) vs Manifest-Detected (`detected_unverified`). Show useful empty state when no skills exist. |
| F15 | `frontend/src/pages/TechnicalInterviewPage.tsx` | 147, 149–157, 366, 110 | Demo badge; `"Gemini 1.5 Flash Grounded"` hardcoded labels; doesn't load persisted questions/sessions for active repo; doesn't handle empty `activeRepo` honestly. | Remove demo badge. Update model copy dynamically. Load persisted repo questions via `api.interviews.getByRepo(activeRepo._id)` when switching repos. Show clear empty state if no repository selected or no questions generated yet. |
| F16 | `frontend/src/pages/ProfilePage.tsx` | 28–32, 40–69, 176–196 | **Hardcoded `12 Citations`**, **`94% High Confidence`**, **`Static AST & Gemini 1.5`**, **`Staff Level Engineer`**, fake `https://repoproof.ai/u/alexrivera-dev` share URL (no backend route exists for `/u/:username`!), hardcoded bio & Unsplash avatar. | Fetch real profile & stats from `GET /api/v1/users/profile`. Display actual citation count, actual verification rate, actual repositories/skills. Add real Edit Profile form wired to `PUT /api/v1/users/profile`. Replace fake `/u/` URL with actual report links or honest "Share via Proof Report" button navigating to `/reports`. |
| F17 | `frontend/src/pages/SettingsPage.tsx` | 22–32, 49–85, 88–113, 188–195 | **Fake `handleSave`** only sets local `savedSuccess = true` for 2.5s — **never calls backend API**! **Fake `Purge Cache` button** has no `onClick` handler! Fake GitHub OAuth toggle! | Wire `useEffect` to load real settings from `GET /api/v1/users/settings`. Wire `handleSave` to `PUT /api/v1/users/settings` with real loading/error/success feedback. Remove fake GitHub toggle; display honest OAuth status from `GET /api/v1/auth/github/url` (`configured`). Wire Purge action to honest confirmation dialog + real action or remove if unsupported (let's NOT leave a dead button!). |
| F18 | `frontend/src/services/api.ts` | 12–19, 34 | `repos.list` accepts `demo` filter; no 401 response interceptor to clear expired tokens cleanly. | Remove `'demo'` filter param type. Add clean Axios 401 response interceptor that clears invalid token state. |
| F19 | `frontend/src/types/index.ts` | 9–10, 41, 123, 198, 270 | `authMethod?: 'simulated-demo' \| 'jwt-credentials'` and `isDemo` flags throughout core types. | Remove `'simulated-demo'` and clean up `isDemo` where appropriate (keep optional backend schema compatibility only if needed for existing DB docs, or mark unused). |

---

## 3. Execution Plan

1. **Backend Security & Authenticity Refactor:**
   - Remove demo auth bypasses & `x-demo-user` header bypass (`authController.ts`, `middleware/auth.ts`, `userController.ts`).
   - Strengthen `config/env.ts` production JWT secret validation.
   - Add `bio` to `User` model; remove `default: 85` on `Report.overallScore`.
   - Remove ALL `'demo-user-id-001'` fallbacks and enforce strict ownership checks across ALL controllers (`repo`, `analysis`, `skill`, `interview`, `report`, `user`).
   - Remove ALL hardcoded `expressjs/express` fallback files & fake token metrics from `analysisService.ts`.
   - Remove `getMockResponseForPrompt` & `GEMINI_MOCK_TEST` production bypass from `geminiService.ts`; validate Gemini JSON strictly and extract real `usageMetadata`.
   - Remove silent memory fallbacks in production controllers/services (`repoController.ts`, `analysisService.ts`, `reportService.ts`, `interviewController.ts`) — return honest HTTP 429/503/500 errors when GitHub, Gemini, or MongoDB fail.
   - Clean up `/health` AI Engine status notice and `disableReportShare` token clearing/omission.
2. **Frontend Production Authenticity Refactor:**
   - Clean `types/index.ts` and `services/api.ts` (add 401 interceptor).
   - Rewrite `AuthContext.tsx` (real JWT verification via `/auth/me`, no demo login, no fake GitHub toggle).
   - Add `ProtectedRoute` in `App.tsx`.
   - Rewrite `RepoContext.tsx` (delete all `SEED_*` data, real API loading/error/empty states, clear stale state on repo switch).
   - Update `AppLayout.tsx`, `AuthPage.tsx`, `LandingPage.tsx`, `DashboardPage.tsx`, `RepoExplorerPage.tsx`, `RepoAnalysisDetailsPage.tsx`, `SkillVerificationPage.tsx`, `TechnicalInterviewPage.tsx`, `ProfilePage.tsx`, `SettingsPage.tsx`.
3. **Verification & Testing:**
   - Update/add focused automated tests covering real auth, ownership checks, GitHub import (SSRF, 404, real public repo), Gemini unavailable (503) & mocked-isolated unit tests (in test scripts only, not in production code!), MongoDB persistence, and report privacy.
   - Run `backend`: `npm run typecheck`, `npm run build`.
   - Run `frontend`: `npm run typecheck`, `npm run build`.
   - Run secret scanner (`scan-secrets.js`).
