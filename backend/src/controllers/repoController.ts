import { Response } from 'express';
import { Repository } from '../models/Repository';
import { Analysis } from '../models/Analysis';
import { Skill } from '../models/Skill';
import { defaultGitHubService } from '../services/githubService';
import { defaultAnalysisService } from '../services/analysisService';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

export const listRepositories = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId || 'demo-user-id-001';
    const type = (req.query.type as string) || 'all';

    let repos = [];
    try {
      const query: any = { userId };
      if (type === 'live') {
        query.isDemo = { $ne: true };
      } else if (type === 'demo') {
        query.isDemo = true;
      }
      repos = await Repository.find(query).sort({ updatedAt: -1 });
    } catch {
      const memStore = defaultAnalysisService.getMemoryStore();
      repos = Array.from(memStore.repositories.values()).filter((r: any) => {
        if (r.userId !== userId) return false;
        if (type === 'live') return r.isDemo !== true;
        if (type === 'demo') return r.isDemo === true;
        return true;
      });
    }

    sendSuccess(res, repos, 'Repositories fetched successfully');
  } catch (err: any) {
    sendError(res, 'FETCH_REPOS_FAILED', err.message, 500);
  }
};

export const importRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId || 'demo-user-id-001';
    const repoUrlOrName = req.body.repoUrlOrName || req.body.repositoryUrl || req.body.url;

    if (!repoUrlOrName || typeof repoUrlOrName !== 'string') {
      sendError(res, 'INVALID_INPUT', 'A valid GitHub repository URL or owner/repo string is required', 400);
      return;
    }

    // SSRF-safe parsing and domain validation
    const { owner, repo } = defaultGitHubService.parseOwnerAndRepo(repoUrlOrName);

    // Fetch actual repository metadata and languages from GitHub REST API
    let meta: any = null;
    let languagesMap: any = {};
    try {
      meta = await defaultGitHubService.getRepository(owner, repo);
      languagesMap = await defaultGitHubService.getRepositoryLanguages(owner, repo);
    } catch (apiErr: any) {
      // If GitHub rate limit was hit, check if this repository was already ingested in cache/DB
      const fullName = `${owner}/${repo}`;
      let cached: any = null;
      try {
        cached = await Repository.findOne({ fullName });
      } catch {
        cached = defaultAnalysisService.getMemoryStore().repositories.get(fullName);
      }
      if (!cached) {
        cached = defaultAnalysisService.getMemoryStore().repositories.get(fullName);
      }

      if (cached && apiErr.message?.includes('rate limit')) {
        logger.warn(`GitHub API rate limited. Utilizing cached metadata for "${fullName}".`);
        meta = {
          id: cached.githubRepoId || 123456,
          name: cached.name,
          full_name: cached.fullName,
          owner: { login: cached.owner },
          html_url: cached.htmlUrl,
          description: cached.description,
          language: cached.primaryLanguage,
          stargazers_count: cached.starsCount,
          forks_count: cached.forksCount,
          default_branch: cached.defaultBranch,
        };
        languagesMap = (cached.languages || []).reduce((acc: any, l: any) => ({ ...acc, [l.name]: l.bytes || 100 }), {});
      } else {
        throw apiErr;
      }
    }

    // Compute language percentages
    const totalBytes = Object.values(languagesMap).reduce((acc: number, bytes: any) => acc + (Number(bytes) || 0), 0);
    const languages = Object.entries(languagesMap).map(([name, bytes]: [string, any]) => ({
      name,
      bytes: Number(bytes) || 0,
      percentage: totalBytes > 0 ? Math.round(((Number(bytes) || 0) / totalBytes) * 1000) / 10 : 0,
    }));

    // Check for duplicate repository import
    let existingRepo: any = null;
    try {
      existingRepo = await Repository.findOne({ userId, fullName: meta.full_name });
    } catch {
      existingRepo = defaultAnalysisService.getMemoryStore().repositories.get(meta.full_name);
    }

    const repoPayload = {
      userId,
      githubRepoId: meta.id.toString(),
      name: meta.name,
      fullName: meta.full_name,
      owner: meta.owner.login,
      htmlUrl: meta.html_url,
      description: meta.description || '',
      defaultBranch: meta.default_branch,
      primaryLanguage: meta.language || 'Unknown',
      languages,
      starsCount: meta.stargazers_count,
      forksCount: meta.forks_count,
      openIssuesCount: meta.open_issues_count,
      isPrivate: meta.private,
      isDemo: false,
      lastSyncedAt: new Date(),
    };

    let savedRepo: any;
    let isDuplicate = false;

    try {
      if (existingRepo) {
        isDuplicate = true;
        savedRepo = await Repository.findByIdAndUpdate(existingRepo._id, repoPayload, { new: true });
      } else {
        savedRepo = await Repository.create(repoPayload);
      }
    } catch (err: any) {
      logger.warn(`Could not save repo to MongoDB (${err.message}). Storing in memory.`);
      const mockId = existingRepo ? existingRepo._id : `repo_${Date.now()}`;
      isDuplicate = Boolean(existingRepo);
      savedRepo = { _id: mockId, ...repoPayload, createdAt: existingRepo?.createdAt || new Date() };
      defaultAnalysisService.getMemoryStore().repositories.set(mockId, savedRepo);
      defaultAnalysisService.getMemoryStore().repositories.set(meta.full_name, savedRepo);
    }

    const message = isDuplicate
      ? `Repository "${meta.full_name}" is already imported. Refreshed live metadata.`
      : `Successfully imported "${meta.full_name}" from GitHub.`;

    sendSuccess(res, savedRepo, message, isDuplicate ? 200 : 201);
  } catch (err: any) {
    logger.error(`Import failed: ${err.message}`);
    const isNotFound = err.status === 404 || /not found|inaccessible|does not exist/i.test(err.message);
    const statusCode = isNotFound ? 404 : 400;
    sendError(res, isNotFound ? 'REPO_NOT_FOUND' : 'IMPORT_FAILED', err.message, statusCode);
  }
};

