import { Router } from 'express';
import {
  listUserSkills,
  getSkillsByRepository,
  getSkillEvidence,
  getSkillStats,
} from '../controllers/skillController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, listUserSkills);
router.get('/stats', authenticate, getSkillStats);
router.get('/repository/:repoId', authenticate, getSkillsByRepository);
router.get('/:id/evidence', authenticate, getSkillEvidence);

export default router;
