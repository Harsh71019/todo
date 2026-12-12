import { fileURLToPath } from 'node:url';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import * as Sentry from '@sentry/node';
import type { Logger } from 'pino';

import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import tagRoutes from './routes/tagRoutes.js';
import focusRoutes from './routes/focusRoutes.js';
import subscriptionRoutes from './routes/subscriptionRoutes.js';
import { createErrorHandler, notFound } from './middleware/errorHandler.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { requestObservabilityMiddleware } from './middleware/observability.js';
import { createMetricsHandler, normalizeMetricsPath } from './routes/metricsRoutes.js';
import { logger as defaultLogger } from './lib/logger.js';
import { metrics as defaultMetrics, type AppMetrics } from './lib/metrics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface CreateAppOptions {
  logger?: Logger;
  metrics?: AppMetrics;
  metricsEnabled?: boolean;
  metricsPath?: string;
  metricsAuthToken?: string;
  mountMetricsOnApp?: boolean;
  clientDistPath?: string;
  configureExtraRoutes?: (app: express.Express) => void;
}

export function createMetricsApp(options: {
  metrics?: AppMetrics;
  metricsPath?: string;
  metricsAuthToken?: string;
} = {}): express.Express {
  const app = express();
  const appMetrics = options.metrics ?? defaultMetrics;
  const metricsPath = normalizeMetricsPath(options.metricsPath ?? process.env.METRICS_PATH);
  const authToken = options.metricsAuthToken ?? (process.env.METRICS_AUTH_TOKEN?.trim() || undefined);

  app.disable('x-powered-by');
  app.get(metricsPath, createMetricsHandler({ metrics: appMetrics, authToken }));
  app.use((_req, res) => {
    res.status(404).json({ success: false, error: 'Not Found' });
  });

  return app;
}

export function createApp(options: CreateAppOptions = {}): express.Express {
  const logger = options.logger ?? defaultLogger;
  const appMetrics = options.metrics ?? defaultMetrics;
  const metricsEnabled = options.metricsEnabled ?? process.env.METRICS_ENABLED !== 'false';
  const metricsPath = normalizeMetricsPath(options.metricsPath ?? process.env.METRICS_PATH);
  const metricsAuthToken =
    options.metricsAuthToken !== undefined
      ? options.metricsAuthToken
      : process.env.METRICS_AUTH_TOKEN?.trim() || undefined;
  const mountMetricsOnApp = options.mountMetricsOnApp ?? !process.env.METRICS_PORT;

  const app = express();

  // Required so express-rate-limit uses the real client IP behind nginx
  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);
  app.use(
    requestObservabilityMiddleware({
      logger,
      metrics: appMetrics,
      metricsPath,
    }),
  );

  app.use(
    helmet({
      // Allow the SPA to load in the same Express origin without CSP blocking
      contentSecurityPolicy: process.env.NODE_ENV === 'production',
    }),
  );
  app.use(
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  // Internal Prometheus scrape endpoint (off /api public proxy path and before SPA catch-all)
  if (metricsEnabled && mountMetricsOnApp) {
    app.get(
      metricsPath,
      createMetricsHandler({
        metrics: appMetrics,
        authToken: metricsAuthToken,
      }),
    );
  }

  const isDev = process.env.NODE_ENV !== 'production';

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    skip: () => isDev,
    message: {
      success: false,
      error: 'Too many requests from this IP, please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    skip: (req) => isDev || req.path === '/me',
    message: {
      success: false,
      error: 'Too many auth attempts, please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api', limiter);
  app.use('/api/auth', authLimiter);

  // Routes
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/tags', tagRoutes);
  app.use('/api/focus', focusRoutes);
  app.use('/api/subscriptions', subscriptionRoutes);

  if (options.configureExtraRoutes) {
    options.configureExtraRoutes(app);
  }

  // Serve React frontend
  const isProductionBundle =
    __dirname.includes('dist') || __dirname.includes('app.asar');
  const clientDistPath =
    options.clientDistPath ??
    (isProductionBundle
      ? path.join(__dirname, '../public')
      : path.join(__dirname, '../../client/dist'));

  app.use(express.static(clientDistPath));

  app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });

  // TEMPORARY — remove after confirming errors reach GlitchTip
  app.get('/api/debug-sentry', () => {
    throw new Error('GlitchTip test error — backend');
  });

  // Only catch unmatched /api routes — the SPA catch-all above handles everything else
  app.use('/api', notFound);
  Sentry.setupExpressErrorHandler(app);
  app.use(createErrorHandler(logger));

  return app;
}