export const getRepositoryById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;

    let repo: any = null;
    try {
      repo = await Repository.findById(id);
    } catch {
      repo = defaultAnalysisService.getMemoryStore().repositories.get(id);
    }

    if (!repo) {
      repo = defaultAnalysisService.getMemoryStore().repositories.get(id);
    }

    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }

    // Ownership check: prevent access to private repos owned by another user
    if (repo.isPrivate && repo.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'Access to private repository denied', 403);
      return;
    }

    const rateLimit = defaultGitHubService.getRateLimitStatus();

    sendSuccess(res, {
      ...repo.toObject ? repo.toObject() : repo,
      rateLimit,
    });
  } catch (err: any) {
    sendError(res, 'FETCH_REPO_FAILED', err.message, 500);
  }
};

export const getRepositoryFiles = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;

    let repo: any = null;
    try {
      repo = await Repository.findById(id);
    } catch {
      repo = defaultAnalysisService.getMemoryStore().repositories.get(id);
    }

    if (!repo) {
      repo = defaultAnalysisService.getMemoryStore().repositories.get(id);
    }

    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }

    // Ownership check for private repositories
    if (repo.isPrivate && repo.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'Access denied to private repository', 403);
      return;
    }

    const { owner, repo: repoName } = defaultGitHubService.parseOwnerAndRepo(repo.fullName || `${repo.owner}/${repo.name}`);
    const treeResult = await defaultGitHubService.getRepositoryTree(owner, repoName, repo.defaultBranch);

    const codeFiles = treeResult.tree.filter((item) => item.type === 'blob');
    const directories = treeResult.tree.filter((item) => item.type === 'tree');

    sendSuccess(res, {
      repositoryId: id,
      fullName: repo.fullName,
      branch: repo.defaultBranch,
      stats: {
        totalItems: treeResult.totalCount,
        filteredCodeFiles: codeFiles.length,
        directories: directories.length,
        truncated: treeResult.truncated,
      },
      files: codeFiles.map((f) => ({
        path: f.path,
        size: f.size || 0,
        sha: f.sha,
      })),
      rateLimit: defaultGitHubService.getRateLimitStatus(),
    });
  } catch (err: any) {
    sendError(res, 'FETCH_FILES_FAILED', err.message, 400);
  }
};

