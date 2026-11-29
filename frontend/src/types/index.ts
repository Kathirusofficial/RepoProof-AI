export interface User {
  id: string;
  email: string;
  name: string;
  role: 'developer' | 'recruiter' | 'admin';
  githubUsername?: string;
  avatarUrl?: string;
  bio?: string;
  isDemo?: boolean;
  authMethod?: 'simulated-demo' | 'jwt-credentials';
  settings?: {
    theme: 'dark' | 'light';
    emailNotifications: boolean;
    publicProfile: boolean;
    hasCustomApiKey?: boolean;
  };
}

export interface RepositoryLanguage {
  name: string;
  bytes: number;
  percentage: number;
}

export interface Repository {
  _id: string;
  userId: string;
  githubRepoId: string;
  name: string;
  fullName: string;
  owner: string;
  htmlUrl: string;
  description: string;
  defaultBranch: string;
  primaryLanguage: string;
  languages: RepositoryLanguage[];
  starsCount: number;
  forksCount: number;
  openIssuesCount: number;
  isPrivate: boolean;
  isDemo?: boolean;
  lastAnalyzedAt?: string;
  analysisStatus?: 'not_analyzed' | 'queued' | 'processing' | 'completed' | 'failed';
  lastSyncedAt?: string;
  createdAt?: string;
}

export interface RepositoryFile {
  path: string;
  size: number;
  sha: string;
}

export interface RepositoryFilesResponse {
  repositoryId: string;
  fullName: string;
  branch: string;
  stats: {
    totalItems: number;
    filteredCodeFiles: number;
    directories: number;
    truncated: boolean;
  };
  files: RepositoryFile[];
  rateLimit?: any;
}

export interface QualityMetrics {
  testCoverageEstimated: number;
  documentationScore: number;
  modularityScore: number;
  securityScore: number;
}

export interface WeaknessItem {
  title: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'testing' | 'security' | 'error-handling' | 'architecture' | 'input-validation' | 'performance' | 'dependency';
  description: string;
  whyItMatters?: string;
  location?: {
    filePath: string;
    lineStart?: number;
    lineEnd?: number;
  };
  verbatimSnippet?: string;
  recommendation: string;
  confidence?: number;
  isConfirmed?: boolean;
}

export interface AIAnalysisData {
  status: 'not_started' | 'in_progress' | 'completed' | 'failed' | 'unavailable';
  projectPurpose?: string;
  architectureOverview?: string;
  frontendDesign?: string;
  backendDesign?: string;
  mainModules?: Array<{
    name: string;
    description: string;
    responsibilities: string[];
  }>;
  apiDesignObservations?: string;
  databaseObservations?: string;
  authObservations?: string;
  errorHandlingObservations?: string;
  testingObservations?: string;
  techStackExplanation?: string;
  technicalStrengths?: string[];
  areasForImprovement?: string[];
  modelUsed?: string;
  completedAt?: string;
  errorMessage?: string;
}

export interface Analysis {
  _id: string;
  repositoryId: string;
  userId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  commitSha?: string;
  branch?: string;
  isDemo?: boolean;
  fileTreeSummary?: {
    totalFiles: number;
    totalLines: number;
    filteredCodeFiles: number;
  };
  detectedFrameworks?: Array<{
    name: string;
    version?: string;
    confidence: number;
  }>;
  detectedArchitecture?: {
    pattern: string;
    description: string;
    confidence: number;
  };
  detectedAPIRoutes?: Array<{
    method: string;
    path: string;
    file: string;
    line: number;
  }>;
  detectedDatabases?: Array<{
    name: string;
    type: string;
    file: string;
    line: number;
  }>;
  detectedAuthPatterns?: Array<{
    pattern: string;
    description: string;
    file: string;
    line: number;
  }>;
  detectedTestingFrameworks?: Array<{
    name: string;
    file: string;
    line: number;
  }>;
  detectedConfigFiles?: Array<{
    name: string;
    path: string;
    category: string;
  }>;
  qualityMetrics?: QualityMetrics;
  weaknesses?: WeaknessItem[];
  aiAnalysis?: AIAnalysisData;
  aiMetadata?: {
    modelUsed: string;
    promptTokens: number;
    candidateTokens: number;
    processingTimeMs: number;
  };
  completedAt?: string;
  createdAt: string;
}

export interface SkillEvidence {
  filePath: string;
  lineStart: number;
  lineEnd: number;
  codeSnippet: string;
  explanation: string;
}

export interface VerifiedSkill {
  _id: string;
  analysisId: string;
  repositoryId: string | any;
  userId: string;
  skillName: string;
  category: 'frontend' | 'backend' | 'database' | 'devops' | 'architecture' | 'security';
  confidenceScore: number;
  proficiencyLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  verificationStatus?: 'verified' | 'detected_unverified';
  isDemo?: boolean;
  evidenceList: SkillEvidence[];
  createdAt?: string;
}

