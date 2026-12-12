import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import type { AppMetrics } from '../lib/metrics.js';

export function normalizeMetricsPath(rawPath?: string): string {
  const candidate = (rawPath || '/internal/metrics').trim();
  if (!candidate) return '/internal/metrics';
  return candidate.startsWith('/') ? candidate : `/${candidate}`;
}

function timingSafeTokenEqual(provided: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(provided).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function extractScraperToken(req: Request): string | null {
  const authHeader = req.get('authorization');
  if (authHeader && /^Bearer\s+/i.test(authHeader)) {
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (token) return token;
  }

  const headerToken = req.get('x-metrics-token');
  if (headerToken && headerToken.trim()) {
    return headerToken.trim();
  }

  return null;
}

export interface MetricsHandlerOptions {
  metrics: AppMetrics;
  authToken?: string;
}

export function createMetricsHandler(options: MetricsHandlerOptions) {
  const { metrics, authToken } = options;

  return async (req: Request, res: Response): Promise<void> => {
    if (authToken) {
      const providedToken = extractScraperToken(req);
      if (!providedToken || !timingSafeTokenEqual(providedToken, authToken)) {
        res.setHeader('WWW-Authenticate', 'Bearer');
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
    }

    res.setHeader('Content-Type', metrics.register.contentType);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(await metrics.register.metrics());
  };
}
