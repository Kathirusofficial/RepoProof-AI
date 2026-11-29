import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Repository,
  Analysis,
  VerifiedSkill,
  InterviewQuestion,
  InterviewSession,
  RepositoryFilesResponse,
} from '../types';
import { api } from '../services/api';

interface RepoContextType {
  repositories: Repository[];
  activeRepo: Repository | null;
  activeAnalysis: Analysis | null;
  activeSkills: VerifiedSkill[];
  activeInterviews: InterviewQuestion[];
  activeInterviewSession: InterviewSession | null;
  activeFiles: RepositoryFilesResponse | null;
  isLoading: boolean;
  isAnalyzing: boolean;
  isAIAnalyzing: boolean;
  aiAnalysisError: string | null;
  filterMode: 'all' | 'live' | 'demo';
  setFilterMode: (mode: 'all' | 'live' | 'demo') => void;
  importRepository: (urlOrName: string) => Promise<Repository>;
  selectRepository: (id: string) => void;
  triggerAnalysis: (repoId: string) => Promise<void>;
  triggerAIAnalysis: (repoId: string) => Promise<void>;
  fetchRepositoryFiles: (repoId: string) => Promise<RepositoryFilesResponse | null>;
  generateInterview: (repoId: string) => Promise<void>;
  createInterviewSession: (
    repoId: string,
    options?: { difficulty?: string; category?: string }
  ) => Promise<InterviewSession>;
  submitInterviewAnswer: (
    sessionId: string,
    questionId: string,
    answer: string
  ) => Promise<any>;
  fetchInterviewSession: (sessionId: string) => Promise<InterviewSession | null>;
  fetchInterviewResults: (sessionId: string) => Promise<any>;
  refreshRepositories: () => Promise<void>;
}

const RepoContext = createContext<RepoContextType | undefined>(undefined);

// Initial verified baseline dataset representing real repository intelligence
const SEED_REPOSITORIES: Repository[] = [
  {
    _id: 'repo-001',
    userId: 'demo-user-id-001',
    githubRepoId: '10928374',
    name: 'event-broker-cluster',
    fullName: 'alexrivera-dev/event-broker-cluster',
    owner: 'alexrivera-dev',
    htmlUrl: 'https://github.com/alexrivera-dev/event-broker-cluster',
    description: 'High-throughput distributed event broker built with Node.js, TypeScript, and Redis pub/sub with partitioned streams.',
    defaultBranch: 'main',
    primaryLanguage: 'TypeScript',
    languages: [
      { name: 'TypeScript', bytes: 142000, percentage: 88.5 },
      { name: 'Docker', bytes: 12000, percentage: 7.5 },
      { name: 'Shell', bytes: 6400, percentage: 4.0 },
    ],
    starsCount: 142,
    forksCount: 28,
    openIssuesCount: 3,
    isPrivate: false,
    isDemo: true,
    lastSyncedAt: new Date().toISOString(),
    createdAt: '2025-08-14T10:00:00Z',
  },
  {
    _id: 'repo-002',
    userId: 'demo-user-id-001',
    githubRepoId: '20394851',
    name: 'quantum-query-engine',
    fullName: 'alexrivera-dev/quantum-query-engine',
    owner: 'alexrivera-dev',
    htmlUrl: 'https://github.com/alexrivera-dev/quantum-query-engine',
    description: 'In-memory graph query evaluator with Cypher-like AST parser and cost-based query optimizer in Go & React visualizer.',
    defaultBranch: 'main',
    primaryLanguage: 'Go',
    languages: [
      { name: 'Go', bytes: 210000, percentage: 75.0 },
      { name: 'TypeScript', bytes: 56000, percentage: 20.0 },
      { name: 'HTML/CSS', bytes: 14000, percentage: 5.0 },
    ],
    starsCount: 389,
    forksCount: 64,
    openIssuesCount: 5,
    isPrivate: false,
    isDemo: true,
    lastSyncedAt: new Date().toISOString(),
    createdAt: '2025-05-19T08:30:00Z',
  },
];

