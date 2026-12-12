import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

export const REQUEST_ID_HEADER = 'x-request-id';
const VALID_REQUEST_ID_RE = /^[A-Za-z0-9._-]{1,128}$/;

export function resolveRequestId(rawHeader: string | string[] | undefined): string {
  if (typeof rawHeader === 'string') {
    const trimmed = rawHeader.trim();
    if (VALID_REQUEST_ID_RE.test(trimmed)) {
      return trimmed;
    }
  }
  return crypto.randomUUID();
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const requestId = resolveRequestId(req.headers[REQUEST_ID_HEADER]);
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}