export interface InterviewSessionQuestion {
  _id: string;
  question: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  whyRelevant: string;
  fileCitation?: string;
  lineRange?: { start: number; end: number };
  codeSnippet?: string;
  expectedAnswerPoints: string[];
  followUpQuestion?: string;
  evaluationRubric: {
    criteria: string[];
    scoringGuide?: string;
  };
  userAnswer?: string;
  score?: number;
  feedback?: {
    whatWasCorrect: string;
    whatWasMissing: string;
    improvedAnswer: string;
    rubricBreakdown?: Array<{ criterion: string; awarded: boolean; points: number }>;
  };
}

export interface InterviewEvaluationResult {
  score: number;
  whatWasCorrect: string;
  whatWasMissing: string;
  improvedAnswer: string;
  followUpQuestion?: string;
  rubricBreakdown: Array<{ criterion: string; awarded: boolean; points: number }>;
}

export interface InterviewSession {
  _id?: string;
  repositoryId: string | any;
  userId: string;
  analysisId?: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'mixed';
  category: string;
  status: 'active' | 'completed';
  currentQuestionIndex: number;
  questions: InterviewSessionQuestion[];
  overallScore?: number;
  summary?: {
    strengths: string[];
    areasForImprovement: string[];
    feedbackOverview: string;
  };
  completedAt?: string;
  createdAt?: string;
}

export interface InterviewQuestion {
  _id: string;
  analysisId: string;
  repositoryId: string;
  userId: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  topic: string;
  question: string;
  fileCitation: string;
  codeSnippet?: string;
  modelAnswer: string;
  explanation: string;
  evaluationCriteria: string[];
  isDemo?: boolean;
  createdAt?: string;
}

export interface VerificationReport {
  _id: string;
  userId: string;
  analysisId: string;
  repositoryId: any;
  reportSlug: string;
  shareableToken: string;
  isPublic: boolean;
  overallScore?: number;
  developerProfile?: {
    name: string;
    githubUsername: string;
    avatarUrl?: string;
    bio?: string;
  };
  repositoryDetails?: {
    name: string;
    fullName: string;
    owner: string;
    htmlUrl: string;
    description?: string;
    primaryLanguage: string;
    starsCount: number;
    forksCount: number;
    defaultBranch: string;
    languages: Array<{ name: string; percentage: number; color?: string }>;
    analyzedCommitSha?: string;
    lastAnalyzedAt?: string;
  };
  summary: {
    headline: string;
    executiveSummary: string;
    topStrengths: string[];
    primaryStack: string[];
  };
  verificationCategories?: {
    codeVerified: Array<{
      skillName: string;
      category: string;
      confidenceScore: number;
      proficiencyLevel: string;
      evidenceList: Array<{
        filePath: string;
        lineStart: number;
        lineEnd: number;
        codeSnippet: string;
        explanation: string;
        githubUrl?: string;
      }>;
    }>;
    manifestDetected: Array<{
      name: string;
      version?: string;
      sourceFile: string;
      category: string;
    }>;
    aiInferred: Array<{
      title: string;
      description: string;
      category: string;
      source: string;
    }>;
    needsManualReview: Array<{
      title: string;
      severity: string;
      category: string;
      description: string;
      whyItMatters: string;
      location?: { filePath: string; lineStart: number; lineEnd: number };
      verbatimSnippet?: string;
      recommendation: string;
      confidence: number;
      status: string;
    }>;
  };
  assessment?: {
    technicalBreadth: {
      score: number;
      description: string;
      domains: string[];
    };
    complexityIndicators: {
      score: number;
      totalFiles: number;
      totalLines: number;
      routeCount: number;
      architectureTiers: string;
      explanation: string;
    };
    architectureUnderstanding: {
      pattern: string;
      description: string;
      observations: string;
    };
    testingEvidence: {
      hasTests: boolean;
      frameworks: string[];
      testFileCount: number;
      observation: string;
    };
    securityObservations: {
      observation: string;
      authPatternFound: boolean;
      inputValidationObservation: string;
    };
    interviewPerformance?: {
      sessionsCount: number;
      totalQuestions: number;
      averageScore: number;
      summary: string;
      topicsCovered: string[];
      questions: Array<{
        question: string;
        difficulty: string;
        score?: number;
        fileCitation?: string;
        whatWasCorrect?: string;
        improvedAnswer?: string;
      }>;
    };
    methodologyNote: string;
  };
  geminiAnalysisSummary?: {
    projectPurpose?: string;
    architectureOverview?: string;
    technicalStrengths?: string[];
    areasForImprovement?: string[];
    modelUsed?: string;
  };
  apiRoutes?: Array<{
    method: string;
    path: string;
    file: string;
    line: number;
  }>;
  isOutdated?: boolean;
  generatedAt?: string;
  createdAt: string;
}
