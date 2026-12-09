import './instrument.js';
import { fileURLToPath } from 'url';
import path from 'path';
import { config as dotenvConfig } from 'dotenv';
import * as Sentry from '@sentry/node';

// Resolve __dirname first so dotenv gets the explicit path to server/.env
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenvConfig({ path: path.join(__dirname, '../.env') });

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import tagRoutes from './routes/tagRoutes.js';
import focusRoutes from './routes/focusRoutes.js';
import subscriptionRoutes from './routes/subscriptionRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  console.error(err.name, err.message, err.stack);
  Sentry.captureException(err);
  process.exit(1);
});

// Fail fast if required environment variables are missing
const REQUIRED_ENV = ['JWT_SECRET', 'MONGODB_URI'] as const;
for (const key of REQUIRED_ENV) {
  if (!process.env[key]) {
    console.error(`❌ Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const app = express();
const PORT = process.env.PORT || 5000;

// Required so express-rate-limit uses the real client IP behind nginx
app.set('trust proxy', 1);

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

// Serve React frontend
const isProduction =
  __dirname.includes('dist') || __dirname.includes('app.asar');
const clientDistPath = isProduction
  ? path.join(__dirname, '../public')
  : path.join(__dirname, '../../client/dist');

app.use(express.static(clientDistPath));

app.get(/(.*)/, (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(clientDistPath, 'index.html'));
});

// TEMPORARY — remove after confirming errors reach GlitchTip
app.get('/api/debug-sentry', () => { throw new Error('GlitchTip test error — backend'); });

// Only catch unmatched /api routes — the SPA catch-all above handles everything else
app.use('/api', notFound);
Sentry.setupExpressErrorHandler(app);
app.use(errorHandler);

const start = async () => {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });

  process.on('unhandledRejection', (err: Error) => {
    console.error('UNHANDLED REJECTION! 💥 Shutting down...');
    console.error(err.name, err.message);
    Sentry.captureException(err);
    server.close(() => process.exit(1));
  });

  const shutdown = () => {
    console.log('👋 Shutting down gracefully...');
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
};

start();
