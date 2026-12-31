import { Router } from 'express';
import authRoutes from './auth.routes';
import repoRoutes from './repo.routes';
import analysisRoutes from './analysis.routes';
import skillRoutes from './skill.routes';
import interviewRoutes from './interview.routes';
import reportRoutes from './report.routes';
import userRoutes from './user.routes';
import publicRoutes from './public.routes';
import { getDBStatus } from '../config/db';
import { env } from '../config/env';

const router = Router();

// Liveness & health check
router.get('/health', (_req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: env.NODE_ENV,
    database: getDBStatus(),
    aiEngine: {
      provider: 'Google Gemini',
      configured: Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0),
      model: env.GEMINI_MODEL,
      mode: Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0)
        ? `${env.GEMINI_MODEL}-live`
        : 'unavailable',
      notice: Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0)
        ? 'Gemini API configured for live inference'
        : 'GEMINI_API_KEY not configured. AI analysis and interview endpoints return HTTP 503.',
    },
  });
});

// Mount domain routes
router.use('/auth', authRoutes);
router.use('/repositories', repoRoutes);
router.use('/analyses', analysisRoutes);
router.use('/skills', skillRoutes);
router.use('/interviews', interviewRoutes);
router.use('/reports', reportRoutes);
router.use('/users', userRoutes);
router.use('/public', publicRoutes);

export default router;