export const analyzeRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId || 'demo-user-id-001';
    const { branch } = req.body || {};

    let repo: any = null;
    try {
      repo = await Repository.findById(id);
    } catch {
      repo = defaultAnalysisService.getMemoryStore().repositories.get(id);
    }

    if (!repo) {
      repo = defaultAnalysisService.getMemoryStore().repositories.get(id);
    }

    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }

    // Run real static analysis and code evidence engine
    const result = await defaultAnalysisService.runAnalysis(id, userId, branch);

    sendSuccess(res, result, 'Repository static analysis and code evidence extraction completed successfully');
  } catch (err: any) {
    logger.error(`Analysis failed for ${req.params.id}: ${err.message}`);
    sendError(res, 'ANALYSIS_FAILED', err.message, 500);
  }
};

export const getRepositoryEvidence = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;

    let skills: any[] = [];
    try {
      skills = await Skill.find({ repositoryId: id });
    } catch {
      skills = defaultAnalysisService.getMemoryStore().skills.get(id) || [];
    }
    if (!skills || skills.length === 0) {
      skills = defaultAnalysisService.getMemoryStore().skills.get(id) || [];
    }

    let analysis: any = null;
    try {
      analysis = await Analysis.findOne({ repositoryId: id }).sort({ createdAt: -1 });
    } catch {
      analysis = defaultAnalysisService.getMemoryStore().analyses.get(id);
    }

    sendSuccess(res, {
      repositoryId: id,
      totalEvidenceCount: skills.reduce((acc, s) => acc + (s.evidenceList?.length || 0), 0),
      verifiedSkills: skills,
      analysisSummary: analysis ? {
        detectedArchitecture: analysis.detectedArchitecture,
        detectedFrameworks: analysis.detectedFrameworks,
        detectedAPIRoutes: analysis.detectedAPIRoutes,
        detectedDatabases: analysis.detectedDatabases,
        detectedAuthPatterns: analysis.detectedAuthPatterns,
        qualityMetrics: analysis.qualityMetrics,
      } : null,
    });
  } catch (err: any) {
    sendError(res, 'FETCH_EVIDENCE_FAILED', err.message, 500);
  }
};

export const lookupPublicRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const query = req.query.url as string;
    if (!query) {
      sendError(res, 'MISSING_QUERY', 'Repository URL or owner/repo query is required', 400);
      return;
    }

    const { owner, repo } = defaultGitHubService.parseOwnerAndRepo(query);
    const meta = await defaultGitHubService.getRepository(owner, repo);
    const languagesMap = await defaultGitHubService.getRepositoryLanguages(owner, repo);

    const totalBytes = Object.values(languagesMap).reduce((acc, bytes) => acc + bytes, 0);
    const languages = Object.entries(languagesMap).map(([name, bytes]) => ({
      name,
      bytes,
      percentage: totalBytes > 0 ? Math.round((bytes / totalBytes) * 1000) / 10 : 0,
    }));

    sendSuccess(res, {
      id: meta.id,
      name: meta.name,
      fullName: meta.full_name,
      owner: meta.owner.login,
      avatarUrl: meta.owner.avatar_url,
      description: meta.description,
      defaultBranch: meta.default_branch,
      primaryLanguage: meta.language,
      languages,
      starsCount: meta.stargazers_count,
      forksCount: meta.forks_count,
      openIssuesCount: meta.open_issues_count,
      htmlUrl: meta.html_url,
      rateLimit: defaultGitHubService.getRateLimitStatus(),
    });
  } catch (err: any) {
    sendError(res, 'LOOKUP_FAILED', err.message, 400);
  }
};

export const deleteRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;

    try {
      await Repository.findOneAndDelete({ _id: id, userId });
      await Analysis.deleteMany({ repositoryId: id });
      await Skill.deleteMany({ repositoryId: id });
    } catch {
      defaultAnalysisService.getMemoryStore().repositories.delete(id);
      defaultAnalysisService.getMemoryStore().analyses.delete(id);
      defaultAnalysisService.getMemoryStore().skills.delete(id);
    }

    sendSuccess(res, { id }, 'Repository removed successfully');
  } catch (err: any) {
    sendError(res, 'DELETE_FAILED', err.message, 500);
  }
};

