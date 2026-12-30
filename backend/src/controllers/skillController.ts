import { Response } from 'express';
import { Skill } from '../models/Skill';
import { Repository } from '../models/Repository';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

export const listUserSkills = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const skills = await Skill.find({ userId, isDemo: { $ne: true } }).populate(
      'repositoryId',
      'name fullName primaryLanguage'
    );

    sendSuccess(res, skills, 'Verified skills fetched');
  } catch (err: any) {
    logger.error(`Fetch skills failed: ${err.message}`);
    sendError(res, 'FETCH_SKILLS_FAILED', err.message, 500);
  }
};

export const getSkillsByRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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

    const skills = await Skill.find({ repositoryId: repoId, userId });
    sendSuccess(res, skills, 'Repository skills fetched');
  } catch (err: any) {
    if (err.name === 'CastError') {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    sendError(res, 'FETCH_REPO_SKILLS_FAILED', err.message, 500);
  }
};

export const getSkillEvidence = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const skill = await Skill.findById(id).populate(
      'repositoryId',
      'name fullName htmlUrl defaultBranch'
    );

    if (!skill) {
      sendError(res, 'SKILL_NOT_FOUND', 'Skill evidence record not found', 404);
      return;
    }

    if (skill.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to access this skill record', 403);
      return;
    }

    sendSuccess(res, {
      skillName: skill.skillName,
      category: skill.category,
      confidenceScore: skill.confidenceScore,
      proficiencyLevel: skill.proficiencyLevel,
      verificationStatus: skill.verificationStatus,
      evidenceList: skill.evidenceList,
      repository: skill.repositoryId,
    });
  } catch (err: any) {
    if (err.name === 'CastError') {
      sendError(res, 'SKILL_NOT_FOUND', 'Skill evidence record not found', 404);
      return;
    }
    sendError(res, 'FETCH_EVIDENCE_FAILED', err.message, 500);
  }
};

export const getSkillStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const skills = await Skill.find({ userId, isDemo: { $ne: true } });

    const categories: Record<string, number> = {
      frontend: 0,
      backend: 0,
      database: 0,
      devops: 0,
      architecture: 0,
      security: 0,
    };

    let totalScore = 0;
    let totalCitations = 0;
    let verifiedCount = 0;
    skills.forEach((s) => {
      if (categories[s.category] !== undefined) {
        categories[s.category]++;
      }
      totalScore += s.confidenceScore || 0;
      const evLen = s.evidenceList?.length || 0;
      totalCitations += evLen;
      if (s.verificationStatus !== 'detected_unverified' && evLen > 0) {
        verifiedCount++;
      }
    });

    const averageConfidence = skills.length > 0 ? Math.round((totalScore / skills.length) * 100) : 0;

    sendSuccess(res, {
      totalSkills: skills.length,
      totalVerifiedSkills: verifiedCount,
      totalCitations,
      averageConfidence,
      categories,
    });
  } catch (err: any) {
    logger.error(`Fetch skill stats failed: ${err.message}`);
    sendError(res, 'FETCH_STATS_FAILED', err.message, 500);
  }
};