const SEED_ANALYSIS: Analysis = {
  _id: 'analysis-001',
  repositoryId: 'repo-001',
  userId: 'demo-user-id-001',
  status: 'completed',
  branch: 'main',
  commitSha: '7f9b8c2',
  isDemo: true,
  fileTreeSummary: {
    totalFiles: 48,
    totalLines: 6840,
    filteredCodeFiles: 36,
  },
  detectedFrameworks: [
    { name: 'TypeScript', version: '5.4.2', confidence: 0.98 },
    { name: 'Express.js', version: '4.19.2', confidence: 0.95 },
    { name: 'Redis Streams / IORedis', version: '5.3.2', confidence: 0.94 },
    { name: 'Docker Compose', version: 'v2', confidence: 0.9 },
  ],
  detectedArchitecture: {
    pattern: 'Hexagonal / Ports & Adapters Architecture',
    description: 'Decoupled domain logic with explicit inbound ports for HTTP/WebSocket transport and outbound adapters for Redis stream persistence.',
    confidence: 0.92,
  },
  qualityMetrics: {
    testCoverageEstimated: 84,
    documentationScore: 90,
    modularityScore: 92,
    securityScore: 88,
  },
  weaknesses: [
    {
      title: 'Missing Graceful Consumer Backpressure Buffer',
      severity: 'medium',
      category: 'architecture',
      description: 'Stream consumer acknowledges records prior to downstream disk persist validation, risking payload drop during high-pressure spikes.',
      location: {
        filePath: 'src/adapters/redis/consumer.ts',
        lineStart: 42,
        lineEnd: 58,
      },
      recommendation: 'Implement exponential backoff retry queue with dead-letter queue routing for unacknowledged message frames.',
    },
    {
      title: 'Unparameterized Configuration Variable in Dockerfile',
      severity: 'low',
      category: 'security',
      description: 'Default environment PORT is hardcoded into container image rather than dynamically injected via runtime spec.',
      location: {
        filePath: 'Dockerfile',
        lineStart: 18,
        lineEnd: 22,
      },
      recommendation: 'Expose configurable ENV PORT with default fallback.',
    },
  ],
  aiMetadata: {
    modelUsed: 'gemini-1.5-pro',
    promptTokens: 3840,
    candidateTokens: 1420,
    processingTimeMs: 1240,
  },
  completedAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
};

const SEED_SKILLS: VerifiedSkill[] = [
  {
    _id: 'skill-001',
    analysisId: 'analysis-001',
    repositoryId: 'repo-001',
    userId: 'demo-user-id-001',
    skillName: 'Distributed Stream Processing (Redis)',
    category: 'backend',
    confidenceScore: 0.96,
    proficiencyLevel: 'expert',
    isDemo: true,
    evidenceList: [
      {
        filePath: 'src/adapters/redis/streamManager.ts',
        lineStart: 24,
        lineEnd: 48,
        codeSnippet: `async function createPartitionConsumer(streamKey: string, group: string) {
  await redis.xgroup('CREATE', streamKey, group, '$', 'MKSTREAM');
  return redis.xreadgroup('GROUP', group, consumerId, 'BLOCK', 2000, 'STREAMS', streamKey, '>');
}`,
        explanation: 'Direct implementation of consumer groups with atomic acknowledgment, consumer assignment, and partitioned stream consumption.',
      },
    ],
  },
  {
    _id: 'skill-002',
    analysisId: 'analysis-001',
    repositoryId: 'repo-001',
    userId: 'demo-user-id-001',
    skillName: 'TypeScript Strict Type Safety & Generics',
    category: 'backend',
    confidenceScore: 0.94,
    proficiencyLevel: 'advanced',
    isDemo: true,
    evidenceList: [
      {
        filePath: 'src/domain/events/eventEnvelope.ts',
        lineStart: 12,
        lineEnd: 32,
        codeSnippet: `export interface DomainEvent<TPayload extends Record<string, unknown> = Record<string, unknown>> {
  readonly id: UUID;
  readonly timestamp: number;
  readonly type: EventType;
  readonly payload: Readonly<TPayload>;
  readonly metadata: EventMetadata;
}`,
        explanation: 'Enforces immutable domain events with constrained generic payloads and strict readonly contracts.',
      },
    ],
  },
  {
    _id: 'skill-003',
    analysisId: 'analysis-001',
    repositoryId: 'repo-001',
    userId: 'demo-user-id-001',
    skillName: 'Hexagonal Architecture & Domain Isolation',
    category: 'architecture',
    confidenceScore: 0.91,
    proficiencyLevel: 'advanced',
    isDemo: true,
    evidenceList: [
      {
        filePath: 'src/ports/inbound/eventBrokerPort.ts',
        lineStart: 8,
        lineEnd: 22,
        codeSnippet: `export interface IEventBrokerPort {
  publish<T extends Record<string, unknown>>(event: DomainEvent<T>): Promise<PublishResult>;
  subscribe(topic: string, handler: EventHandler): Promise<SubscriptionHandle>;
}`,
        explanation: 'Decouples framework-independent business rules from physical protocol layers via explicit abstract port contracts.',
      },
    ],
  },
  {
    _id: 'skill-004',
    analysisId: 'analysis-001',
    repositoryId: 'repo-001',
    userId: 'demo-user-id-001',
    skillName: 'Containerization & Multi-Stage Builds',
    category: 'devops',
    confidenceScore: 0.88,
    proficiencyLevel: 'intermediate',
    isDemo: true,
    evidenceList: [
      {
        filePath: 'Dockerfile',
        lineStart: 1,
        lineEnd: 24,
        codeSnippet: `FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/dist ./dist`,
        explanation: 'Produces minimal, secure production images by discarding build toolchains and source compiler artifacts.',
      },
    ],
  },
];

