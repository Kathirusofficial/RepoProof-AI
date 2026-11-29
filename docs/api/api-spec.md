# RepoProof AI — REST API Specification
**Version:** v1.0.0  
**Base URL:** `/api/v1`  
**Protocol:** HTTPS  
**Content-Type:** `application/json`  

---

## 1. Authentication & Security
Requests to protected endpoints must provide a valid JSON Web Token via standard Bearer authentication:
```http
Authorization: Bearer <jwt_access_token>
```
Standard Response Envelope:
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful",
  "timestamp": "2026-11-28T09:45:00.000Z"
}
```

Error Response Envelope:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR | UNAUTHORIZED | NOT_FOUND | RATE_LIMITED | INTERNAL_ERROR",
    "message": "Human-readable error description",
    "details": []
  },
  "timestamp": "2026-11-28T09:45:00.000Z"
}
```

---

## 2. API Endpoints

### 2.1 Authentication (`/auth`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register with email and password |
| `POST` | `/auth/login` | Public | Authenticate with email/password; returns JWT |
| `GET` | `/auth/me` | Protected | Fetch authenticated user context |
| `GET` | `/auth/github/url` | Public | Get GitHub OAuth authorization URL |
| `POST` | `/auth/github/callback` | Public | Exchange GitHub code for session token |
| `POST` | `/auth/logout` | Protected | Invalidate session |

### 2.2 Repositories (`/repositories`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/repositories` | Protected | List user's connected/imported repositories |
| `POST` | `/repositories/import` | Protected | Import public or connected repo (`owner/repo`) |
| `GET` | `/repositories/:id` | Protected | Get single repository metadata |
| `GET` | `/repositories/lookup-public` | Public | Check and preview any public GitHub repository |
| `DELETE` | `/repositories/:id` | Protected | Remove repository from user tracking |

### 2.3 Repository Analysis Engine (`/analyses`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/analyses/trigger` | Protected | Initiate static code traversal & AI skill verification |
| `GET` | `/analyses/:id` | Protected | Get status and results of a specific analysis run |
| `GET` | `/analyses/repository/:repoId` | Protected | List historical analysis runs for a repository |
| `GET` | `/analyses/:id/tree` | Protected | Get filtered file tree representation |

### 2.4 Skill Verification (`/skills`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/skills` | Protected | Fetch user's aggregated verified skills |
| `GET` | `/skills/repository/:repoId` | Protected | Fetch verified skills for a specific repository |
| `GET` | `/skills/:id/evidence` | Protected | Retrieve full code snippet and explanation for a skill |
| `GET` | `/skills/stats` | Protected | Get categorized skill distribution & confidence index |

### 2.5 Technical Interview Generator (`/interviews`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/interviews/generate` | Protected | Generate repository-grounded interview questions |
| `GET` | `/interviews/repository/:repoId` | Protected | Get generated questions grouped by difficulty |
| `GET` | `/interviews/:id/answer` | Protected | Retrieve model answer and evaluation rubric |

### 2.6 Developer Verification Reports (`/reports`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/reports/generate` | Protected | Generate comprehensive evidence-grounded Developer Proof Report |
| `POST` | `/reports/generate/:analysisId` | Protected | Backward-compatible generation by analysis ID |
| `GET` | `/reports` | Protected | List user's report history (supports `?repositoryId=`) |
| `GET` | `/reports/:id` | Protected | Retrieve full report by ID or Slug |
| `GET` | `/reports/:id/pdf` | Protected | Download publication-grade multi-page PDF report |
| `POST` | `/reports/:id/share` | Protected | Enable public sharing and issue non-guessable share token |
| `DELETE` | `/reports/:id/share` | Protected | Disable public sharing and revoke public access |

### 2.7 Public Verification Artifacts (`/public`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/public/reports/:token` | Public | View sanitized public verification report |
| `GET` | `/public/reports/:token/pdf` | Public | Download verified PDF artifact without authentication |

### 2.8 User & Settings (`/users`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/users/profile` | Protected | Get developer public profile data |
| `PUT` | `/users/profile` | Protected | Update profile bio, links, target roles |
| `GET` | `/users/settings` | Protected | Get user account settings |
| `PUT` | `/users/settings` | Protected | Update preferences and optional BYO Gemini API key |

### 2.8 System Health (`/health`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/health` | Public | System liveness, database connection, AI readiness |
