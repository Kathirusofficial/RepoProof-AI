import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  Repository,
  Analysis,
  VerifiedSkill,
  InterviewQuestion,
  InterviewSession,
  RepositoryFilesResponse,
} from '../types';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

interface RepoContextType {
  repositories: Repository[];
  activeRepo: Repository | null;
  activeAnalysis: Analysis | null;
  activeSkills: VerifiedSkill[];
  activeInterviews: InterviewQuestion[];
  activeInterviewSession: InterviewSession | null;
  activeFiles: RepositoryFilesResponse | null;
  isLoading: boolean;
  isLoadingDetails: boolean;
  isAnalyzing: boolean;
  isAIAnalyzing: boolean;
  reposError: string | null;
  analysisError: string | null;
  aiAnalysisError: string | null;
  importRepository: (urlOrName: string) => Promise<Repository>;
  deleteRepository: (repoId: string) => Promise<void>;
  selectRepository: (id: string) => Promise<void>;
  triggerAnalysis: (repoId: string) => Promise<void>;
  triggerAIAnalysis: (repoId: string) => Promise<void>;
  fetchRepositoryFiles: (repoId: string) => Promise<RepositoryFilesResponse | null>;
  generateInterview: (repoId: string) => Promise<InterviewSession>;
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

export const RepoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();

  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [activeRepo, setActiveRepo] = useState<Repository | null>(null);
  const [activeAnalysis, setActiveAnalysis] = useState<Analysis | null>(null);
  const [activeSkills, setActiveSkills] = useState<VerifiedSkill[]>([]);
  const [activeInterviews, setActiveInterviews] = useState<InterviewQuestion[]>([]);
  const [activeFiles, setActiveFiles] = useState<RepositoryFilesResponse | null>(null);
  const [activeInterviewSession, setActiveInterviewSession] = useState<InterviewSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isAIAnalyzing, setIsAIAnalyzing] = useState<boolean>(false);
  const [reposError, setReposError] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [aiAnalysisError, setAIAnalysisError] = useState<string | null>(null);

  const activeRepoIdRef = useRef<string | null>(null);
  const detailsRequestIdRef = useRef<number>(0);

  useEffect(() => {
    activeRepoIdRef.current = activeRepo?._id ?? null;
  }, [activeRepo]);

  const resetAllState = useCallback(() => {
    detailsRequestIdRef.current += 1;
    activeRepoIdRef.current = null;
    setRepositories([]);
    setActiveRepo(null);
    setActiveAnalysis(null);
    setActiveSkills([]);
    setActiveInterviews([]);
    setActiveFiles(null);
    setActiveInterviewSession(null);
    setIsLoadingDetails(false);
    setReposError(null);
    setAnalysisError(null);
    setAIAnalysisError(null);
  }, []);

  const fetchRepositoryFiles = useCallback(
    async (repoId: string): Promise<RepositoryFilesResponse | null> => {
      try {
        const res = await api.repos.getFiles(repoId);
        if (res.data?.data) {
          setActiveFiles(res.data.data);
          return res.data.data;
        }
        setActiveFiles(null);
        return null;
      } catch {
        setActiveFiles(null);
        return null;
      }
    },
    []
  );

  const loadRepoDetails = useCallback(
    async (repo: Repository) => {
      const requestId = ++detailsRequestIdRef.current;
      activeRepoIdRef.current = repo._id;

      // Immediately clear stale details from any previously active repository
      setActiveRepo(repo);
      setActiveAnalysis(null);
      setActiveSkills([]);
      setActiveInterviews([]);
      setActiveFiles(null);
      setActiveInterviewSession(null);
      setAnalysisError(null);
      setAIAnalysisError(null);
      setIsLoadingDetails(true);

      try {
        // Load live files, analysis, skills, and interviews in parallel
        const [evidenceRes, analysisRes, interviewsRes] = await Promise.allSettled([
          api.repos.getEvidence(repo._id),
          api.analyses.getByRepo(repo._id),
          api.interviews.getByRepo(repo._id),
          fetchRepositoryFiles(repo._id),
        ]);

        // Discard stale responses if another repository was selected mid-flight
        if (detailsRequestIdRef.current !== requestId) return;

        if (evidenceRes.status === 'fulfilled') {
          const skills = evidenceRes.value.data?.data?.verifiedSkills;
          setActiveSkills(Array.isArray(skills) ? skills : []);
        }

        if (analysisRes.status === 'fulfilled' && analysisRes.value.data?.data) {
          setActiveAnalysis(analysisRes.value.data.data);
        } else {
          setActiveAnalysis(null);
        }

        if (interviewsRes.status === 'fulfilled' && Array.isArray(interviewsRes.value.data?.data)) {
          setActiveInterviews(interviewsRes.value.data.data);
        }
      } finally {
        if (detailsRequestIdRef.current === requestId) {
          setIsLoadingDetails(false);
        }
      }
    },
    [fetchRepositoryFiles]
  );

  const refreshRepositories = useCallback(async () => {
    if (!localStorage.getItem('repoproof_token')) {
      resetAllState();
      return;
    }

    setIsLoading(true);
    setReposError(null);
    try {
      const res = await api.repos.list();
      const liveRepos: Repository[] = Array.isArray(res.data?.data) ? res.data.data : [];
      setRepositories(liveRepos);

      if (liveRepos.length === 0) {
        detailsRequestIdRef.current += 1;
        activeRepoIdRef.current = null;
        setActiveRepo(null);
        setActiveAnalysis(null);
        setActiveSkills([]);
        setActiveInterviews([]);
        setActiveFiles(null);
        setActiveInterviewSession(null);
        setIsLoadingDetails(false);
      } else {
        const currentId = activeRepoIdRef.current;
        const stillExists = currentId ? liveRepos.find((r) => r._id === currentId) : undefined;
        if (stillExists) {
          setActiveRepo(stillExists);
        } else {
          await loadRepoDetails(liveRepos[0]);
        }
      }
    } catch (err: any) {
      const msg =
        err.response?.data?.error?.message ||
        err.message ||
        'Unable to load repositories from the backend.';
      setReposError(msg);
      setRepositories([]);
    } finally {
      setIsLoading(false);
    }
  }, [loadRepoDetails, resetAllState]);

  // Load real repositories only when authenticated; clear state on logout
  useEffect(() => {
    if (isAuthenticated) {
      refreshRepositories();
    } else {
      resetAllState();
    }
  }, [isAuthenticated, refreshRepositories, resetAllState]);

  const selectRepository = useCallback(
    async (id: string) => {
      const found = repositories.find((r) => r._id === id);
      if (found) {
        await loadRepoDetails(found);
        return;
      }

      // Support deep-link refresh by fetching the repository directly from backend
      try {
        const res = await api.repos.getById(id);
        if (res.data?.data) {
          const repo: Repository = res.data.data;
          setRepositories((prev) =>
            prev.some((r) => r._id === repo._id) ? prev : [repo, ...prev]
          );
          await loadRepoDetails(repo);
        }
      } catch (err: any) {
        setAnalysisError(
          err.response?.data?.error?.message || err.message || 'Repository not found.'
        );
      }
    },
    [repositories, loadRepoDetails]
  );

  const importRepository = async (urlOrName: string): Promise<Repository> => {
    setIsLoading(true);
    setReposError(null);
    try {
      const res = await api.repos.import(urlOrName);
      const newRepo: Repository = res.data.data;

      setRepositories((prev) => [
        newRepo,
        ...prev.filter((r) => r._id !== newRepo._id && r.fullName !== newRepo.fullName),
      ]);
      await loadRepoDetails(newRepo);

      return newRepo;
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to import repository from GitHub';
      throw new Error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteRepository = async (repoId: string): Promise<void> => {
    await api.repos.delete(repoId);
    setRepositories((prev) => {
      const remaining = prev.filter((r) => r._id !== repoId);
      if (activeRepo?._id === repoId) {
        if (remaining.length > 0) {
          loadRepoDetails(remaining[0]);
        } else {
          setActiveRepo(null);
          setActiveAnalysis(null);
          setActiveSkills([]);
          setActiveInterviews([]);
          setActiveFiles(null);
          setActiveInterviewSession(null);
        }
      }
      return remaining;
    });
  };

  const triggerAnalysis = async (repoId: string) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const res = await api.repos.analyze(repoId);
      if (res.data?.data) {
        setActiveAnalysis(res.data.data.analysis);
        setActiveSkills(Array.isArray(res.data.data.skills) ? res.data.data.skills : []);

        const updatedAt = new Date().toISOString();
        setRepositories((prev) =>
          prev.map((r) =>
            r._id === repoId
              ? { ...r, analysisStatus: 'completed', lastAnalyzedAt: updatedAt }
              : r
          )
        );
        setActiveRepo((prev) =>
          prev && prev._id === repoId
            ? { ...prev, analysisStatus: 'completed', lastAnalyzedAt: updatedAt }
            : prev
        );
      }
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Failed to analyze repository';
      setAnalysisError(errorMsg);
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
        const aiPayload = res.data.data;
        setActiveAnalysis((prev) =>
          prev
            ? {
                ...prev,
                aiAnalysis: aiPayload.aiAnalysis,
                weaknesses: aiPayload.weaknesses,
                qualityMetrics: aiPayload.qualityMetrics ?? prev.qualityMetrics,
                aiMetadata: aiPayload.aiMetadata ?? prev.aiMetadata,
              }
            : prev
        );
        // Re-fetch full persisted analysis to stay completely in sync with MongoDB
        try {
          const fresh = await api.analyses.getByRepo(repoId);
          if (fresh.data?.data) {
            setActiveAnalysis(fresh.data.data);
          }
        } catch {
          // Keep payload returned from triggerAI
        }
      }
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to run deep repository analysis';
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
        const session: InterviewSession = res.data.data;
        setActiveInterviewSession(session);
        // Refresh catalog of persisted interview questions for this repo
        try {
          const listRes = await api.interviews.getByRepo(repoId);
          if (Array.isArray(listRes.data?.data)) {
            setActiveInterviews(listRes.data.data);
          }
        } catch {
          // Non-fatal
        }
        return session;
      }
      throw new Error('Interview session generation returned an empty response');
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

  const generateInterview = async (repoId: string): Promise<InterviewSession> => {
    return createInterviewSession(repoId, { difficulty: 'mixed', category: 'all' });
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
    const res = await api.interviews.getSession(sessionId);
    if (res.data?.data) {
      setActiveInterviewSession(res.data.data);
      return res.data.data;
    }
    return null;
  };

  const fetchInterviewResults = async (sessionId: string): Promise<any> => {
    try {
      const res = await api.interviews.getResults(sessionId);
      return res.data?.data;
    } catch (err: any) {
      throw new Error(err.response?.data?.error?.message || err.message);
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
        isLoadingDetails,
        isAnalyzing,
        isAIAnalyzing,
        reposError,
        analysisError,
        aiAnalysisError,
        importRepository,
        deleteRepository,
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
