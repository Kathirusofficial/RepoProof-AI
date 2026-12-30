import { Response } from 'express';
import { Analysis } from '../models/Analysis';
import { defaultAnalysisService } from '../services/analysisService';
import { defaultGitHubService } from '../services/githubService';
import { Repository } from '../models/Repository';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

export const triggerAnalysis = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const { repositoryId, branch } = req.body;
    const result = await defaultAnalysisService.runAnalysis(repositoryId, userId, branch);

    sendSuccess(res, result, 'Repository analysis completed successfully', 201);
  } catch (err: any) {
    const statusCode = err.status || 500;
    sendError(res, err.code || 'ANALYSIS_FAILED', err.message, statusCode);
  }
};

export const getAnalysisById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const analysis = await Analysis.findById(id).populate('repositoryId');
    if (!analysis) {
      sendError(res, 'ANALYSIS_NOT_FOUND', 'Analysis run not found', 404);
      return;
    }

    if (analysis.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to access this analysis', 403);
      return;
    }

    sendSuccess(res, analysis);
  } catch (err: any) {
    if (err.name === 'CastError') {
      sendError(res, 'ANALYSIS_NOT_FOUND', 'Analysis run not found', 404);
      return;
    }
    logger.error(`Fetch analysis failed: ${err.message}`);
    sendError(res, 'FETCH_ANALYSIS_FAILED', err.message, 500);
  }
};

export const getAnalysisByRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const repoId = req.params.repoId as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const repo = await Repository.findById(repoId);
    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }

    if (repo.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to access this repository', 403);
      return;
    }

    const analysis = await Analysis.findOne({ repositoryId: repoId, userId }).sort({ createdAt: -1 });
    if (!analysis) {
      sendError(res, 'ANALYSIS_NOT_FOUND', 'No analysis found for this repository', 404);
      return;
    }

    sendSuccess(res, analysis);
  } catch (err: any) {
    if (err.name === 'CastError') {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    sendError(res, 'FETCH_REPO_ANALYSIS_FAILED', err.message, 500);
  }
};

export const getRepositoryFileTree = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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

    const { owner, repo: repoName } = defaultGitHubService.parseOwnerAndRepo(repo.fullName);
    const treeResult = await defaultGitHubService.getRepositoryTree(owner, repoName, repo.defaultBranch);

    sendSuccess(res, {
      total: treeResult.totalCount,
      truncated: treeResult.truncated,
      tree: treeResult.tree.slice(0, 200),
    });
  } catch (err: any) {
    if (err.name === 'CastError') {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    sendError(res, 'TREE_FETCH_FAILED', err.message, 500);
  }
};
