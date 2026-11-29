# RepoProof AI — System Architecture Specification
**Document Version:** 1.0.0  
**Status:** Approved for Implementation (Phase 1)  
**Authors:** Senior Full-Stack Engineer, AI Architect, UI/UX Designer  

---

## 1. Executive Summary & Vision

**RepoProof AI** is an enterprise-grade GitHub Repository Intelligence and Developer Skill Verification Platform. Modern hiring processes face a pervasive crisis of credibility: resumes frequently state inflated competencies, portfolio sites duplicate boilerplate tutorials, and superficial keywords deceive automated screening tools.

RepoProof AI replaces subjective claims with **verifiable source-code proof**:
1. It ingests public GitHub repositories through the GitHub REST API.
2. It statically traverses codebases, discerning genuine architectural decisions, frameworks, and patterns.
3. It prompts Google Gemini using strict structured JSON schemas to cross-examine source files against purported technical skills.
4. **Golden Rule:** *No skill is ever verified without direct, line-level source code citations (file path, line span, and rationale).*
5. It discovers technical vulnerabilities/weaknesses (unhandled exceptions, lack of tests, security omissions) and synthesizes realistic, repository-grounded technical interview questions.

---

## 2. High-Level Architecture (C4 Model)

### 2.1 System Context Diagram (Level 1)

```mermaid
flowchart TD
    User["Developer / Recruiter / Hiring Team"]
    
    subgraph RepoProofSystem["RepoProof AI Platform"]
        WebClient["Web Application (React + Vite + Tailwind)"]
        APIServer["Backend REST API (Node.js + Express + TS)"]
        Database[("MongoDB Atlas (Persistence Layer)")]
    end
    
    GitHub["GitHub REST API v3 / GraphQL"]
    Gemini["Google Gemini 1.5 / 2.0 API"]

    User -->|"Interacts, Connects Repos, Views Reports"| WebClient
    WebClient -->|"HTTPS / Secure Bearer JWT"| APIServer
    APIServer -->|"Mongoose ODM (BSON)"| Database
    APIServer -->|"Read-only repo tree, commits, blobs"| GitHub
    APIServer -->|"Structured JSON Skill & Weakness Inference"| Gemini
```

### 2.2 Container Diagram (Level 2)

```mermaid
flowchart LR
    subgraph Frontend["Frontend Container (Vercel)"]
        SPA["Single Page App\n(React 18, Vite, TypeScript,\nTailwind CSS, Framer Motion)"]
        Router["Client Router (React Router v6)"]
        StateContext["Auth & Repo Contexts"]
        APIClient["Typed Axios Service Layer"]
        
        SPA --> Router
        Router --> StateContext
        StateContext --> APIClient
    end

    subgraph Backend["Backend Container (Render / Node.js)"]
        Gateway["Express HTTP Gateway\n(CORS, Helmet, Rate Limiter)"]
        AuthMiddleware["JWT Verification & RBAC"]
        Controllers["Domain Controllers\n(Auth, Repos, Analysis, Skills, Interview)"]
        
        subgraph CoreEngines["Core Processing Engines"]
            GithubEngine["GitHub Integration Service\n(Octokit / REST, Rate Limiting, Tree Parser)"]
            RepoEngine["Repository Intelligence Engine\n(Language/AST Heuristics, Pattern Detector)"]
            AIEngine["Gemini AI Verification Service\n(JSON Schema Enforcement, Prompt Orchestrator)"]
        end
        
        Gateway --> AuthMiddleware
        AuthMiddleware --> Controllers
        Controllers --> CoreEngines
    end

    subgraph Storage["Data Tier (MongoDB Atlas)"]
        MongoUsers[("Users Collection")]
        MongoRepos[("Repositories Collection")]
        MongoAnalyses[("Analyses Collection")]
        MongoSkills[("VerifiedSkills Collection")]
        MongoInterviews[("Interviews Collection")]
        MongoReports[("Reports Collection")]
    end

    APIClient -->|"REST Endpoints (/api/v1)"| Gateway
    CoreEngines -->|"Queries / Mutates"| Storage
    GithubEngine -->|"GET /repos, /git/trees"| ExternalGH["GitHub API"]
    AIEngine -->|"generateContent (JSON)"| ExternalAI["Google Gemini API"]
```

---

## 3. Core Engine Specifications

### 3.1 GitHub Repository Integration Engine
- **Authentication**: Supports GitHub OAuth 2.0 and manual public repository ingestion by URL (`owner/repo`).
- **Safety Policy**: **Zero code execution**. Code is analyzed exclusively as static text and AST representations. Untrusted user code is never executed, transpiled, or dynamically evaluated in backend runtimes.
- **Rate Limit Resilience**:
  - Leverages conditional HTTP requests with `ETag` headers to avoid consuming quota when repositories are unchanged.
  - Caches repository directory trees and commit digests in MongoDB with a 24-hour configurable TTL.
  - Employs exponential backoff with jitter on HTTP `403 Rate Limit Exceeded`.

