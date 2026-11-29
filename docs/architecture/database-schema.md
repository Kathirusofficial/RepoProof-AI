# RepoProof AI — Database Schema Specification
**Database Engine:** MongoDB Atlas  
**Object Document Mapper:** Mongoose v8.x (TypeScript)  
**Document Version:** 1.0.0  

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    User ||--o{ Repository : "owns / tracks"
    User ||--o{ Analysis : "triggers"
    User ||--o{ Report : "generates"
    Repository ||--o{ Analysis : "subject of"
    Analysis ||--o{ Skill : "identifies"
    Analysis ||--o{ Interview : "produces"
    Report }|--|{ Skill : "references"
    Report }|--|| Analysis : "summarizes"

    User {
        ObjectId _id PK
        string email UK
        string passwordHash
        string githubId UK
        string githubUsername
        string avatarUrl
        string name
        string role
        string encryptedGithubToken
        object settings
        date createdAt
        date updatedAt
    }

    Repository {
        ObjectId _id PK
        ObjectId userId FK
        string githubRepoId UK
        string name
        string fullName
        string owner
        string htmlUrl
        string description
        string defaultBranch
        string primaryLanguage
        array languages
        number starsCount
        number forksCount
        number openIssuesCount
        boolean isPrivate
        date lastSyncedAt
        date createdAt
    }

    Analysis {
        ObjectId _id PK
        ObjectId repositoryId FK
        ObjectId userId FK
        string status "queued | processing | completed | failed"
        string commitSha
        string branch
        object fileTreeSummary
        object detectedFrameworks
        string detectedArchitecture
        object qualityMetrics
        array weaknesses
        object aiMetadata
        date completedAt
        date createdAt
    }

    Skill {
        ObjectId _id PK
        ObjectId analysisId FK
        ObjectId repositoryId FK
        ObjectId userId FK
        string skillName
        string category "frontend | backend | database | devops | architecture | security"
        number confidenceScore "0.0 - 1.0"
        string proficiencyLevel "beginner | intermediate | advanced | expert"
        array evidenceList "code citations"
        date createdAt
    }

    Interview {
        ObjectId _id PK
        ObjectId analysisId FK
        ObjectId repositoryId FK
        ObjectId userId FK
        string difficulty "beginner | intermediate | advanced"
        string topic
        string question
        string fileCitation
        string codeSnippet
        string modelAnswer
        string explanation
        array evaluationCriteria
        date createdAt
    }

    Report {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId analysisId FK
        ObjectId repositoryId FK
        string reportSlug UK
        string shareableToken
        boolean isPublic
        number overallScore
        object summary
        array keyHighlights
        date createdAt
    }
```

---

## 2. Detailed Collections & Mongoose Schemas

### 2.1 `users` Collection
Stores registered developers, credentials, profile details, and encrypted GitHub OAuth credentials.

```typescript
{
  _id: ObjectId,
  email: { type: String, required: true, unique: true, index: true },
  passwordHash: { type: String, select: false },
  githubId: { type: String, sparse: true, unique: true, index: true },
  githubUsername: { type: String, index: true },
  avatarUrl: { type: String },
  name: { type: String },
  role: { type: String, enum: ['developer', 'recruiter', 'admin'], default: 'developer' },
  encryptedGithubToken: { type: String, select: false }, // AES-256-GCM cipher
  settings: {
    theme: { type: String, default: 'dark' },
    emailNotifications: { type: Boolean, default: true },
    publicProfile: { type: Boolean, default: true },
    customGeminiApiKey: { type: String, select: false }
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}
```

### 2.2 `repositories` Collection
Caches metadata and tree references for connected or queried GitHub repositories.

```typescript
{
  _id: ObjectId,
  userId: { type: ObjectId, ref: 'User', index: true },
  githubRepoId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  fullName: { type: String, required: true, index: true }, // e.g. "octocat/Hello-World"
  owner: { type: String, required: true },
  htmlUrl: { type: String, required: true },
  description: { type: String },
  defaultBranch: { type: String, default: 'main' },
  primaryLanguage: { type: String },
  languages: [{ name: String, bytes: Number, percentage: Number }],
  starsCount: { type: Number, default: 0 },
  forksCount: { type: Number, default: 0 },
  openIssuesCount: { type: Number, default: 0 },
  isPrivate: { type: Boolean, default: false },
  lastSyncedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
}
```

### 2.3 `analyses` Collection
Represents a discrete repository scanning execution, including code heuristics and AI reasoning results.

```typescript
{
  _id: ObjectId,
  repositoryId: { type: ObjectId, ref: 'Repository', required: true, index: true },
  userId: { type: ObjectId, ref: 'User', required: true, index: true },
  status: { 
    type: String, 
    enum: ['queued', 'processing', 'completed', 'failed'], 
    default: 'queued', 
    index: true 
  },
  commitSha: { type: String },
  branch: { type: String },
  fileTreeSummary: {
    totalFiles: Number,
    totalLines: Number,
    filteredCodeFiles: Number
  },
  detectedFrameworks: [{
    name: String,
    version: String,
    confidence: Number
  }],
  detectedArchitecture: {
    pattern: String, // e.g. "Clean Architecture", "Modular Monolith"
    description: String,
    confidence: Number
  },
  qualityMetrics: {
    testCoverageEstimated: Number, // Percentage 0 - 100
    documentationScore: Number,    // 0 - 100
    modularityScore: Number,       // 0 - 100
    securityScore: Number          // 0 - 100
  },
  weaknesses: [{
    title: String,
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'] },
    category: String, // "testing" | "security" | "error-handling" | "architecture"
    description: String,
    location: { filePath: String, lineStart: Number, lineEnd: Number },
    recommendation: String
  }],
  aiMetadata: {
    modelUsed: String,
    promptTokens: Number,
    candidateTokens: Number,
    processingTimeMs: Number
  },
  errorMessage: { type: String },
  completedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
}
```

### 2.4 `skills` Collection
Stores atomic skills verified with strict evidence citations.

```typescript
{
  _id: ObjectId,
  analysisId: { type: ObjectId, ref: 'Analysis', required: true, index: true },
  repositoryId: { type: ObjectId, ref: 'Repository', required: true, index: true },
  userId: { type: ObjectId, ref: 'User', required: true, index: true },
  skillName: { type: String, required: true, index: true },
  category: { 
    type: String, 
    enum: ['frontend', 'backend', 'database', 'devops', 'architecture', 'security'],
    required: true,
    index: true
  },
  confidenceScore: { type: Number, min: 0, max: 1, required: true },
  proficiencyLevel: { 
    type: String, 
    enum: ['beginner', 'intermediate', 'advanced', 'expert'],
    required: true 
  },
  evidenceList: [{
    filePath: { type: String, required: true },
    lineStart: { type: Number, required: true },
    lineEnd: { type: Number, required: true },
    codeSnippet: { type: String, required: true },
    explanation: { type: String, required: true }
  }],
  createdAt: { type: Date, default: Date.now }
}
```

### 2.5 `interviews` Collection
Houses technical interview questions generated from actual repository logic.

```typescript
{
  _id: ObjectId,
  analysisId: { type: ObjectId, ref: 'Analysis', required: true, index: true },
  repositoryId: { type: ObjectId, ref: 'Repository', required: true, index: true },
  userId: { type: ObjectId, ref: 'User', required: true, index: true },
  difficulty: { 
    type: String, 
    enum: ['beginner', 'intermediate', 'advanced'], 
    required: true, 
    index: true 
  },
  topic: { type: String, required: true },
  question: { type: String, required: true },
  fileCitation: { type: String, required: true }, // e.g. "src/middleware/auth.ts:42"
  codeSnippet: { type: String },
  modelAnswer: { type: String, required: true },
  explanation: { type: String, required: true },
  evaluationCriteria: [{ type: String }],
  createdAt: { type: Date, default: Date.now }
}
```

### 2.6 `reports` Collection
Composite shareable reports synthesized from an analysis and its verified skills.

```typescript
{
  _id: ObjectId,
  userId: { type: ObjectId, ref: 'User', required: true, index: true },
  analysisId: { type: ObjectId, ref: 'Analysis', required: true, unique: true },
  repositoryId: { type: ObjectId, ref: 'Repository', required: true },
  reportSlug: { type: String, required: true, unique: true, index: true },
  shareableToken: { type: String, required: true, index: true },
  isPublic: { type: Boolean, default: true },
  overallScore: { type: Number, min: 0, max: 100 },
  summary: {
    headline: String,
    executiveSummary: String,
    topStrengths: [String],
    primaryStack: [String]
  },
  createdAt: { type: Date, default: Date.now }
}
```

---

## 3. Database Indexes

- `users`: `email` (unique), `githubId` (sparse unique), `githubUsername`.
- `repositories`: `fullName` (compound with `userId`), `githubRepoId`.
- `analyses`: `repositoryId` (index), `userId` (index), `status` (index), compound `(repositoryId, createdAt)`.
- `skills`: `analysisId` (index), `userId` (index), `category` (index), `skillName` (index).
- `interviews`: `analysisId` (index), `difficulty` (index).
- `reports`: `reportSlug` (unique), `shareableToken` (index).
