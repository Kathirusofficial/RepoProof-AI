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
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const repos = await Repository.find({ userId, isDemo: { $ne: true } }).sort({ updatedAt: -1 });
    sendSuccess(res, repos, 'Repositories fetched successfully');
  } catch (err: any) {
    sendError(res, 'FETCH_REPOS_FAILED', err.message, 500);
  }
};

export const importRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const repoUrlOrName = req.body.repoUrlOrName || req.body.repositoryUrl || req.body.url;
    if (!repoUrlOrName || typeof repoUrlOrName !== 'string') {
      sendError(res, 'INVALID_INPUT', 'A valid GitHub repository URL or owner/repo string is required', 400);
      return;
    }

    // SSRF-safe parsing and domain validation
    const { owner, repo } = defaultGitHubService.parseOwnerAndRepo(repoUrlOrName);

    // Fetch real repository metadata & languages from GitHub REST API (no mock/stale fallback)
    const meta = await defaultGitHubService.getRepository(owner, repo);
    const languagesMap = await defaultGitHubService.getRepositoryLanguages(owner, repo);

    const totalBytes = Object.values(languagesMap).reduce(
      (acc: number, bytes: any) => acc + (Number(bytes) || 0),
      0
    );
    const languages = Object.entries(languagesMap).map(([name, bytes]: [string, any]) => ({
      name,
      bytes: Number(bytes) || 0,
      percentage: totalBytes > 0 ? Math.round(((Number(bytes) || 0) / totalBytes) * 1000) / 10 : 0,
    }));

    const existingRepo = await Repository.findOne({ userId, fullName: meta.full_name });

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

    let savedRepo;
    let isDuplicate = false;

    if (existingRepo) {
      isDuplicate = true;
      savedRepo = await Repository.findByIdAndUpdate(existingRepo._id, repoPayload, { new: true });
    } else {
      savedRepo = await Repository.create(repoPayload);
    }

    const message = isDuplicate
      ? `Repository "${meta.full_name}" is already imported. Refreshed live metadata.`
      : `Successfully imported "${meta.full_name}" from GitHub.`;

    sendSuccess(res, savedRepo, message, isDuplicate ? 200 : 201);
  } catch (err: any) {
    logger.error(`Import failed: ${err.message}`);
    const statusCode =
      err.status === 429 || err.code === 'GITHUB_RATE_LIMITED'
        ? 429
        : err.status === 404 || /not found|inaccessible|does not exist/i.test(err.message)
        ? 404
        : 400;
    const errorCode =
      statusCode === 429
        ? 'GITHUB_RATE_LIMITED'
        : statusCode === 404
        ? 'REPO_NOT_FOUND'
        : 'IMPORT_FAILED';
    sendError(res, errorCode, err.message, statusCode);
  }
};

export const getRepositoryById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const repo = await Repository.findById(id);
    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }

    if (repo.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to access this repository', 403);
      return;
    }

    sendSuccess(res, {
      ...repo.toObject(),
      rateLimit: defaultGitHubService.getRateLimitStatus(),
    });
  } catch (err: any) {
    if (err.name === 'CastError') {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    sendError(res, 'FETCH_REPO_FAILED', err.message, 500);
  }
};

export const getRepositoryFiles = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const repo = await Repository.findById(id);
    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }

    if (repo.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'Access denied to this repository', 403);
      return;
    }

    const { owner, repo: repoName } = defaultGitHubService.parseOwnerAndRepo(
      repo.fullName || `${repo.owner}/${repo.name}`
    );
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
    if (err.name === 'CastError') {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    const statusCode = /rate limit/i.test(err.message) ? 429 : 400;
    sendError(res, statusCode === 429 ? 'GITHUB_RATE_LIMITED' : 'FETCH_FILES_FAILED', err.message, statusCode);
  }
};

export const analyzeRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const { branch } = req.body || {};
    const result = await defaultAnalysisService.runAnalysis(id, userId, branch);

    sendSuccess(res, result, 'Repository static analysis and code evidence extraction completed successfully');
  } catch (err: any) {
    logger.error(`Analysis failed for ${req.params.id}: ${err.message}`);
    const statusCode =
      err.status || (err.name === 'CastError' ? 404 : /rate limit/i.test(err.message) ? 429 : 500);
    sendError(res, err.code || 'ANALYSIS_FAILED', err.message, statusCode);
  }
};

export const getRepositoryEvidence = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const repo = await Repository.findById(id);
    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    if (repo.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to access this repository', 403);
      return;
    }

    const skills = await Skill.find({ repositoryId: id, userId });
    const analysis = await Analysis.findOne({ repositoryId: id, userId }).sort({ createdAt: -1 });

    sendSuccess(res, {
      repositoryId: id,
      totalEvidenceCount: skills.reduce((acc, s) => acc + (s.evidenceList?.length || 0), 0),
      verifiedSkills: skills,
      analysisSummary: analysis
        ? {
            detectedArchitecture: analysis.detectedArchitecture,
            detectedFrameworks: analysis.detectedFrameworks,
            detectedAPIRoutes: analysis.detectedAPIRoutes,
            detectedDatabases: analysis.detectedDatabases,
            detectedAuthPatterns: analysis.detectedAuthPatterns,
            qualityMetrics: analysis.qualityMetrics,
          }
        : null,
    });
  } catch (err: any) {
    if (err.name === 'CastError') {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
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
    const statusCode = err.status === 429 ? 429 : err.status === 404 ? 404 : 400;
    sendError(res, err.code || 'LOOKUP_FAILED', err.message, statusCode);
  }
};

export const deleteRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const deleted = await Repository.findOneAndDelete({ _id: id, userId });
    if (!deleted) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found or unauthorized', 404);
      return;
    }

    await Promise.all([
      Analysis.deleteMany({ repositoryId: id, userId }),
      Skill.deleteMany({ repositoryId: id, userId }),
    ]);

    sendSuccess(res, { id }, 'Repository removed successfully');
  } catch (err: any) {
    if (err.name === 'CastError') {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    sendError(res, 'DELETE_FAILED', err.message, 500);
  }
};

export const triggerAIAnalysis = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const { branch } = req.body || {};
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
    const statusCode =
      err.name === 'GeminiUnavailableError'
        ? err.code === 'GEMINI_RATE_LIMITED'
          ? 429
          : 503
        : err.status || 500;
    sendError(res, err.code || 'AI_ANALYSIS_FAILED', err.message, statusCode);
  }
};

export const getAIAnalysis = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const repo = await Repository.findById(id);
    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    if (repo.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to access this repository', 403);
      return;
    }

    const analysis = await Analysis.findOne({ repositoryId: id, userId }).sort({ createdAt: -1 });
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
    if (err.name === 'CastError') {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    sendError(res, 'FETCH_AI_ANALYSIS_FAILED', err.message, 500);
  }
};

export const getRepositoryWeaknesses = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const repo = await Repository.findById(id);
    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    if (repo.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to access this repository', 403);
      return;
    }

    const analysis = await Analysis.findOne({ repositoryId: id, userId }).sort({ createdAt: -1 });
    if (!analysis) {
      sendError(res, 'ANALYSIS_NOT_FOUND', 'No analysis found for this repository', 404);
      return;
    }

    const weaknesses = analysis.weaknesses || [];
    const confirmed = weaknesses.filter((w: any) => w.isConfirmed === true);
    const needsReview = weaknesses.filter((w: any) => w.isConfirmed !== true);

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
    if (err.name === 'CastError') {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    sendError(res, 'FETCH_WEAKNESSES_FAILED', err.message, 500);
  }
};