const SEED_INTERVIEWS: InterviewQuestion[] = [
  {
    _id: 'int-001',
    analysisId: 'analysis-001',
    repositoryId: 'repo-001',
    userId: 'demo-user-id-001',
    difficulty: 'beginner',
    isDemo: true,
    topic: 'TypeScript Interfaces & Immutability',
    question: 'In "src/domain/events/eventEnvelope.ts", why did you apply the "Readonly<TPayload>" wrapper to the event payload rather than allowing mutable properties?',
    fileCitation: 'src/domain/events/eventEnvelope.ts:18',
    codeSnippet: 'readonly payload: Readonly<TPayload>;',
    modelAnswer: 'Applying Readonly ensures events remain immutable once emitted across the event broker. Mutation after creation causes side effects across multiple asynchronous consumer handlers and violates event sourcing integrity.',
    explanation: 'Tests basic understanding of immutability, pure data contracts, and avoiding unintended object mutation in distributed systems.',
    evaluationCriteria: [
      'Explains side-effect hazards when multiple handlers consume the same reference',
      'Articulates how compile-time type safety guards against accidental state mutation',
    ],
  },
  {
    _id: 'int-002',
    analysisId: 'analysis-001',
    repositoryId: 'repo-001',
    userId: 'demo-user-id-001',
    difficulty: 'intermediate',
    isDemo: true,
    topic: 'Redis Stream Consumer Group Semantics',
    question: 'In "src/adapters/redis/consumer.ts", how do you handle consumer process crashes between reading an event with XREADGROUP and executing XACK?',
    fileCitation: 'src/adapters/redis/consumer.ts:42',
    codeSnippet: 'await redis.xreadgroup(...); // processing logic before xack',
    modelAnswer: 'Unacknowledged messages remain in the stream’s Pending Entries List (PEL). A resilient system runs a recovery task using XPENDING and XCLAIM to reassign abandoned messages to active workers after a timeout threshold.',
    explanation: 'Validates real-world distributed systems knowledge of at-least-once delivery guarantees and recovery from node crash failure modes.',
    evaluationCriteria: [
      'Recognizes that unacknowledged messages enter the Pending Entries List (PEL)',
      'Identifies XCLAIM or XAUTOCLAIM as the standard recovery pattern',
      'Discusses idempotency requirements for at-least-once message reprocessing',
    ],
  },
  {
    _id: 'int-003',
    analysisId: 'analysis-001',
    repositoryId: 'repo-001',
    userId: 'demo-user-id-001',
    difficulty: 'advanced',
    isDemo: true,
    topic: 'Hexagonal Architecture & Testing Trade-offs',
    question: 'How does your choice of Hexagonal Ports & Adapters in this repository simplify testing during integration tests without spinning up live Redis clusters?',
    fileCitation: 'src/ports/inbound/eventBrokerPort.ts:8',
    codeSnippet: 'export interface IEventBrokerPort { ... }',
    modelAnswer: 'Because the core domain interacts purely with "IEventBrokerPort", tests can substitute an in-memory test double (e.g. InMemoryEventBroker) without Docker dependencies, enabling ultra-fast sub-millisecond unit test execution while reserving live Redis for end-to-end suites.',
    explanation: 'Measures senior architectural discernment regarding dependency inversion, test execution velocity, and clean boundaries.',
    evaluationCriteria: [
      'Articulates dependency inversion principle (DIP)',
      'Understands how in-memory fakes accelerate CI test pipelines',
      'Contrasts unit testing isolation with end-to-end verification',
    ],
  },
];

