import pino, { type DestinationStream, type Logger, type LoggerOptions } from 'pino';
import type { Request, Response } from 'express';
import { REDACTED, redactString, redactValue, sanitizeError, stripQueryString } from './redaction.js';

export interface CreateLoggerOptions {
  service?: string;
  level?: string;
  stream?: DestinationStream;
}

const PINO_REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-api-key"]',
  'req.headers["x-auth-token"]',
  'req.headers["x-metrics-token"]',
  'req.body',
  'res.body',
  'res.headers["set-cookie"]',
  'body',
  'password',
  'token',
  'secret',
  'authorization',
  'cookie',
  'email',
  '*.password',
  '*.token',
  '*.secret',
  '*.authorization',
  '*.cookie',
  '*.email',
  '*.body',
];

export function createLogger(options: CreateLoggerOptions = {}): Logger {
  const service = options.service ?? process.env.SERVICE_NAME ?? 'todo-api';
  const level =
    options.level ??
    process.env.LOG_LEVEL ??
    (process.env.NODE_ENV === 'test' ? 'silent' : 'info');

  const pinoOptions: LoggerOptions = {
    level,
    base: { service },
    messageKey: 'message',
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: {
      paths: PINO_REDACT_PATHS,
      censor: REDACTED,
    },
    formatters: {
      level(label) {
        return { level: label };
      },
      log(obj) {
        return redactValue(obj) as Record<string, unknown>;
      },
    },
    hooks: {
      logMethod(inputArgs, method) {
        const sanitizedArgs = inputArgs.map((arg) =>
          typeof arg === 'string' ? redactString(arg) : arg,
        ) as Parameters<typeof method>;
        return method.apply(this, sanitizedArgs);
      },
    },
    serializers: {
      err(err: unknown) {
        return sanitizeError(err, { includeStack: true });
      },
      req(req: Request) {
        return {
          method: req.method,
          path: stripQueryString(req.originalUrl || req.url || ''),
          requestId: req.requestId,
        };
      },
      res(res: Response) {
        return {
          status: res.statusCode,
        };
      },
    },
  };

  return options.stream ? pino(pinoOptions, options.stream) : pino(pinoOptions);
}

export const logger: Logger = createLogger();
