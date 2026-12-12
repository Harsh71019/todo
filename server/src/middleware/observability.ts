import type { Request, Response, NextFunction } from 'express';
import type { Logger } from 'pino';
import type { AppMetrics } from '../lib/metrics.js';
import type { SanitizedError } from '../lib/redaction.js';

declare module 'express-serve-static-core' {
  interface Locals {
    requestLoggerAttached?: boolean;
    loggedError?: SanitizedError;
  }
}

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']);

export function normalizeHttpMethod(method: string | undefined): string {
  const upper = (method || 'OTHER').toUpperCase();
  return ALLOWED_METHODS.has(upper) ? upper : 'OTHER';
}

export function getRouteTemplate(req: Request, statusCode?: number): string {
  const routePath: unknown = req.route?.path;
  const baseUrl = req.baseUrl || '';

  if (typeof routePath === 'string') {
    if (routePath === '/') {
      return baseUrl || '/';
    }
    return `${baseUrl}${routePath}`;
  }

  if (Array.isArray(routePath) && typeof routePath[0] === 'string') {
    const first = routePath[0];
    return first === '/' ? baseUrl || '/' : `${baseUrl}${first}`;
  }

  if (routePath instanceof RegExp) {
    if (statusCode === 404 || req.path.startsWith('/api')) {
      return 'unmatched';
    }
    return baseUrl ? `${baseUrl}/*` : '/*';
  }

  if (statusCode === 429) {
    return 'rate_limited';
  }

  if (statusCode !== undefined && statusCode < 400 && !req.path.startsWith('/api')) {
    return '/static';
  }

  return 'unmatched';
}

export interface RequestObservabilityOptions {
  logger: Logger;
  metrics: AppMetrics;
  metricsPath?: string;
}

export function requestObservabilityMiddleware(options: RequestObservabilityOptions) {
  const { logger, metrics, metricsPath = '/internal/metrics' } = options;

  return (req: Request, res: Response, next: NextFunction): void => {
    res.locals.requestLoggerAttached = true;
    const startNs = process.hrtime.bigint();
    let completed = false;

    const finalize = (aborted: boolean) => {
      if (completed) return;
      completed = true;

      const elapsedNs = process.hrtime.bigint() - startNs;
      const durationSeconds = Number(elapsedNs) / 1e9;
      const durationMs = Number((Number(elapsedNs) / 1e6).toFixed(2));
      const status = aborted && !res.writableEnded ? 499 : res.statusCode;
      const method = normalizeHttpMethod(req.method);
      const route = getRouteTemplate(req, status);
      const isMetricsScrape = req.path === metricsPath;
      const isHealthCheck = req.path === '/api/health';

      if (!isMetricsScrape) {
        const labels = {
          method,
          route,
          status: String(status),
        };
        metrics.httpRequestsTotal.inc(labels);
        metrics.httpRequestDurationSeconds.observe(labels, durationSeconds);
      }

      const logPayload: Record<string, unknown> = {
        event: 'http.request.completed',
        method,
        route,
        status,
        durationMs,
        requestId: req.requestId,
      };

      if (aborted && !res.writableEnded) {
        logPayload.aborted = true;
      }

      if (res.locals.loggedError) {
        logPayload.err = res.locals.loggedError;
      }

      if ((isHealthCheck || isMetricsScrape) && status < 400) {
        logger.debug(logPayload, 'Routine health or scrape request');
        return;
      }

      if (status >= 500) {
        logger.error(logPayload, 'HTTP request failed');
      } else if (status >= 400) {
        logger.warn(logPayload, 'HTTP request completed with client error');
      } else {
        logger.info(logPayload, 'HTTP request completed');
      }
    };

    res.on('finish', () => finalize(false));
    res.on('close', () => {
      if (!res.writableEnded) {
        finalize(true);
      }
    });

    next();
  };
}