export const triggerAIAnalysis = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId || 'demo-user-id-001';
    const { branch } = req.body;

    let repo: any = null;
    try {
      repo = await Repository.findById(id);
    } catch {
      repo = defaultAnalysisService.getMemoryStore().repositories.get(id);
    }

    if (!repo) {
      repo = defaultAnalysisService.getMemoryStore().repositories.get(id);
    }

    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }

    // Ownership check (in non-demo production mode)
    if (repo.userId && repo.userId.toString() !== userId && !repo.isDemo && process.env.NODE_ENV === 'production') {
      sendError(res, 'FORBIDDEN', 'You do not have permission to analyze this repository', 403);
      return;
    }

    const result = await defaultAnalysisService.runAIAnalysis(id, userId, branch);

    sendSuccess(
      res,
      {
        repositoryId: id,
        aiAnalysis: result.analysis?.aiAnalysis,
        weaknesses: result.weaknesses,
        qualityMetrics: result.analysis?.qualityMetrics,
        aiMetadata: result.analysis?.aiMetadata,
      },
      'Gemini AI deep analysis completed successfully',
      200
    );
  } catch (err: any) {
    logger.error(`AI analysis failed: ${err.message}`);
    const statusCode = err.name === 'GeminiUnavailableError' ? 503 : 500;
    sendError(res, err.code || 'AI_ANALYSIS_FAILED', err.message, statusCode);
  }
};

export const getAIAnalysis = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;

    let analysis: any = null;
    try {
      analysis = await Analysis.findOne({ repositoryId: id }).sort({ createdAt: -1 });
    } catch {
      analysis = defaultAnalysisService.getMemoryStore().analyses.get(id);
    }

    if (!analysis) {
      analysis = defaultAnalysisService.getMemoryStore().analyses.get(id);
    }

    if (!analysis) {
      sendError(res, 'ANALYSIS_NOT_FOUND', 'No analysis found for this repository', 404);
      return;
    }

    if (!analysis.aiAnalysis || analysis.aiAnalysis.status === 'not_started') {
      sendSuccess(res, {
        repositoryId: id,
        hasAIAnalysis: false,
        status: 'not_analyzed',
        message: 'Deep Gemini AI analysis has not been run for this repository yet.',
      });
      return;
    }

    sendSuccess(res, {
      repositoryId: id,
      hasAIAnalysis: true,
      status: analysis.aiAnalysis.status,
      aiAnalysis: analysis.aiAnalysis,
      weaknesses: analysis.weaknesses || [],
      aiMetadata: analysis.aiMetadata,
    });
  } catch (err: any) {
    sendError(res, 'FETCH_AI_ANALYSIS_FAILED', err.message, 500);
  }
};

export const getRepositoryWeaknesses = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;

    let analysis: any = null;
    try {
      analysis = await Analysis.findOne({ repositoryId: id }).sort({ createdAt: -1 });
    } catch {
      analysis = defaultAnalysisService.getMemoryStore().analyses.get(id);
    }

    if (!analysis) {
      analysis = defaultAnalysisService.getMemoryStore().analyses.get(id);
    }

    if (!analysis) {
      sendError(res, 'ANALYSIS_NOT_FOUND', 'No analysis found for this repository', 404);
      return;
    }

    const weaknesses = analysis.weaknesses || [];
    const confirmed = weaknesses.filter((w: any) => w.isConfirmed !== false);
    const needsReview = weaknesses.filter((w: any) => w.isConfirmed === false);

    sendSuccess(res, {
      repositoryId: id,
      totalCount: weaknesses.length,
      confirmedCount: confirmed.length,
      needsReviewCount: needsReview.length,
      weaknesses,
      severityBreakdown: {
        critical: weaknesses.filter((w: any) => w.severity === 'critical').length,
        high: weaknesses.filter((w: any) => w.severity === 'high').length,
        medium: weaknesses.filter((w: any) => w.severity === 'medium').length,
        low: weaknesses.filter((w: any) => w.severity === 'low').length,
      },
    });
  } catch (err: any) {
    sendError(res, 'FETCH_WEAKNESSES_FAILED', err.message, 500);
  }
};
