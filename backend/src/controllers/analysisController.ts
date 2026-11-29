import { Response } from 'express';
import { Analysis } from '../models/Analysis';
import { defaultAnalysisService } from '../services/analysisService';
import { defaultGitHubService } from '../services/githubService';
import { Repository } from '../models/Repository';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middleware/auth';

export const triggerAnalysis = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId || 'demo-user-id-001';
    const { repositoryId, branch } = req.body;

    const result = await defaultAnalysisService.runAnalysis(repositoryId, userId, branch);

    sendSuccess(res, result, 'Repository analysis completed successfully', 201);
  } catch (err: any) {
    sendError(res, 'ANALYSIS_FAILED', err.message, 500);
  }
};

export const getAnalysisById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;

    let analysis: any = null;
    try {
      analysis = await Analysis.findById(id).populate('repositoryId');
    } catch {
      analysis = defaultAnalysisService.getMemoryStore().analyses.get(id);
    }

    if (!analysis) {
      analysis = defaultAnalysisService.getMemoryStore().analyses.get(id);
    }

    if (!analysis) {
      sendError(res, 'ANALYSIS_NOT_FOUND', 'Analysis run not found', 404);
      return;
    }

    sendSuccess(res, analysis);
  } catch (err: any) {
    sendError(res, 'FETCH_ANALYSIS_FAILED', err.message, 500);
  }
};

export const getAnalysisByRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const repoId = req.params.repoId as string;

    let analysis: any = null;
    try {
      analysis = await Analysis.findOne({ repositoryId: repoId }).sort({ createdAt: -1 });
    } catch {
      analysis = defaultAnalysisService.getMemoryStore().analyses.get(repoId);
    }

    if (!analysis) {
      analysis = defaultAnalysisService.getMemoryStore().analyses.get(repoId);
    }

    if (!analysis) {
      sendError(res, 'ANALYSIS_NOT_FOUND', 'No analysis found for this repository', 404);
      return;
    }

    sendSuccess(res, analysis);
  } catch (err: any) {
    sendError(res, 'FETCH_REPO_ANALYSIS_FAILED', err.message, 500);
  }
};

export const getRepositoryFileTree = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;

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

    const { owner, repo: repoName } = defaultGitHubService.parseOwnerAndRepo(repo.fullName);
    const treeResult = await defaultGitHubService.getRepositoryTree(owner, repoName, repo.defaultBranch);

    sendSuccess(res, {
      total: treeResult.totalCount,
      truncated: treeResult.truncated,
      tree: treeResult.tree.slice(0, 200), // Return top 200 relevant code files
    });
  } catch (err: any) {
    sendError(res, 'TREE_FETCH_FAILED', err.message, 500);
  }
};
