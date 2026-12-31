import { Response } from 'express';
import { ApiResponse } from '../types';

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message = 'Operation successful',
  statusCode = 200
): Response => {
  const response: ApiResponse<T> = {
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  };
  return res.status(statusCode).json(response);
};

export const sendError = (
  res: Response,
  code: string,
  message: string,
  statusCode = 400,
  details?: any
): Response => {
  const isProdInternalError = process.env.NODE_ENV === 'production' && statusCode === 500;
  const safeMessage = isProdInternalError
    ? 'Internal server error occurred'
    : message || 'Internal server error';

  const response: ApiResponse = {
    success: false,
    error: {
      code,
      message: safeMessage,
      ...(isProdInternalError || details === undefined ? {} : { details }),
    },
    timestamp: new Date().toISOString(),
  };
  return res.status(statusCode).json(response);
};
