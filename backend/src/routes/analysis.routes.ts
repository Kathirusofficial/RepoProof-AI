import { Router } from 'express';
import {
  triggerAnalysis,
  getAnalysisById,
  getAnalysisByRepository,
  getRepositoryFileTree,
} from '../controllers/analysisController';
import { authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { githubRateLimiter } from '../middleware/rateLimiter';
import { triggerAnalysisSchema } from '../validators';

const router = Router();

router.post('/trigger', authenticate, githubRateLimiter, validateBody(triggerAnalysisSchema), triggerAnalysis);
router.get('/:id', authenticate, getAnalysisById);
router.get('/:id/tree', authenticate, githubRateLimiter, getRepositoryFileTree);
router.get('/repository/:repoId', authenticate, getAnalysisByRepository);

export default router;
