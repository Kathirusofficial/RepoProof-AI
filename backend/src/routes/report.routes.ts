import { Router } from 'express';
import {
  generateReport,
  listReports,
  getReportById,
  downloadReportPdf,
  enableReportShare,
  disableReportShare,
} from '../controllers/reportController';
import { authenticate } from '../middleware/auth';
import { pdfRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// Generate report (via body { repositoryId, analysisId } or params)
router.post('/generate', authenticate, generateReport);
router.post('/generate/:analysisId', authenticate, generateReport);

// List user reports
router.get('/', authenticate, listReports);

// Get specific report by ID or Slug
router.get('/:id', authenticate, getReportById);

// Download multi-page PDF
router.get('/:id/pdf', authenticate, pdfRateLimiter, downloadReportPdf);

// Share management
router.post('/:id/share', authenticate, enableReportShare);
router.delete('/:id/share', authenticate, disableReportShare);

export default router;
