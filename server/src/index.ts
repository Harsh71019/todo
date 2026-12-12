import './instrument.js';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import type { Server } from 'node:http';
import { config as dotenvConfig } from 'dotenv';
import * as Sentry from '@sentry/node';
import mongoose from 'mongoose';

// Resolve __dirname first so dotenv gets the explicit path to server/.env
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenvConfig({ path: path.join(__dirname, '../.env') });

import connectDB from './config/db.js';
import { createApp, createMetricsApp } from './app.js';
import { logger } from './lib/logger.js';
import { sanitizeError } from './lib/redaction.js';
import { normalizeMetricsPath } from './routes/metricsRoutes.js';

process.on('uncaughtException', (err) => {
  logger.fatal(
    {
      event: 'process.uncaught_exception',
      err: sanitizeError(err, { includeStack: true }),
    },
    'Uncaught exception, shutting down',
  );
  Sentry.captureException(err);
  process.exit(1);
});

// Fail fast if required environment variables are missing
const REQUIRED_ENV = ['JWT_SECRET', 'MONGODB_URI'] as const;
for (const key of REQUIRED_ENV) {
  if (!process.env[key]) {
    logger.fatal(
      { event: 'config.missing_env', variable: key },
      'Missing required environment variable',
    );
    process.exit(1);
  }
}

const PORT = Number(process.env.PORT || 5000);
const METRICS_ENABLED = process.env.METRICS_ENABLED !== 'false';
const METRICS_PATH = normalizeMetricsPath(process.env.METRICS_PATH);
const METRICS_PORT = process.env.METRICS_PORT ? Number(process.env.METRICS_PORT) : undefined;
const METRICS_HOST = process.env.METRICS_HOST || '0.0.0.0';

const app = createApp({
  metricsEnabled: METRICS_ENABLED,
  metricsPath: METRICS_PATH,
  mountMetricsOnApp: !(METRICS_PORT && Number.isInteger(METRICS_PORT) && METRICS_PORT > 0),
});

const start = async () => {
  await connectDB();

  let metricsServer: Server | undefined;
  if (METRICS_ENABLED && METRICS_PORT && Number.isInteger(METRICS_PORT) && METRICS_PORT > 0) {
    const metricsApp = createMetricsApp({ metricsPath: METRICS_PATH });
    metricsServer = metricsApp.listen(METRICS_PORT, METRICS_HOST, () => {
      logger.info(
        {
          event: 'metrics.server_started',
          host: METRICS_HOST,
          port: METRICS_PORT,
          path: METRICS_PATH,
        },
        'Internal metrics listener started',
      );
    });
  }

  const server = app.listen(PORT, () => {
    logger.info(
      {
        event: 'server.started',
        port: PORT,
        metricsEnabled: METRICS_ENABLED,
        metricsPath: METRICS_ENABLED ? METRICS_PATH : undefined,
      },
      'Server started',
    );
  });

  process.on('unhandledRejection', (err: unknown) => {
    logger.fatal(
      {
        event: 'process.unhandled_rejection',
        err: sanitizeError(err, { includeStack: true }),
      },
      'Unhandled promise rejection, shutting down',
    );
    Sentry.captureException(err);
    const closePromise = new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    const metricsClosePromise = metricsServer
      ? new Promise<void>((resolve) => {
          metricsServer.close(() => resolve());
        })
      : Promise.resolve();

    Promise.all([closePromise, metricsClosePromise]).finally(() => process.exit(1));
  });

  const shutdown = (signal: string) => {
    logger.info({ event: 'server.shutdown', signal }, 'Shutting down gracefully');
    server.close(async () => {
      if (metricsServer) {
        await new Promise<void>((resolve) => {
          metricsServer.close(() => resolve());
        });
      }
      await mongoose.disconnect();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

start();
