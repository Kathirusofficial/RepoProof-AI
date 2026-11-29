import { Router } from 'express';
import {
  getPublicReport,
  downloadPublicReportPdf,
} from '../controllers/reportController';

const router = Router();

// Public verification endpoints (No authentication required)
router.get('/reports/:token', getPublicReport);
router.get('/reports/:token/pdf', downloadPublicReportPdf);

export default router;
