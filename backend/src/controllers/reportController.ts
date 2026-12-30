import { Request, Response } from 'express';
import { defaultReportService } from '../services/reportService';
import { PdfReportService } from '../services/pdfReportService';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

/**
 * POST /api/v1/reports/generate
 * and POST /api/v1/reports/generate/:analysisId
 */
export const generateReport = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const analysisId = req.params.analysisId || req.body.analysisId;
    const repositoryId = req.body.repositoryId;

    if (!analysisId && !repositoryId) {
      sendError(res, 'MISSING_PARAMETERS', 'Either repositoryId or analysisId must be provided', 400);
      return;
    }

    const report = await defaultReportService.generateReport({
      userId,
      repositoryId,
      analysisId,
    });

    sendSuccess(res, report, 'Developer Proof Report generated successfully', 201);
  } catch (err: any) {
    logger.error(`Report generation failed: ${err.message}`);
    const statusCode = err.message === 'UNAUTHORIZED_REPORT_ACCESS' ? 403 : err.status || 500;
    sendError(res, 'REPORT_GEN_FAILED', err.message, statusCode);
  }
};

/**
 * GET /api/v1/reports
 */
export const listReports = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const repositoryId = req.query.repositoryId as string | undefined;
    const reports = await defaultReportService.listUserReports(userId, repositoryId);
    sendSuccess(res, reports);
  } catch (err: any) {
    logger.error(`List reports failed: ${err.message}`);
    sendError(res, 'FETCH_REPORTS_FAILED', err.message, 500);
  }
};

/**
 * GET /api/v1/reports/:id
 */
export const getReportById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const id = req.params.id as string;
    const report = await defaultReportService.getReportById(id, userId);

    if (!report) {
      sendError(res, 'REPORT_NOT_FOUND', 'Report not found or access unauthorized', 404);
      return;
    }

    sendSuccess(res, report);
  } catch (err: any) {
    logger.error(`Get report failed: ${err.message}`);
    sendError(res, 'FETCH_REPORT_FAILED', err.message, 500);
  }
};

/**
 * GET /api/v1/reports/:id/pdf
 */
export const downloadReportPdf = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const id = req.params.id as string;
    const report = await defaultReportService.getReportById(id, userId);

    if (!report) {
      sendError(res, 'REPORT_NOT_FOUND', 'Report not found or unauthorized to download', 404);
      return;
    }

    const pdfBuffer = await PdfReportService.generateReportPdf(report);
    const filename = `RepoProof-${(report.repositoryDetails?.name || 'Report').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (err: any) {
    logger.error(`PDF generation failed: ${err.message}`);
    sendError(res, 'PDF_EXPORT_FAILED', err.message, 500);
  }
};

/**
 * POST /api/v1/reports/:id/share
 */
export const enableReportShare = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const id = req.params.id as string;
    const updated = await defaultReportService.toggleShare(id, userId, true);

    if (!updated) {
      sendError(res, 'REPORT_NOT_FOUND', 'Report not found', 404);
      return;
    }

    sendSuccess(
      res,
      {
        isPublic: true,
        shareableToken: updated.shareableToken,
        shareUrl: `/verify/${updated.shareableToken}`,
      },
      'Report sharing enabled'
    );
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED_REPORT_ACCESS') {
      sendError(res, 'UNAUTHORIZED', 'You are not authorized to share this report', 403);
      return;
    }
    logger.error(`Enable share failed: ${err.message}`);
    sendError(res, 'SHARE_UPDATE_FAILED', err.message, 500);
  }
};

/**
 * DELETE /api/v1/reports/:id/share
 */
export const disableReportShare = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const id = req.params.id as string;
    const updated = await defaultReportService.toggleShare(id, userId, false);

    if (!updated) {
      sendError(res, 'REPORT_NOT_FOUND', 'Report not found', 404);
      return;
    }

    // Never expose revoked or rotated tokens when report is private
    sendSuccess(
      res,
      { isPublic: false },
      'Report sharing disabled. Report is now private.'
    );
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED_REPORT_ACCESS') {
      sendError(res, 'UNAUTHORIZED', 'You are not authorized to modify this report', 403);
      return;
    }
    logger.error(`Disable share failed: ${err.message}`);
    sendError(res, 'SHARE_REVOKE_FAILED', err.message, 500);
  }
};

/**
 * GET /api/v1/public/reports/:token
 */
export const getPublicReport = async (req: Request, res: Response): Promise<void> => {
  try {
    const token = req.params.token as string;
    if (!token) {
      sendError(res, 'MISSING_TOKEN', 'Share token is required', 400);
      return;
    }

    const report = await defaultReportService.getPublicReportByToken(token);
    if (!report) {
      sendError(
        res,
        'REPORT_NOT_FOUND',
        'Verification report not found or sharing has been disabled by the owner',
        404
      );
      return;
    }

    sendSuccess(res, report);
  } catch (err: any) {
    logger.error(`Get public report failed: ${err.message}`);
    sendError(res, 'FETCH_PUBLIC_REPORT_FAILED', err.message, 500);
  }
};

/**
 * GET /api/v1/public/reports/:token/pdf
 */
export const downloadPublicReportPdf = async (req: Request, res: Response): Promise<void> => {
  try {
    const token = req.params.token as string;
    const report = await defaultReportService.getPublicReportByToken(token);

    if (!report) {
      sendError(
        res,
        'REPORT_NOT_FOUND',
        'Verification report not found or sharing has been disabled by the owner',
        404
      );
      return;
    }

    const pdfBuffer = await PdfReportService.generateReportPdf(report);
    const filename = `RepoProof-${(report.repositoryDetails?.name || 'Report').replace(/[^a-zA-Z0-9_-]/g, '_')}-Verified.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (err: any) {
    logger.error(`Public PDF generation failed: ${err.message}`);
    sendError(res, 'PDF_EXPORT_FAILED', err.message, 500);
  }
};
