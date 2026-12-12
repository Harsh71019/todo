import { Request, Response, NextFunction } from 'express';
import * as Sentry from '@sentry/node';
import type { Logger } from 'pino';
import { logger as defaultLogger } from '../lib/logger.js';
import { sanitizeError, stripQueryString } from '../lib/redaction.js';

export interface AppError extends Error {
  statusCode?: number;
  code?: number;
  path?: string;
  value?: unknown;
}

export function createErrorHandler(logger: Logger = defaultLogger) {
  return (
    err: AppError,
    req: Request,
    res: Response,
    _next: NextFunction,
  ): void => {
    // Invalid MongoDB ObjectId
    if (err.name === 'CastError') {
      res.locals.loggedError = sanitizeError(err, { includeStack: false });
      res.status(400).json({ success: false, error: 'Invalid ID format' });
      return;
    }

    // Mongoose schema validation failure
    if (err.name === 'ValidationError') {
      res.locals.loggedError = sanitizeError(err, { includeStack: false });
      res.status(400).json({ success: false, error: err.message });
      return;
    }

    // MongoDB duplicate key (e.g. unique index violation)
    if (err.code === 11000) {
      res.locals.loggedError = sanitizeError(err, { includeStack: false });
      res.status(409).json({ success: false, error: 'Duplicate value — resource already exists' });
      return;
    }

    const statusCode = err.statusCode || 500;
    const message = statusCode === 500 ? 'Internal Server Error' : err.message;
    const sanitizedErr = sanitizeError(err, { includeStack: statusCode >= 500 });
    res.locals.loggedError = sanitizedErr;

    if (statusCode >= 500) {
      Sentry.withScope((scope) => {
        if (req.requestId) {
          scope.setTag('requestId', req.requestId);
        }
        Sentry.captureException(err);
      });
    }

    if (!res.locals.requestLoggerAttached) {
      const logPayload = {
        event: 'http.request.error',
        requestId: req.requestId,
        status: statusCode,
        err: sanitizedErr,
      };
      if (statusCode >= 500) {
        logger.error(logPayload, 'Unhandled request error');
      } else {
        logger.warn(logPayload, 'Request client error');
      }
    }

    res.status(statusCode).json({
      success: false,
      error: message,
      ...(process.env.NODE_ENV === 'development' && statusCode === 500 && { stack: err.stack }),
    });
  };
}

export const errorHandler = createErrorHandler(defaultLogger);

export const notFound = (req: Request, _res: Response, next: NextFunction): void => {
  const safePath = stripQueryString(req.originalUrl || req.path || '');
  const error: AppError = new Error(`Not Found - ${safePath}`);
  error.statusCode = 404;
  next(error);
};
