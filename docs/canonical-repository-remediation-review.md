# RepoProof AI — Canonical Repository Remediation Review

**Review Date:** December 29, 2026  
**Canonical Repository:** `C:\Users\Administrator\OneDrive\Desktop\RepoProof AI`  
**Backup Source Workspace:** `C:\Users\Administrator\Downloads\RepoProof AI` *(kept untouched)*  
**Status:** Transferred & Verified — **NOT staged, committed, pushed, merged, or deployed**

---

## 1. Branch & Repository Identity

| Field | Value |
|---|---|
| **Canonical Root** | `C:/Users/Administrator/OneDrive/Desktop/RepoProof AI` |
| **Remote (`origin`)** | `https://github.com/Kathirusofficial/RepoProof-AI.git` |
| **Base Branch (`main`)** | `eadbe8c` (`fix: include TypeScript dev dependencies in Render build`) — **untouched, 3 commits preserved** |
| **Working Branch** | `security-remediation` (created from `main` via `git switch -c security-remediation`) |
| **Current `HEAD`** | `eadbe8c` (no commits added) |
| **Staged Files** | **0** (`git diff --cached --name-only` is empty) |

---

## 2. Number of Transferred Files

- **Total transferred:** **61 files**
  - **57 modified files** (4 dependency manifests/lockfiles, 31 backend source files, 6 backend test scripts, 16 frontend source/config files)
  - **4 new untracked files:**
    1. `backend/scripts/test-production-authenticity.js`
    2. `docs/pre-commit-production-readiness-report.md`
    3. `docs/production-authenticity-audit.md`
    4. `docs/security-remediation-report.md`
- **Strictly excluded (never copied):** `.git`, `.env` / `backend/.env`, `node_modules`, `dist`, `test.txt`
- **Review report generated in canonical repo:** `docs/canonical-repository-remediation-review.md`

---

## 3. Hash Verification Results

Every copied file's SHA-256 hash in `C:\Users\Administrator\OneDrive\Desktop\RepoProof AI` was verified immediately after copying against `C:\Users\Administrator\Downloads\RepoProof AI`:

- **Verified:** **61 / 61**
- **Hash mismatches:** **0**
- **Forbidden path matches:** **0**

---

## 4. Git Diff Summary

- **`git diff --shortstat`:** `57 files changed, 3171 insertions(+), 3057 deletions(-)`
- **`git diff --check`:** **Exit 0** (no whitespace or conflict-marker errors; Git emitted standard Windows LF→CRLF advisory notices only)
- **Untracked files (`??`):** the 4 transferred files above + this report (`docs/canonical-repository-remediation-review.md`)
- **Staged files:** **0**

---

## 5. Build & Test Results (Executed Inside Canonical Repository)

| Check | Exit Code | Result |
|---|:---:|---|
| Backend `npm ci` | `0` | Added 165 packages, audited 166 packages in 7s (`found 0 vulnerabilities`) |
| Frontend `npm ci` | `0` | Added 167 packages, audited 168 packages in 16s (2 dev-only advisories; 0 prod) |
| Backend `npm run typecheck` & `npm run build` | `0` | Passed, 0 TypeScript errors, compiled to `backend/dist/` |
| Frontend `npm run typecheck` | `0` | Passed, 0 TypeScript errors |
| Frontend `npm run build` *(without `VITE_API_URL`)* | `1` *(expected)* | Failed cleanly with `[BUILD ERROR] VITE_API_URL is required for production builds.` |
| Frontend `npm run build` *(with `VITE_API_URL=https://api.example.invalid/api/v1`)* | `0` | Built cleanly (`dist/index.html` 1.35 kB, CSS 35.35 kB, JS 478.99 kB) |
| Frontend bundle inspection (`index-BQ3UoVD2.js`) | `0` | `localhost:5000=false`, `AIzaSy=false`, `customGeminiApiKey=false`, `mongodb+srv=false`, `JWT_SECRET=false`, `GITHUB_TOKEN=false` |
| Secret scanner (`node backend/scripts/scan-secrets.js`) | `0` | **`0 secret violations detected`** across 61 candidate files; `.env`, `backend/.env`, `frontend/.env`, `test.txt` confirmed ignored |
| `npx tsx scripts/test-weakness-evidence.ts` | `0` | **6 / 6 passed (100%)** |
| `npx tsx scripts/test-phase3-engine.ts` | `0` | **12 / 12 passed (100%)** (isolated `axios.post` stub — zero live Gemini calls; `GEMINI_MOCK_TEST=true` ignored) |
| `node scripts/test-production-authenticity.js` | `0` | **23 / 23 passed** against local MongoDB (auth, demo bypass blocked, settings/BYOK removal, SSRF 422, honest GitHub HTTP 429) |
| Targeted security, CORS, ownership, interview & Mongoose 9 suite (`scratch/verify-canonical.ts`) | `0` | **14 / 14 passed** (500 masking, `HS384` rejected / `HS256` accepted, CORS exact/preview/403 block, `lookup-public` 401, limiter headers `15`/`30`/`25`, `Interview`/`InterviewSession`/`Analysis`/`User`/`ReportService` ownership & revocation) |

---

## 6. Dependency Audit Results

| App | Command | Result |
|---|---|---|
| **Backend** | `npm audit --omit=dev` | **`found 0 vulnerabilities`** (`axios@1.23.0`, `zod@4.6.7`, `mongoose@9.13.7`, `mongodb@7.9.1`) |
| **Frontend** | `npm audit --omit=dev` | **`found 0 vulnerabilities`** (`axios@1.23.0`, `react-router-dom@7.18.8`) |
| **Frontend (incl. devDeps)** | `npm ci` audit output | 2 dev-only advisories (`vite <=6.4.5` critical, `esbuild <=0.24.2` moderate) — **not shipped in production bundle** |

No `npm audit fix --force` or unplanned dependency changes were made.

---

## 7. Remaining Blockers & Notes

1. **GitHub API unauthenticated rate limit (test blocker only):** `test-production-authenticity.js` stopped cleanly at Suite 4 with honest HTTP `429` (`Remaining: 0`, resetting at `4:02:34 PM`). Re-run Suites 4B–7 (live GitHub import, analysis, PDF, and share-link E2E) once quota resets or a read-only `GITHUB_TOKEN` is set in `backend/.env`.
2. **Mongoose 9 deprecation warning (non-blocking):** `{ new: true }` in `findOneAndUpdate()` emits a warning suggesting `{ returnDocument: 'after' }`.
3. **Frontend `devDependencies`:** `vite <=6.4.5` and `esbuild <=0.24.2` appear only in dev tooling (0 production vulnerabilities).
4. **Interactive browser smoke test:** Recommended before deploying after the React Router v6 → v7 upgrade.
5. **Cloud environment setup:** MongoDB Atlas Network Access, Render env vars, and Vercel `VITE_API_URL` remain to be configured when deploying.

---

## 8. Unexpected File Changes

**None.** Exact transferred file count matched the identity report (`57` modified + `4` new = `61` files), `0` hash mismatches, `0` forbidden paths copied, and only this review document (`docs/canonical-repository-remediation-review.md`) was additionally created in the canonical repository.

`Downloads\RepoProof AI` remains untouched as a backup.
