import { Response } from 'express';
import { User } from '../models/User';
import { Repository } from '../models/Repository';
import { Skill } from '../models/Skill';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

export const getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      sendError(res, 'USER_NOT_FOUND', 'User profile not found', 404);
      return;
    }

    const [repos, skills] = await Promise.all([
      Repository.find({ userId }).sort({ updatedAt: -1 }),
      Skill.find({ userId }).sort({ confidenceScore: -1 }),
    ]);

    const totalCitations = skills.reduce((acc, s) => acc + (s.evidenceList?.length || 0), 0);
    const verifiedSkillsCount = skills.filter(
      (s) => s.verificationStatus !== 'detected_unverified' && (s.evidenceList?.length || 0) > 0
    ).length;
    const verificationRate =
      skills.length > 0 ? `${Math.round((verifiedSkillsCount / skills.length) * 100)}%` : 'N/A';

    sendSuccess(res, {
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        githubUsername: user.githubUsername,
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        settings: user.settings,
        createdAt: user.createdAt,
      },
      stats: {
        totalRepositories: repos.length,
        totalVerifiedSkills: verifiedSkillsCount,
        totalSkillsDetected: skills.length,
        totalCitations,
        verificationRate,
      },
      skills,
      repositories: repos,
    });
  } catch (err: any) {
    logger.error(`Fetch profile failed: ${err.message}`);
    sendError(res, 'FETCH_PROFILE_FAILED', err.message, 500);
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const { name, bio, avatarUrl } = req.body;
    const updateFields: Record<string, any> = {};
    if (typeof name === 'string') updateFields.name = name.trim();
    if (typeof bio === 'string') updateFields.bio = bio.trim();
    if (typeof avatarUrl === 'string') updateFields.avatarUrl = avatarUrl.trim() || undefined;

    const updated = await User.findByIdAndUpdate(userId, { $set: updateFields }, { new: true });
    if (!updated) {
      sendError(res, 'USER_NOT_FOUND', 'User profile not found', 404);
      return;
    }

    sendSuccess(
      res,
      {
        id: updated._id,
        email: updated.email,
        name: updated.name,
        role: updated.role,
        githubUsername: updated.githubUsername,
        avatarUrl: updated.avatarUrl,
        bio: updated.bio,
        settings: updated.settings,
      },
      'Profile updated successfully'
    );
  } catch (err: any) {
    logger.error(`Update profile failed: ${err.message}`);
    sendError(res, 'UPDATE_PROFILE_FAILED', err.message, 500);
  }
};

export const getSettings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      sendError(res, 'USER_NOT_FOUND', 'User record not found', 404);
      return;
    }

    sendSuccess(res, {
      theme: user.settings?.theme || 'dark',
      emailNotifications: user.settings?.emailNotifications ?? true,
      publicProfile: user.settings?.publicProfile ?? true,
    });
  } catch (err: any) {
    logger.error(`Fetch settings failed: ${err.message}`);
    sendError(res, 'FETCH_SETTINGS_FAILED', err.message, 500);
  }
};

export const updateSettings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const { theme, emailNotifications, publicProfile } = req.body;
    const updateData: Record<string, any> = {};

    if (theme !== undefined) updateData['settings.theme'] = theme;
    if (emailNotifications !== undefined) updateData['settings.emailNotifications'] = emailNotifications;
    if (publicProfile !== undefined) updateData['settings.publicProfile'] = publicProfile;

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updateData, $unset: { 'settings.customGeminiApiKey': '' } },
      { new: true }
    );

    if (!user) {
      sendError(res, 'USER_NOT_FOUND', 'User record not found', 404);
      return;
    }

    sendSuccess(
      res,
      {
        theme: user.settings?.theme || 'dark',
        emailNotifications: user.settings?.emailNotifications ?? true,
        publicProfile: user.settings?.publicProfile ?? true,
      },
      'Settings updated successfully'
    );
  } catch (err: any) {
    logger.error(`Update settings failed: ${err.message}`);
    sendError(res, 'UPDATE_SETTINGS_FAILED', err.message, 500);
  }
};
