import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { sendError } from '../utils/response';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  logger.error(`Unhandled error at ${req.method} ${req.originalUrl}:`, err.message || err);

  if (err.name === 'ValidationError') {
    sendError(res, 'VALIDATION_ERROR', err.message, 400, err.errors);
    return;
  }

  if (err.name === 'CastError') {
    sendError(res, 'INVALID_IDENTIFIER', `Invalid ID format for ${err.path}`, 400);
    return;
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    sendError(res, 'DUPLICATE_KEY', `An entry with this ${field} already exists`, 409);
    return;
  }

  const statusCode = err.statusCode || 500;
  const message =
    process.env.NODE_ENV === 'production' && statusCode === 500
      ? 'Internal server error occurred'
      : err.message || 'Internal server error';

  sendError(res, err.code || 'INTERNAL_ERROR', message, statusCode);
};
