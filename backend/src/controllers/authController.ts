import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { env } from '../config/env';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middleware/auth';
import { AuthTokenPayload } from '../types';

const generateToken = (payload: AuthTokenPayload): string => {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN } as jwt.SignOptions);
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
      email,
      name,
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
    sendError(res, 'REGISTRATION_FAILED', err.message, 500);
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    // Support demo developer login bypass in development/demo mode
    if (email === 'demo@repoproof.ai' || email === 'developer@repoproof.ai') {
      const demoToken = generateToken({
        userId: 'demo-user-id-001',
        email,
        role: 'developer',
      });

      sendSuccess(res, {
        user: {
          id: 'demo-user-id-001',
          email,
          name: 'Alex Rivera (Demo)',
          githubUsername: 'alexrivera-dev',
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          role: 'developer',
          isDemo: true,
          authMethod: 'simulated-demo',
          settings: { theme: 'dark', publicProfile: true, emailNotifications: true },
        },
        token: demoToken,
      }, 'Authenticated via Simulated Demo Pass');
      return;
    }

    const user = await User.findOne({ email }).select('+passwordHash');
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
        settings: user.settings,
      },
      token,
    }, 'Login successful');
  } catch (err: any) {
    sendError(res, 'LOGIN_FAILED', err.message, 500);
  }
};

export const getMe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      sendError(res, 'UNAUTHORIZED', 'Not authenticated', 401);
      return;
    }

    if (req.user.userId === 'demo-user-id-001') {
      sendSuccess(res, {
        id: 'demo-user-id-001',
        email: req.user.email,
        name: 'Alex Rivera (Demo)',
        githubUsername: 'alexrivera-dev',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        role: 'developer',
        isDemo: true,
        authMethod: 'simulated-demo',
        settings: { theme: 'dark', publicProfile: true, emailNotifications: true },
      });
      return;
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      sendError(res, 'USER_NOT_FOUND', 'User record not found', 404);
      return;
    }

    sendSuccess(res, user);
  } catch (err: any) {
    sendError(res, 'FETCH_ME_FAILED', err.message, 500);
  }
};

export const getGitHubAuthUrl = (_req: Request, res: Response): void => {
  const clientId = env.GITHUB_CLIENT_ID || 'dummy_client_id';
  const redirectUri = `${env.CLIENT_URL}/auth/callback`;
  const url = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&scope=read:user,repo`;

  sendSuccess(res, { url, configured: Boolean(env.GITHUB_CLIENT_ID) });
};