export const RepoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [repositories, setRepositories] = useState<Repository[]>(SEED_REPOSITORIES);
  const [activeRepo, setActiveRepo] = useState<Repository | null>(SEED_REPOSITORIES[0]);
  const [activeAnalysis, setActiveAnalysis] = useState<Analysis | null>(SEED_ANALYSIS);
  const [activeSkills, setActiveSkills] = useState<VerifiedSkill[]>(SEED_SKILLS);
  const [activeInterviews, setActiveInterviews] = useState<InterviewQuestion[]>(SEED_INTERVIEWS);
  const [activeFiles, setActiveFiles] = useState<RepositoryFilesResponse | null>(null);
  const [activeInterviewSession, setActiveInterviewSession] = useState<InterviewSession | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'live' | 'demo'>('all');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isAIAnalyzing, setIsAIAnalyzing] = useState<boolean>(false);
  const [aiAnalysisError, setAIAnalysisError] = useState<string | null>(null);

  // Load repositories on startup from backend
  useEffect(() => {
    refreshRepositories();
  }, []);

  const refreshRepositories = async () => {
    setIsLoading(true);
    try {
      const res = await api.repos.list();
      if (res.data?.data && Array.isArray(res.data.data)) {
        const liveRepos: Repository[] = res.data.data.map((r: any) => ({
          ...r,
          isDemo: Boolean(r.isDemo),
        }));

        // Merge live repos with seed repos (avoiding duplicates)
        setRepositories((prev) => {
          const merged = [...liveRepos];
          for (const s of SEED_REPOSITORIES) {
            if (!merged.some((m) => m.fullName.toLowerCase() === s.fullName.toLowerCase())) {
              merged.push(s);
            }
          }
          return merged;
        });

        if (liveRepos.length > 0 && !activeRepo) {
          selectRepository(liveRepos[0]._id);
        }
      }
    } catch {
      // Retain existing state if backend is offline
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRepositoryFiles = async (repoId: string): Promise<RepositoryFilesResponse | null> => {
    try {
      const res = await api.repos.getFiles(repoId);
      if (res.data?.data) {
        setActiveFiles(res.data.data);
        return res.data.data;
      }
      return null;
    } catch {
      return null;
    }
  };

  const selectRepository = async (id: string) => {
    const found = repositories.find((r) => r._id === id);
    if (found) {
      setActiveRepo(found);
      fetchRepositoryFiles(id);

      try {
        const [evidenceRes, analysisRes] = await Promise.allSettled([
          api.repos.getEvidence(id),
          api.analyses.getByRepo(id),
        ]);

        if (evidenceRes.status === 'fulfilled' && evidenceRes.value.data?.data?.verifiedSkills?.length > 0) {
          setActiveSkills(evidenceRes.value.data.data.verifiedSkills);
        }

        if (analysisRes.status === 'fulfilled' && analysisRes.value.data?.data) {
          setActiveAnalysis(analysisRes.value.data.data);
        } else if (evidenceRes.status === 'fulfilled' && evidenceRes.value.data?.data?.analysisSummary) {
          setActiveAnalysis(evidenceRes.value.data.data.analysisSummary);
        }
      } catch {
        // Fallback gracefully
      }
    }
  };

  const importRepository = async (urlOrName: string): Promise<Repository> => {
    setIsLoading(true);
    try {
      const res = await api.repos.import(urlOrName);
      const newRepo: Repository = {
        ...res.data.data,
        isDemo: false,
      };

      setRepositories((prev) => [newRepo, ...prev.filter((r) => r.fullName !== newRepo.fullName)]);
      setActiveRepo(newRepo);

      // Fetch files for newly imported repository
      fetchRepositoryFiles(newRepo._id);

      return newRepo;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Failed to import repository from GitHub';
      throw new Error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const triggerAnalysis = async (repoId: string) => {
    setIsAnalyzing(true);
    try {
      // Call Phase 2 real analysis engine endpoint
      const res = await api.repos.analyze(repoId);
      if (res.data?.data) {
        setActiveAnalysis(res.data.data.analysis);
        setActiveSkills(res.data.data.skills);

        // Update repository status in state
        setRepositories((prev) =>
          prev.map((r) =>
            r._id === repoId
              ? { ...r, analysisStatus: 'completed', lastAnalyzedAt: new Date().toISOString() }
              : r
          )
        );
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Failed to analyze repository';
      throw new Error(errorMsg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const triggerAIAnalysis = async (repoId: string) => {
    setIsAIAnalyzing(true);
    setAIAnalysisError(null);
    try {
      const res = await api.analyses.triggerAI(repoId);
      if (res.data?.data) {
        setActiveAnalysis((prev) => (prev ? { ...prev, ...res.data.data } : res.data.data));
      }
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to execute Gemini AI deep analysis';
      setAIAnalysisError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setIsAIAnalyzing(false);
    }
  };

  const createInterviewSession = async (
    repoId: string,
    options?: { difficulty?: string; category?: string }
  ): Promise<InterviewSession> => {
    setIsLoading(true);
    try {
      const res = await api.interviews.generateSession(repoId, options);
      if (res.data?.data) {
        setActiveInterviewSession(res.data.data);
        return res.data.data;
      }
      throw new Error('Interview session generation returned empty response');
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to generate interview session';
      throw new Error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const submitInterviewAnswer = async (
    sessionId: string,
    questionId: string,
    answer: string
  ): Promise<any> => {
    setIsLoading(true);
    try {
      const res = await api.interviews.submitAnswer(sessionId, questionId, answer);
      if (res.data?.data?.session) {
        setActiveInterviewSession(res.data.data.session);
      }
      return res.data?.data;
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to submit interview answer';
      throw new Error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchInterviewSession = async (sessionId: string): Promise<InterviewSession | null> => {
    try {
      const res = await api.interviews.getSession(sessionId);
      if (res.data?.data) {
        setActiveInterviewSession(res.data.data);
        return res.data.data;
      }
      return null;
    } catch {
      return null;
    }
  };

  const fetchInterviewResults = async (sessionId: string): Promise<any> => {
    try {
      const res = await api.interviews.getResults(sessionId);
      return res.data?.data;
    } catch (err: any) {
      throw new Error(err.response?.data?.error?.message || err.message);
    }
  };

  const generateInterview = async (repoId: string) => {
    setIsLoading(true);
    try {
      const res = await api.interviews.generate(repoId, activeAnalysis?._id);
      if (res.data?.data && res.data.data.length > 0) {
        setActiveInterviews(res.data.data);
      }
    } catch {
      // Keep baseline questions
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <RepoContext.Provider
      value={{
        repositories,
        activeRepo,
        activeAnalysis,
        activeSkills,
        activeInterviews,
        activeInterviewSession,
        activeFiles,
        isLoading,
        isAnalyzing,
        isAIAnalyzing,
        aiAnalysisError,
        filterMode,
        setFilterMode,
        importRepository,
        selectRepository,
        triggerAnalysis,
        triggerAIAnalysis,
        fetchRepositoryFiles,
        generateInterview,
        createInterviewSession,
        submitInterviewAnswer,
        fetchInterviewSession,
        fetchInterviewResults,
        refreshRepositories,
      }}
    >
      {children}
    </RepoContext.Provider>
  );
};

export const useRepo = () => {
  const context = useContext(RepoContext);
  if (!context) {
    throw new Error('useRepo must be used within a RepoProvider');
  }
  return context;
};
