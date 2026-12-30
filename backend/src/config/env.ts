import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const isProduction = process.env.NODE_ENV === 'production';
const rawJwtSecret = process.env.JWT_SECRET || '';

if (isProduction) {
  if (!rawJwtSecret || rawJwtSecret.length < 32 || /dev-jwt-secret|placeholder|changeme/i.test(rawJwtSecret)) {
    throw new Error(
      '[CONFIG FATAL] Production startup aborted: JWT_SECRET must be explicitly configured with at least 32 high-entropy characters.'
    );
  }
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '5000', 10),
  CLIENT_URL: process.env.CLIENT_URL || (isProduction ? '' : 'http://localhost:5173'),
  FRONTEND_URL: process.env.FRONTEND_URL || '',
  CORS_ORIGIN: process.env.CORS_ORIGIN || '',
  MONGODB_URI: process.env.MONGODB_URI || (isProduction ? '' : 'mongodb://localhost:27017/repoproof'),
  JWT_SECRET: rawJwtSecret || 'repoproof-dev-only-local-secret-change-in-production-32chars',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
  GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID || '',
  GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET || '',
  GITHUB_TOKEN: process.env.GITHUB_TOKEN || '',
  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 mins
  RATE_LIMIT_MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
};
