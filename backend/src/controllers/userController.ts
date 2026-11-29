import { Response } from 'express';
import { User } from '../models/User';
import { Repository } from '../models/Repository';
import { Skill } from '../models/Skill';
import { defaultAnalysisService } from '../services/analysisService';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middleware/auth';

export const getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId || 'demo-user-id-001';

    let user: any = null;
    let repos: any[] = [];
    let skills: any[] = [];

    if (userId === 'demo-user-id-001') {
      user = {
        _id: 'demo-user-id-001',
        name: 'Alex Rivera',
        email: 'developer@repoproof.ai',
        githubUsername: 'alexrivera-dev',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        role: 'developer',
        bio: 'Full-Stack Distributed Systems Engineer & Open Source Contributor. Passionate about verifiable engineering standards.',
        settings: { theme: 'dark', publicProfile: true, emailNotifications: true },
        createdAt: new Date('2025-01-15'),
      };

      const memStore = defaultAnalysisService.getMemoryStore();
      repos = Array.from(memStore.repositories.values());
      for (const list of memStore.skills.values()) {
        skills.push(...list);
      }
    } else {
      user = await User.findById(userId);
      repos = await Repository.find({ userId });
      skills = await Skill.find({ userId });
    }

    if (!user) {
      sendError(res, 'USER_NOT_FOUND', 'User profile not found', 404);
      return;
    }

    sendSuccess(res, {
      user,
      stats: {
        totalRepositories: repos.length,
        totalVerifiedSkills: skills.length,
        verificationRate: skills.length > 0 ? '94%' : 'N/A',
      },
      skills,
      repositories: repos,
    });
  } catch (err: any) {
    sendError(res, 'FETCH_PROFILE_FAILED', err.message, 500);
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { name, bio, avatarUrl } = req.body;

    if (!userId || userId === 'demo-user-id-001') {
      sendSuccess(res, { name, bio, avatarUrl }, 'Profile updated (Demo mode)');
      return;
    }

    const updated = await User.findByIdAndUpdate(userId, { name, bio, avatarUrl }, { new: true });
    sendSuccess(res, updated, 'Profile updated successfully');
  } catch (err: any) {
    sendError(res, 'UPDATE_PROFILE_FAILED', err.message, 500);
  }
};

export const getSettings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId || userId === 'demo-user-id-001') {
      sendSuccess(res, {
        theme: 'dark',
        emailNotifications: true,
        publicProfile: true,
        hasCustomApiKey: false,
      });
      return;
    }

    const user = await User.findById(userId);
    sendSuccess(res, user?.settings || {});
  } catch (err: any) {
    sendError(res, 'FETCH_SETTINGS_FAILED', err.message, 500);
  }
};

export const updateSettings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { theme, emailNotifications, publicProfile, customGeminiApiKey } = req.body;

    if (!userId || userId === 'demo-user-id-001') {
      sendSuccess(res, { theme, emailNotifications, publicProfile }, 'Settings updated (Demo mode)');
      return;
    }

    const updateData: any = {
      'settings.theme': theme,
      'settings.emailNotifications': emailNotifications,
      'settings.publicProfile': publicProfile,
    };

    if (customGeminiApiKey) {
      updateData['settings.customGeminiApiKey'] = customGeminiApiKey;
    }

    const user = await User.findByIdAndUpdate(userId, { $set: updateData }, { new: true });
    sendSuccess(res, user?.settings, 'Settings updated successfully');
  } catch (err: any) {
    sendError(res, 'UPDATE_SETTINGS_FAILED', err.message, 500);
  }
};
