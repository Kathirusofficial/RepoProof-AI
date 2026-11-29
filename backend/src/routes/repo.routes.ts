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
import { importRepoSchema } from '../validators';

const router = Router();

router.get('/lookup-public', lookupPublicRepository);
router.get('/', authenticate, listRepositories);
router.post('/import', authenticate, validateBody(importRepoSchema), importRepository);
router.get('/:id', authenticate, getRepositoryById);
router.get('/:id/files', authenticate, getRepositoryFiles);
router.post('/:id/analyze', authenticate, analyzeRepository);
router.get('/:id/evidence', authenticate, getRepositoryEvidence);
router.delete('/:id', authenticate, deleteRepository);

// Phase 3: Gemini AI Deep Analysis & Weaknesses
router.post('/:id/ai-analysis', authenticate, triggerAIAnalysis);
router.get('/:id/ai-analysis', authenticate, getAIAnalysis);
router.get('/:id/weaknesses', authenticate, getRepositoryWeaknesses);
router.post('/:id/interviews/generate', authenticate, createInterviewSession);

export default router;
