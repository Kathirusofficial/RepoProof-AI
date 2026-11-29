import { Response } from 'express';
import { Skill } from '../models/Skill';
import { defaultAnalysisService } from '../services/analysisService';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middleware/auth';

export const listUserSkills = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId || 'demo-user-id-001';

    let skills: any[] = [];
    try {
      skills = await Skill.find({ userId }).populate('repositoryId', 'name fullName primaryLanguage');
    } catch {
      const memStore = defaultAnalysisService.getMemoryStore();
      for (const skillList of memStore.skills.values()) {
        skills.push(...skillList);
      }
    }

    sendSuccess(res, skills, 'Verified skills fetched');
  } catch (err: any) {
    sendError(res, 'FETCH_SKILLS_FAILED', err.message, 500);
  }
};

export const getSkillsByRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const repoId = req.params.repoId as string;

    let skills: any[] = [];
    try {
      skills = await Skill.find({ repositoryId: repoId });
    } catch {
      skills = defaultAnalysisService.getMemoryStore().skills.get(repoId) || [];
    }

    sendSuccess(res, skills, 'Repository skills fetched');
  } catch (err: any) {
    sendError(res, 'FETCH_REPO_SKILLS_FAILED', err.message, 500);
  }
};

export const getSkillEvidence = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;

    let skill: any = null;
    try {
      skill = await Skill.findById(id).populate('repositoryId', 'name fullName htmlUrl defaultBranch');
    } catch {
      const memStore = defaultAnalysisService.getMemoryStore();
      for (const list of memStore.skills.values()) {
        const found = list.find((s) => s._id === id);
        if (found) {
          skill = found;
          break;
        }
      }
    }

    if (!skill) {
      sendError(res, 'SKILL_NOT_FOUND', 'Skill evidence record not found', 404);
      return;
    }

    sendSuccess(res, {
      skillName: skill.skillName,
      category: skill.category,
      confidenceScore: skill.confidenceScore,
      proficiencyLevel: skill.proficiencyLevel,
      evidenceList: skill.evidenceList,
      repository: skill.repositoryId,
    });
  } catch (err: any) {
    sendError(res, 'FETCH_EVIDENCE_FAILED', err.message, 500);
  }
};

export const getSkillStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId || 'demo-user-id-001';

    let skills: any[] = [];
    try {
      skills = await Skill.find({ userId });
    } catch {
      const memStore = defaultAnalysisService.getMemoryStore();
      for (const list of memStore.skills.values()) {
        skills.push(...list);
      }
    }

    const categories: Record<string, number> = {
      frontend: 0,
      backend: 0,
      database: 0,
      devops: 0,
      architecture: 0,
      security: 0,
    };

    let totalScore = 0;
    skills.forEach((s) => {
      if (categories[s.category] !== undefined) {
        categories[s.category]++;
      }
      totalScore += s.confidenceScore || 0;
    });

    const averageConfidence = skills.length > 0 ? Math.round((totalScore / skills.length) * 100) : 0;

    sendSuccess(res, {
      totalVerifiedSkills: skills.length,
      averageConfidence,
      categories,
    });
  } catch (err: any) {
    sendError(res, 'FETCH_STATS_FAILED', err.message, 500);
  }
};
