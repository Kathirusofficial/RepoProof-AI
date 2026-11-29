import { Router } from 'express';
import { getProfile, updateProfile, getSettings, updateSettings } from '../controllers/userController';
import { authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { updateSettingsSchema } from '../validators';

const router = Router();

router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfile);
router.get('/settings', authenticate, getSettings);
router.put('/settings', authenticate, validateBody(updateSettingsSchema), updateSettings);

export default router;
