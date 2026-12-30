import { Router } from 'express';
import {
  getPublicReport,
  downloadPublicReportPdf,
} from '../controllers/reportController';
import { pdfRateLimiter, publicReportRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// Public verification endpoints (No authentication required, rate-limited)
router.get('/reports/:token', publicReportRateLimiter, getPublicReport);
router.get('/reports/:token/pdf', publicReportRateLimiter, pdfRateLimiter, downloadPublicReportPdf);

export default router;
