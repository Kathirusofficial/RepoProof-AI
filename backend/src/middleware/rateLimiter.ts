import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

export const apiRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from this IP. Please try again after 15 minutes.',
    },
    timestamp: new Date().toISOString(),
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20, // 20 requests per 15 mins for login / auth endpoints
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts. Please try again later.',
    },
    timestamp: new Date().toISOString(),
  },
});

export const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15, // 15 Gemini AI requests per 15 mins per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'AI_RATE_LIMIT_EXCEEDED',
      message: 'Too many AI analysis or interview requests. Please wait before trying again.',
    },
    timestamp: new Date().toISOString(),
  },
});

export const githubRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30, // 30 GitHub API / analysis requests per 15 mins per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'GITHUB_RATE_LIMIT_EXCEEDED',
      message: 'Too many GitHub repository or analysis requests. Please wait before trying again.',
    },
    timestamp: new Date().toISOString(),
  },
});

export const pdfRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25, // 25 PDF generation requests per 15 mins per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'PDF_RATE_LIMIT_EXCEEDED',
      message: 'Too many PDF export requests. Please wait before trying again.',
    },
    timestamp: new Date().toISOString(),
  },
});

export const publicReportRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40, // 40 public verification lookups per 15 mins per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'PUBLIC_REPORT_RATE_LIMIT_EXCEEDED',
      message: 'Too many public report requests. Please try again later.',
    },
    timestamp: new Date().toISOString(),
  },
});
