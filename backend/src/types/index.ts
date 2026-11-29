export interface IUser {
  _id?: string;
  email: string;
  passwordHash?: string;
  githubId?: string;
  githubUsername?: string;
  avatarUrl?: string;
  name: string;
  role: 'developer' | 'recruiter' | 'admin';
  encryptedGithubToken?: string;
  settings: {
    theme: 'dark' | 'light';
    emailNotifications: boolean;
    publicProfile: boolean;
    customGeminiApiKey?: string;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IRepositoryLanguage {
  name: string;
  bytes: number;
  percentage: number;
}

export interface IRepository {
  _id?: string;
  userId: string;
  githubRepoId: string;
  name: string;
  fullName: string;
  owner: string;
  htmlUrl: string;
  description?: string;
  defaultBranch: string;
  primaryLanguage?: string;
  languages: IRepositoryLanguage[];
  starsCount: number;
  forksCount: number;
  openIssuesCount: number;
  isPrivate: boolean;
  isDemo?: boolean;
  lastAnalyzedAt?: Date;
  analysisStatus?: 'not_analyzed' | 'queued' | 'processing' | 'completed' | 'failed';
  lastSyncedAt?: Date;
  createdAt?: Date;
}

export interface IQualityMetrics {
  testCoverageEstimated: number;
  documentationScore: number;
  modularityScore: number;
  securityScore: number;
}

export interface IWeaknessItem {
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
  isConfirmed?: boolean; // true if backed by direct code snippet; false if area needing manual review
}

export interface IAIAnalysisData {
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
  completedAt?: Date;
  errorMessage?: string;
}

export interface IAnalysis {
  _id?: string;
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
  qualityMetrics?: IQualityMetrics;
  weaknesses?: IWeaknessItem[];
  aiAnalysis?: IAIAnalysisData;
  aiMetadata?: {
    modelUsed: string;
    promptTokens: number;
    candidateTokens: number;
    processingTimeMs: number;
  };
  errorMessage?: string;
  completedAt?: Date;
  createdAt?: Date;
}

export interface ISkillEvidence {
  filePath: string;
  lineStart: number;
  lineEnd: number;
  codeSnippet: string;
  explanation: string;
}

export interface ISkill {
  _id?: string;
  analysisId: string;
  repositoryId: string;
  userId: string;
  skillName: string;
  category: 'frontend' | 'backend' | 'database' | 'devops' | 'architecture' | 'security';
  confidenceScore: number;
  proficiencyLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  verificationStatus?: 'verified' | 'detected_unverified';
  isDemo?: boolean;
  evidenceList: ISkillEvidence[];
  createdAt?: Date;
}

export interface GitHubRateLimit {
  limit: number;
  remaining: number;
  reset: number;
  used: number;
  resetInSeconds: number;
  isAuthenticated: boolean;
}

export interface IInterviewSessionQuestion {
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
  score?: number; // 0-100
  feedback?: {
    whatWasCorrect: string;
    whatWasMissing: string;
    improvedAnswer: string;
    rubricBreakdown?: Array<{ criterion: string; awarded: boolean; points: number }>;
  };
}

export interface IInterviewEvaluationResult {
  score: number;
  whatWasCorrect: string;
  whatWasMissing: string;
  improvedAnswer: string;
  followUpQuestion?: string;
  rubricBreakdown: Array<{ criterion: string; awarded: boolean; points: number }>;
}

export interface IInterviewSession {
  _id?: string;
  repositoryId: string;
  userId: string;
  analysisId?: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'mixed';
  category: string;
  status: 'active' | 'completed';
  currentQuestionIndex: number;
  questions: IInterviewSessionQuestion[];
  overallScore?: number;
  summary?: {
    strengths: string[];
    areasForImprovement: string[];
    feedbackOverview: string;
  };
  completedAt?: Date;
  createdAt?: Date;
}

export interface IInterviewQuestion {
  _id?: string;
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
  createdAt?: Date;
}

export interface IReportDeveloperProfile {
  name: string;
  githubUsername: string;
  avatarUrl?: string;
  bio?: string;
}

export interface IReportRepositoryDetails {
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
  lastAnalyzedAt?: Date;
}

export interface IReportVerificationCategories {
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
}

export interface IReportAssessment {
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
}

export interface IReport {
  _id?: string;
  userId: string;
  analysisId: string;
  repositoryId: string;
  reportSlug: string;
  shareableToken: string;
  isPublic: boolean;
  overallScore?: number;
  developerProfile?: IReportDeveloperProfile;
  repositoryDetails?: IReportRepositoryDetails;
  summary: {
    headline: string;
    executiveSummary: string;
    topStrengths: string[];
    primaryStack: string[];
  };
  verificationCategories?: IReportVerificationCategories;
  assessment?: IReportAssessment;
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
  generatedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp: string;
}
