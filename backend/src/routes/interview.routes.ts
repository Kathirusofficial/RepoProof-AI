import { Router } from 'express';
import {
  createInterviewSession,
  getInterviewSession,
  submitInterviewAnswer,
  getInterviewSessionResults,
  getQuestionsByRepository,
  getQuestionAnswer,
} from '../controllers/interviewController';
import { authenticate } from '../middleware/auth';
import { aiRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// Phase 3: Interactive Interview Session Endpoints
router.post('/generate', authenticate, aiRateLimiter, createInterviewSession);
router.get('/session/:id', authenticate, getInterviewSession);
router.post('/:id/answer', authenticate, aiRateLimiter, submitInterviewAnswer);
router.get('/:id/results', authenticate, getInterviewSessionResults);
router.get('/:id', authenticate, getInterviewSession);

// Backward compatibility endpoints
router.get('/repository/:repoId', authenticate, getQuestionsByRepository);
router.get('/:id/answer', authenticate, getQuestionAnswer);

export default router;