### 3.2 Repository Intelligence Engine
- **Tree Filtering**: Automatically ignores non-code files (e.g. `node_modules`, `dist`, `build`, `vendor`, `.git`, lock files, binaries, binary assets, and generated minified artifacts).
- **Language & Framework Detection**:
  - Manifest analysis: `package.json`, `Cargo.toml`, `go.mod`, `requirements.txt`, `pom.xml`, `build.gradle`, etc.
  - Pattern heuristics: detects Express, React, NestJS, FastAPI, Django, Spring Boot, Next.js, Redux, Docker, Kubernetes, GraphQL.
- **Architectural Pattern Recognition**:
  - Layered / N-Tier Architecture (`controllers`, `services`, `repositories`, `models`).
  - Modular / Feature-Based Architecture (`features/*`).
  - Hexagonal / Clean Architecture (`domain`, `application`, `infrastructure`).
  - Event-driven (`subscribers`, `events`, `queues`, `producers`).

### 3.3 AI Skill Verification Engine (Google Gemini)
- **Deterministic Structured Output**: Utilizes Gemini's structured response capability (`responseMimeType: "application/json"` with schema definitions).
- **Evidence Verification Protocol**:
  1. The engine provides code segments alongside file metadata to Gemini.
  2. Gemini maps candidate skills (e.g. "Distributed Caching with Redis", "JWT Refresh Token Rotation", "Optimistic Concurrency Control") to specific code evidence.
  3. Strict condition: For any skill marked as verified:
     - `filePath`: relative path within repo.
     - `lineStart` and `lineEnd`: exact line bounds.
     - `codeSnippet`: verbatim snippet from the file.
     - `explanation`: clear technical rationale of why this proves the competence.
     - `confidenceScore`: float (0.0 to 1.0).

### 3.4 Technical Weakness Analysis Engine
- Analyzes areas of vulnerability or incomplete implementations:
  - Missing boundary checks and lack of error propagation.
  - Absent unit, integration, or end-to-end tests (detecting missing `__tests__` or `*.test.ts` files).
  - Missing API documentation (OpenAPI / Swagger / JSDoc).
  - Hardcoded credentials or non-standard security practices.
- Generates actionable, constructive recommendations with prioritized urgency (`low`, `medium`, `high`).

### 3.5 AI Technical Interview Generator
- Extracts nuanced logic from the repository and creates multi-tier interview questions:
  - **Junior/Beginner**: Syntax, framework fundamentals, and basic routing/component lifecycles.
  - **Intermediate**: Architectural decisions, database query optimization, data normalization, state propagation.
  - **Advanced / Staff-level**: Concurrency, edge-case failure modes, distributed system trade-offs, security vulnerabilities.
- For every question:
  - References the real source file and line.
  - Provides a comprehensive Model Answer and Evaluation Rubric.

---

## 4. Security Architecture

1. **Secret Isolation**:
   - Zero API keys (`GEMINI_API_KEY`, `GITHUB_CLIENT_SECRET`, `JWT_SECRET`) are bundled or accessible within client-side code.
   - All external API calls originate exclusively from the backend Node.js microservice.
2. **Token Security**:
   - Authentication uses JSON Web Tokens (JWT) with standard expiration and secure signatures.
   - GitHub OAuth tokens are encrypted at rest using AES-256-GCM before storage in MongoDB.
3. **Defense in Depth**:
   - HTTP Headers: Enforced via `helmet` (HSTS, Content Security Policy, X-Frame-Options: DENY, X-Content-Type-Options: nosniff).
   - Rate Limiting: Enforced via `express-rate-limit` per IP address for public endpoints and per user ID for authenticated calls.
   - Input Validation: Strict request validation via schema validators preventing injection attacks.

---

## 5. Deployment & Infrastructure Strategy

| Component | Target Provider | Configuration / Tier |
|---|---|---|
| **Frontend SPA** | Vercel | Static Edge Hosting, Global CDN, SSL termination |
| **Backend API** | Render / Railway | Node.js LTS Container, Health Checks, Auto-restart |
| **Database** | MongoDB Atlas | M0 (Sandbox / Evaluation) / M10 Dedicated Production Cluster |
| **AI Processing** | Google Cloud (Gemini) | Direct API Integration with Gemini 1.5/2.0 |
| **Source Control** | GitHub | CI/CD GitHub Actions Pipeline |
