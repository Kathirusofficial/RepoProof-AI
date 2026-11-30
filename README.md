# RepoProof AI 🛡️
> **AI-Powered GitHub Repository Intelligence and Developer Skill Verification Platform**

[![Vercel Deployment](https://img.shields.io/badge/Frontend-Vercel-black?style=flat&logo=vercel)](https://vercel.com)
[![Render Backend](https://img.shields.io/badge/Backend-Render-46E3B7?style=flat&logo=render)](https://render.com)
[![MongoDB Atlas](https://img.shields.io/badge/Database-MongoDB%20Atlas-47A248?style=flat&logo=mongodb)](https://www.mongodb.com/cloud/atlas)
[![Google Gemini](https://img.shields.io/badge/AI-Gemini%203.1%20Flash%20Lite-4285F4?style=flat&logo=google)](https://aistudio.google.com)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-blue?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

RepoProof AI verifies developer technical competence through **verifiable source code**, not inflated resume claims. By analyzing actual GitHub repositories, it extracts code structures, identifies software architecture patterns, and maps technical competencies to direct, line-level code citations.

---

## 🌟 Key Architecture & Principles

1. **Strict Evidence Requirement**: No technical skill is ever claimed without direct, concrete code citations (`filePath`, line bounds, and rationale). Markdown documents (`.md`, `.txt`) are strictly rejected from code-verified evidence.
2. **Deterministic AI Verification**: Google Gemini 3.1 Flash Lite generates structured JSON payloads adhering to typed schemas with strict grounded weakness validation.
3. **Zero Untrusted Code Execution**: Static AST and text traversal only. Source code is never dynamically executed or evaluated in backend runtimes.
4. **Security by Design**: Complete secret isolation (Gemini API keys, MongoDB Atlas credentials, and GitHub tokens never touch browser runtimes), rate limiting, and JWT authentication.
5. **Modern Engineering Aesthetic**: Sleek obsidian/charcoal dark-mode palette, responsive layouts, and actionable developer-focused telemetry.
6. **Production Reliability**: Enforced MongoDB Atlas gating in production, dynamic CORS allowlisting for Vercel edge domains, SPA client routing rewrites, and graceful connection teardown.

---

## 🏗️ Production Architecture

```
                                  +-----------------------------+
                                  |     Vercel Edge Network     |
                                  |  (React SPA / Vite Bundle)  |
                                  | https://repoproof.vercel.app|
                                  +--------------+--------------+
                                                 |
                                                 | HTTPS / JSON (REST)
                                                 v
                                  +-----------------------------+
                                  |     Render Web Service      |
                                  |  Node.js / Express Backend  |
                                  |  https://repoproof-backend  |
                                  |       .onrender.com         |
                                  +---+----------+----------+---+
                                      |          |          |
               +----------------------+          |          +-----------------------+
               |                                 |                                  |
               v                                 v                                  v
+-----------------------------+   +-----------------------------+   +-----------------------------+
|     MongoDB Atlas (Cloud)   |   |    Google Gemini 3.1 AI     |   |     GitHub REST API v3      |
| Production Database Cluster |   |   Structured Inference      |   |   Repository & Source Code  |
|  mongodb+srv://...          |   |   gemini-3.1-flash-lite     |   |   Rate Limit: 5,000 req/hr  |
+-----------------------------+   +-----------------------------+   +-----------------------------+
```

---

## 🛠️ Technology Stack

| Tier | Technologies | Production Platform |
|---|---|---|
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, Framer Motion, Lucide React, React Router v6 | **Vercel Edge Network** |
| **Backend** | Node.js LTS, Express.js, TypeScript, Mongoose ODM, Helmet, Morgan, Express Rate Limit | **Render Web Service** |
| **Database** | MongoDB Atlas (Production Cluster with strict gating & resilient dev fallback) | **MongoDB Atlas Cloud** |
| **AI Engine** | Google Gemini API (`gemini-3.1-flash-lite`) | **Google Cloud / AI Studio** |
| **Integration** | GitHub REST API v3 (Fine-grained token support & cached fallback resilience) | **GitHub Developer Platform** |
| **Reports** | Pure in-memory multi-page publication PDF generation (`pdfkit`) | **Stateless Containers** |

---

## 📁 Repository Structure

```
RepoProof-AI/
├── backend/                  # Node.js + Express + TypeScript REST API
│   ├── src/
│   │   ├── config/           # Database (Atlas gating) & environment configurations
│   │   ├── controllers/      # Domain controllers (auth, repos, analyses, skills, interviews, reports)
│   │   ├── middleware/       # Auth (JWT), rate limiting, error handling, validation
│   │   ├── models/           # Mongoose schemas (User, Repository, Analysis, Skill, Interview, Report)
│   │   ├── routes/           # Express API route modules
│   │   ├── services/         # GitHub REST, Gemini AI, Report PDF, and analysis services
│   │   ├── types/            # Shared TypeScript data models
│   │   ├── utils/            # Logging and standard API response envelopes
│   │   ├── validators/       # Zod request payload schemas
│   │   └── index.ts          # Server entry point with dynamic CORS & graceful shutdown
│   ├── scripts/              # Automated verification test suites (Phases 1–5)
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                 # React + Vite + TypeScript SPA
│   ├── src/
│   │   ├── components/       # Reusable UI library (Button, Badge, Card, Modal, CodeSnippet, etc.)
│   │   ├── context/          # AuthContext & RepoContext state managers
│   │   ├── layouts/          # Responsive AppLayout with sidebar & header
│   │   ├── pages/            # 9 core application pages (Reports, Verification, Interview, etc.)
│   │   ├── services/         # Typed Axios REST API client
│   │   ├── types/            # Frontend interfaces
│   │   ├── utils/            # Class merging & formatting utilities
│   │   ├── App.tsx           # Route declarations with SPA support
│   │   └── main.tsx          # Client entry point
│   ├── vercel.json           # Vercel SPA routing rewrites & security headers
│   ├── package.json
│   └── vite.config.ts
│
├── docs/                     # Engineering documentation & quality audit reports
│   ├── phase1-audit.md       # Phase 1 UI & navigation audit
│   ├── phase2-audit.md       # Phase 2 GitHub engine verification
│   ├── phase3-live-verification.md # Gemini AI live integration report
│   ├── phase4-final-security-audit.md # PDF & Evidence integrity gate
│   ├── phase5-deployment-audit.md    # Production readiness audit
│   └── phase5-deployment-guide.md    # Step-by-step Atlas, Render & Vercel deployment guide
│
├── render.yaml               # Render Blueprint Infrastructure-as-Code specification
├── .env.example              # Unified environment variable documentation
└── README.md                 # Project documentation
```

---

## 🚀 Quick Start (Local Development)

### 1. Prerequisites
- **Node.js** >= 18.0.0
- **npm** >= 9.0.0
- **MongoDB** (Local instance or MongoDB Atlas free cluster)
- **Google Gemini API Key** ([Get free key](https://aistudio.google.com/))

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Configure GEMINI_API_KEY and MONGODB_URI in .env
npm install
npm run dev
```
The REST API starts on `http://localhost:5000`. Health check accessible at `http://localhost:5000/api/v1/health`.

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🚢 Production Deployment

Detailed step-by-step instructions are available in [docs/phase5-deployment-guide.md](file:///c:/Users/Administrator/Downloads/RepoProof%20AI/docs/phase5-deployment-guide.md).

### Summary Checklist:
1. **MongoDB Atlas**:
   - Provision an M0/M10 cluster on AWS or GCP.
   - Create a database user with `readWriteAnyDatabase` privileges.
   - Allow IP access from `0.0.0.0/0` (Render cloud fleet).
   - Obtain your SRV connection URI: `mongodb+srv://...`
2. **Render (Backend)**:
   - Deploy as a Web Service using either the `render.yaml` Blueprint or manual setup.
   - Build Command: `npm install --include=dev && npm run build`
   - Start Command: `npm start`
   - Set Environment Variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `GEMINI_API_KEY`.
   - Health check path: `/api/v1/health`.
3. **Vercel (Frontend)**:
   - Import Git repository and set Root Directory to `frontend`.
   - Framework preset: `Vite`.
   - Build Command: `npm run build`.
   - Environment Variable: `VITE_API_URL=https://repoproof-backend.onrender.com/api/v1`.
   - SPA rewrites are handled automatically via `frontend/vercel.json`.

---

## 🧪 Verification & Audit Suites

RepoProof AI includes a comprehensive, multi-phase automated test harness:

```bash
# Phase 5: Production Deployment & Reliability Verification Suite (30 tests)
node backend/scripts/test-phase5-production.js

# Phase 4: Final Security, Evidence Integrity & PDF Audit Suite (26 tests)
node backend/scripts/test-phase4-final-audit.js

# Full TypeScript Compilation & Typecheck
cd backend && npm run build && npm run typecheck
cd ../frontend && npm run build && npm run typecheck
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
