import { Router } from 'express';
import {
  listRepositories,
  importRepository,
  getRepositoryById,
  getRepositoryFiles,
  analyzeRepository,
  getRepositoryEvidence,
  lookupPublicRepository,
  deleteRepository,
  triggerAIAnalysis,
  getAIAnalysis,
  getRepositoryWeaknesses,
} from '../controllers/repoController';
import { createInterviewSession } from '../controllers/interviewController';
import { authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { aiRateLimiter, githubRateLimiter } from '../middleware/rateLimiter';
import { importRepoSchema } from '../validators';

const router = Router();

router.get('/lookup-public', authenticate, githubRateLimiter, lookupPublicRepository);
router.get('/', authenticate, listRepositories);
router.post('/import', authenticate, githubRateLimiter, validateBody(importRepoSchema), importRepository);
router.get('/:id', authenticate, getRepositoryById);
router.get('/:id/files', authenticate, githubRateLimiter, getRepositoryFiles);
router.post('/:id/analyze', authenticate, githubRateLimiter, analyzeRepository);
router.get('/:id/evidence', authenticate, getRepositoryEvidence);
router.delete('/:id', authenticate, deleteRepository);

// Phase 3: Gemini AI Deep Analysis & Weaknesses
router.post('/:id/ai-analysis', authenticate, aiRateLimiter, triggerAIAnalysis);
router.get('/:id/ai-analysis', authenticate, getAIAnalysis);
router.get('/:id/weaknesses', authenticate, getRepositoryWeaknesses);
router.post('/:id/interviews/generate', authenticate, aiRateLimiter, createInterviewSession);

export default router;
