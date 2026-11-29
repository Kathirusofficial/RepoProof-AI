import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { connectDB, disconnectDB } from './config/db';
import apiRoutes from './routes';
import { errorHandler } from './middleware/errorHandler';
import { apiRateLimiter } from './middleware/rateLimiter';
import { logger } from './utils/logger';

const app = express();

// Security and utility middleware
app.use(helmet());

// Dynamic CORS configuration supporting Vercel and configured frontend domains
const allowedExplicitOrigins = [
  env.CLIENT_URL,
  env.FRONTEND_URL,
  ...(env.CORS_ORIGIN ? env.CORS_ORIGIN.split(',').map((s) => s.trim()) : []),
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
].filter(Boolean);

const vercelDomainRegex = /^https:\/\/[a-zA-Z0-9_-]+(\.[a-zA-Z0-9_-]+)*\.vercel\.app$/;

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests (e.g. curl, Render health checks, Postman, server-to-server)
    if (!origin) {
      return callback(null, true);
    }
    // Allow explicitly configured origins
    if (allowedExplicitOrigins.includes(origin)) {
      return callback(null, true);
    }
    // Allow all Vercel production and preview deployment domains
    if (vercelDomainRegex.test(origin)) {
      return callback(null, true);
    }
    // Block unauthorized origins
    callback(new Error(`CORS policy violation: Origin '${origin}' is not authorized.`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
};

app.use(cors(corsOptions));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting on API routes
app.use('/api', apiRateLimiter);

// Direct health check route for monitoring services
app.get('/health', (_req, res) => {
  res.redirect('/api/v1/health');
});

// Mount main API
app.use('/api/v1', apiRoutes);

// Root informational endpoint
app.get('/', (_req, res) => {
  res.json({
    name: 'RepoProof AI Backend REST API',
    version: '1.0.0',
    documentation: '/docs/api/api-spec.md',
    health: '/api/v1/health',
    status: 'operational',
    environment: env.NODE_ENV,
  });
});

// Centralized error handler
app.use(errorHandler);

// Bootstrap server
const startServer = async () => {
  await connectDB();

  const server = app.listen(env.PORT, () => {
    logger.info(`🚀 RepoProof AI Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    logger.info(`📡 Health check accessible at http://localhost:${env.PORT}/api/v1/health`);
  });

  let isShuttingDown = false;
  const shutdown = async (signal: string) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    logger.info(`Received ${signal}. Shutting down RepoProof AI server gracefully...`);

    server.close(async () => {
      logger.info('HTTP server closed. Closing database connections...');
      try {
        await disconnectDB();
        logger.info('Database disconnected cleanly.');
      } catch (dbErr) {
        logger.error('Error during database disconnection:', dbErr);
      }
      logger.info('Graceful shutdown complete. Process terminating.');
      process.exit(0);
    });

    // Force termination if graceful drain takes too long
    setTimeout(() => {
      logger.error('Forced shutdown timeout reached (10s). Terminating process.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

startServer().catch((err) => {
  logger.error('Fatal failure starting server:', err.message || err);
  process.exit(1);
});

export default app;
