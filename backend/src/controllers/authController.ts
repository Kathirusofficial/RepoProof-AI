import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { env } from '../config/env';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middleware/auth';
import { AuthTokenPayload } from '../types';
import { logger } from '../utils/logger';

const generateToken = (payload: AuthTokenPayload): string => {
  return jwt.sign(payload, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN,
  } as jwt.SignOptions);
};

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      sendError(res, 'USER_EXISTS', 'A user with this email already exists', 409);
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      email: email.toLowerCase().trim(),
      name: name.trim(),
      passwordHash,
      role: 'developer',
      settings: {
        theme: 'dark',
        emailNotifications: true,
        publicProfile: true,
      },
    });

    const token = generateToken({
      userId: newUser._id.toString(),
      email: newUser.email,
      role: newUser.role,
    });

    sendSuccess(
      res,
      {
        user: {
          id: newUser._id,
          email: newUser.email,
          name: newUser.name,
          role: newUser.role,
        },
        token,
      },
      'User registered successfully',
      201
    );
  } catch (err: any) {
    logger.error(`Registration failed: ${err.message}`);
    sendError(res, 'REGISTRATION_FAILED', err.message, 500);
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user || !user.passwordHash) {
      sendError(res, 'INVALID_CREDENTIALS', 'Invalid email or password', 401);
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      sendError(res, 'INVALID_CREDENTIALS', 'Invalid email or password', 401);
      return;
    }

    const token = generateToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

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
      },
      token,
    }, 'Login successful');
  } catch (err: any) {
    logger.error(`Login failed: ${err.message}`);
    sendError(res, 'LOGIN_FAILED', err.message, 500);
  }
};

export const getMe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.userId) {
      sendError(res, 'UNAUTHORIZED', 'Not authenticated', 401);
      return;
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      sendError(res, 'USER_NOT_FOUND', 'User record not found', 404);
      return;
    }

    sendSuccess(res, {
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      githubUsername: user.githubUsername,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      settings: user.settings,
      createdAt: user.createdAt,
    });
  } catch (err: any) {
    logger.error(`Fetch current user failed: ${err.message}`);
    sendError(res, 'FETCH_ME_FAILED', err.message, 500);
  }
};

export const getGitHubAuthUrl = (_req: Request, res: Response): void => {
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    sendError(
      res,
      'GITHUB_OAUTH_NOT_CONFIGURED',
      'GitHub OAuth is not configured on this server. Public repositories can still be imported directly via URL.',
      503
    );
    return;
  }

  const redirectUri = `${env.CLIENT_URL}/auth/callback`;
  const url = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(
    env.GITHUB_CLIENT_ID
  )}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=read:user,repo`;

  sendSuccess(res, { url, configured: true });
};
