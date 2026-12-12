import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Writable } from 'node:stream';
import type { AddressInfo } from 'node:net';
import express from 'express';
import jwt from 'jsonwebtoken';

import { createLogger } from '../src/lib/logger.js';
import { createMetrics } from '../src/lib/metrics.js';
import { REDACTED, redactString, redactValue, sanitizeError, stripQueryString } from '../src/lib/redaction.js';
import { createApp, createMetricsApp } from '../src/app.js';
import { createErrorHandler } from '../src/middleware/errorHandler.js';

function createMemoryLogSink() {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      const text = chunk.toString('utf8');
      for (const line of text.split('\n')) {
        if (line.trim()) lines.push(line);
      }
      callback();
    },
  });

  return {
    stream,
    lines,
    entries(): Array<Record<string, unknown>> {
      return lines.map((line) => JSON.parse(line) as Record<string, unknown>);
    },
  };
}

async function withServer(
  app: express.Express,
  fn: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
}

describe('Redaction & sanitization', () => {
  it('strips query strings and redacts sensitive fields, bodies, and secrets in strings and errors', () => {
    assert.equal(stripQueryString('/api/tasks?token=secret123&search=abc#frag'), '/api/tasks');

    const rawText =
      'Failed Bearer super.secret.token mongodb+srv://admin:s3cr3tPass@cluster.mongodb.net/todo?retryWrites=true email=alice@example.com password=hunter2 url=/api/auth/login?code=xyz';
    const cleaned = redactString(rawText);
    assert.equal(cleaned.includes('super.secret.token'), false);
    assert.equal(cleaned.includes('s3cr3tPass'), false);
    assert.equal(cleaned.includes('alice@example.com'), false);
    assert.equal(cleaned.includes('hunter2'), false);
    assert.equal(cleaned.includes('code=xyz'), false);
    assert.match(cleaned, /Bearer \[REDACTED\]/);
    assert.match(cleaned, /mongodb\+srv:\/\/\[REDACTED\]@/);

    const redactedObj = redactValue({
      authorization: 'Bearer abc',
      cookie: 'auth_token=jwt123',
      token: 'tok-1',
      sessionId: 'sess-1',
      password: 'my-password',
      amount: 499,
      email: 'alice@example.com',
      body: { title: 'private task', secret: 'xyz' },
      responseBody: { ok: true },
      originalUrl: '/api/tasks?token=abc',
      safeField: 'hello',
    }) as Record<string, unknown>;

    assert.equal(redactedObj.authorization, REDACTED);
    assert.equal(redactedObj.cookie, REDACTED);
    assert.equal(redactedObj.token, REDACTED);
    assert.equal(redactedObj.sessionId, REDACTED);
    assert.equal(redactedObj.password, REDACTED);
    assert.equal(redactedObj.amount, REDACTED);
    assert.equal(redactedObj.email, REDACTED);
    assert.equal(redactedObj.body, REDACTED);
    assert.equal(redactedObj.responseBody, REDACTED);
    assert.equal(redactedObj.originalUrl, '/api/tasks');
    assert.equal(redactedObj.safeField, 'hello');

    const leakyErr = Object.assign(
      new Error('DB failed at mongodb+srv://user:pw123@host/db with token=abc123'),
      {
        statusCode: 500,
        config: { headers: { Authorization: 'Bearer topsecret' } },
        keyValue: { email: 'alice@example.com' },
      },
    );
    const sanitizedErr = sanitizeError(leakyErr, { includeStack: true });
    assert.equal(sanitizedErr.message.includes('pw123'), false);
    assert.equal(sanitizedErr.message.includes('abc123'), false);
    assert.equal('config' in sanitizedErr, false);
    assert.equal('keyValue' in sanitizedErr, false);
  });

  it('emits single-line JSON logs with service/level and redacts nested log payloads', () => {
    const sink = createMemoryLogSink();
    const logger = createLogger({ stream: sink.stream, level: 'info', service: 'todo-api' });

    logger.info(
      {
        event: 'test.redaction',
        req: {
          method: 'POST',
          originalUrl: '/api/auth/login?next=/dashboard&secret=123',
          headers: { authorization: 'Bearer secret', cookie: 'auth_token=abc' },
          body: { email: 'alice@example.com', password: 'secret' },
        },
        token: 'raw-token',
      },
      'Processed /api/auth/login?token=abc for alice@example.com',
    );

    assert.equal(sink.lines.length, 1);
    const parsed = sink.entries()[0];
    assert.equal(parsed.service, 'todo-api');
    assert.equal(parsed.level, 'info');
    assert.equal(parsed.event, 'test.redaction');
    assert.equal(parsed.token, REDACTED);

    const rawLine = sink.lines[0];
    assert.equal(rawLine.includes('secret=123'), false);
    assert.equal(rawLine.includes('token=abc'), false);
    assert.equal(rawLine.includes('alice@example.com'), false);
    assert.equal(rawLine.includes('raw-token'), false);
    assert.equal(rawLine.includes('auth_token=abc'), false);
  });
});

describe('Request ID propagation, logging, and error handling', () => {
  it('preserves /api/health behavior, propagates valid requestId, and quiets routine health logs', async () => {
    const sink = createMemoryLogSink();
    const logger = createLogger({ stream: sink.stream, level: 'info', service: 'todo-api' });
    const metrics = createMetrics({ collectDefault: false });
    const app = createApp({ logger, metrics, metricsAuthToken: '' });

    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { 'X-Request-Id': 'req-valid_123.abc' },
      });
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('x-request-id'), 'req-valid_123.abc');
      const body = (await res.json()) as { status: string; timestamp: string };
      assert.equal(body.status, 'ok');
      assert.equal(typeof body.timestamp, 'string');
    });

    // Routine 200 health checks are quiet at info level
    assert.equal(sink.lines.length, 0);
  });

  it('replaces invalid requestId with a generated UUID and emits one sanitized completion log on 404 and 500', async () => {
    const sink = createMemoryLogSink();
    const logger = createLogger({ stream: sink.stream, level: 'info', service: 'todo-api' });
    const metrics = createMetrics({ collectDefault: false });

    const app = createApp({
      logger,
      metrics,
      configureExtraRoutes: (expressApp) => {
        expressApp.get('/api/test-items/:id', (req, _res, next) => {
          if (req.params.id === 'boom') {
            next(new Error('Upstream failed Bearer my-secret-token for alice@example.com'));
            return;
          }
          if (req.params.id === 'cast') {
            const err = new Error('Cast failed') as Error & { name: string };
            err.name = 'CastError';
            next(err);
            return;
          }
          if (req.params.id === 'dup') {
            const err = Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
            next(err);
            return;
          }
          _res.json({ ok: true });
        });
      },
    });

    await withServer(app, async (baseUrl) => {
      // 1. Invalid request ID + 404 with query string
      const res404 = await fetch(`${baseUrl}/api/does-not-exist?token=leak123&email=bob@example.com`, {
        headers: { 'X-Request-Id': 'bad id with spaces' },
      });
      assert.equal(res404.status, 404);
      const generatedId = res404.headers.get('x-request-id');
      assert.ok(generatedId);
      assert.match(
        generatedId,
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
      const body404 = (await res404.json()) as { success: boolean; error: string };
      assert.equal(body404.success, false);
      assert.equal(body404.error, 'Not Found - /api/does-not-exist');

      // 2. Valid request ID + 500 error with secrets in Error
      const res500 = await fetch(`${baseUrl}/api/test-items/boom`, {
        headers: { 'X-Request-Id': 'trace-500-abc' },
      });
      assert.equal(res500.status, 500);
      assert.equal(res500.headers.get('x-request-id'), 'trace-500-abc');
      const body500 = (await res500.json()) as { success: boolean; error: string };
      assert.equal(body500.error, 'Internal Server Error');

      // 3. CastError -> 400
      const resCast = await fetch(`${baseUrl}/api/test-items/cast`, {
        headers: { 'X-Request-Id': 'trace-cast-400' },
      });
      assert.equal(resCast.status, 400);

      // 4. Duplicate key -> 409
      const resDup = await fetch(`${baseUrl}/api/test-items/dup`, {
        headers: { 'X-Request-Id': 'trace-dup-409' },
      });
      assert.equal(resDup.status, 409);
    });

    const entries = sink.entries();
    assert.equal(entries.length, 4, 'Exactly one completion event per request');

    const log404 = entries[0];
    assert.equal(log404.event, 'http.request.completed');
    assert.equal(log404.level, 'warn');
    assert.equal(log404.method, 'GET');
    assert.equal(log404.route, 'unmatched');
    assert.equal(log404.status, 404);
    assert.equal(typeof log404.durationMs, 'number');
    assert.equal(sink.lines[0].includes('leak123'), false);
    assert.equal(sink.lines[0].includes('bob@example.com'), false);

    const log500 = entries[1];
    assert.equal(log500.event, 'http.request.completed');
    assert.equal(log500.level, 'error');
    assert.equal(log500.method, 'GET');
    assert.equal(log500.route, '/api/test-items/:id');
    assert.equal(log500.status, 500);
    assert.equal(log500.requestId, 'trace-500-abc');
    assert.equal(sink.lines[1].includes('my-secret-token'), false);
    assert.equal(sink.lines[1].includes('alice@example.com'), false);

    assert.equal(entries[2].status, 400);
    assert.equal(entries[3].status, 409);
  });

  it('logs safely when errorHandler is invoked standalone without request middleware', () => {
    const sink = createMemoryLogSink();
    const logger = createLogger({ stream: sink.stream, level: 'info', service: 'todo-api' });
    const handler = createErrorHandler(logger);

    const req = { requestId: 'standalone-1' } as express.Request;
    let statusSent = 0;
    let bodySent: unknown;
    const res = {
      locals: {},
      status(code: number) {
        statusSent = code;
        return this;
      },
      json(payload: unknown) {
        bodySent = payload;
        return this;
      },
    } as unknown as express.Response;

    handler(
      new Error('Failed with password=topsecret'),
      req,
      res,
      () => undefined,
    );

    assert.equal(statusSent, 500);
    assert.deepEqual(bodySent, { success: false, error: 'Internal Server Error' });
    assert.equal(sink.lines.length, 1);
    assert.equal(sink.lines[0].includes('topsecret'), false);
    assert.equal(sink.entries()[0].requestId, 'standalone-1');
  });
});

describe('Prometheus metrics & scrape protection', () => {
  it('exports process and bounded HTTP request metrics without IDs and enforces dedicated scraper secret', async () => {
    const sink = createMemoryLogSink();
    const logger = createLogger({ stream: sink.stream, level: 'info', service: 'todo-api' });
    const metrics = createMetrics({ collectDefault: true });
    const scraperSecret = 'scraper-secret-value-xyz';

    const app = createApp({
      logger,
      metrics,
      metricsPath: '/internal/metrics',
      metricsAuthToken: scraperSecret,
      mountMetricsOnApp: true,
      configureExtraRoutes: (expressApp) => {
        expressApp.get('/api/items/:id', (_req, res) => {
          res.json({ ok: true });
        });
      },
    });

    await withServer(app, async (baseUrl) => {
      // Generate sample traffic
      const itemRes = await fetch(`${baseUrl}/api/items/task-999?secret=q`, {
        headers: { 'X-Request-Id': 'req-metric-check' },
      });
      assert.equal(itemRes.status, 200);

      const healthRes = await fetch(`${baseUrl}/api/health`);
      assert.equal(healthRes.status, 200);

      // Anonymous scrape rejected
      const anonRes = await fetch(`${baseUrl}/internal/metrics`);
      assert.equal(anonRes.status, 401);

      // Human JWT cookie & human JWT bearer rejected
      const humanJwt = jwt.sign({ userId: 'user-123' }, 'human-jwt-secret');
      const cookieRes = await fetch(`${baseUrl}/internal/metrics`, {
        headers: { Cookie: `auth_token=${humanJwt}` },
      });
      assert.equal(cookieRes.status, 401);

      const humanBearerRes = await fetch(`${baseUrl}/internal/metrics`, {
        headers: { Authorization: `Bearer ${humanJwt}` },
      });
      assert.equal(humanBearerRes.status, 401);

      // Dedicated scraper Bearer secret accepted
      const scrapeRes = await fetch(`${baseUrl}/internal/metrics`, {
        headers: { Authorization: `Bearer ${scraperSecret}` },
      });
      assert.equal(scrapeRes.status, 200);
      const metricsText = await scrapeRes.text();

      assert.match(metricsText, /process_cpu_seconds_total|process_cpu_user_seconds_total/);
      assert.match(metricsText, /process_resident_memory_bytes/);
      assert.match(metricsText, /nodejs_version_info/);
      assert.match(
        metricsText,
        /http_requests_total\{method="GET",route="\/api\/items\/:id",status="200"\}\s+1/,
      );
      assert.match(
        metricsText,
        /http_requests_total\{method="GET",route="\/api\/health",status="200"\}\s+1/,
      );
      assert.match(
        metricsText,
        /http_request_duration_seconds_bucket\{[^}]*method="GET",route="\/api\/items\/:id",status="200"[^}]*\}/,
      );

      // Ensure no request IDs, item IDs, or query strings leak into metric labels
      assert.equal(metricsText.includes('task-999'), false);
      assert.equal(metricsText.includes('req-metric-check'), false);
      assert.equal(metricsText.includes('secret=q'), false);
      assert.equal(metricsText.includes('user-123'), false);

      // Dedicated X-Metrics-Token header also works
      const headerScrapeRes = await fetch(`${baseUrl}/internal/metrics`, {
        headers: { 'X-Metrics-Token': scraperSecret },
      });
      assert.equal(headerScrapeRes.status, 200);
    });

    // Only the item request + 3 failed 401 scrapes should log at >= info; the 200 scrapes and 200 health stay quiet
    const entries = sink.entries();
    const routesLogged = entries.map((e) => `${e.status}:${e.route}`);
    assert.deepEqual(routesLogged, [
      '200:/api/items/:id',
      '401:/internal/metrics',
      '401:/internal/metrics',
      '401:/internal/metrics',
    ]);
  });

  it('supports dedicated internal metrics listener app when METRICS_PORT is used', async () => {
    const metrics = createMetrics({ collectDefault: true });
    const metricsApp = createMetricsApp({
      metrics,
      metricsPath: '/internal/metrics',
      metricsAuthToken: 'dedicated-secret',
    });

    await withServer(metricsApp, async (baseUrl) => {
      const unauth = await fetch(`${baseUrl}/internal/metrics`);
      assert.equal(unauth.status, 401);

      const ok = await fetch(`${baseUrl}/internal/metrics`, {
        headers: { Authorization: 'Bearer dedicated-secret' },
      });
      assert.equal(ok.status, 200);
      const text = await ok.text();
      assert.match(text, /# TYPE http_requests_total counter/);

      const notFoundRes = await fetch(`${baseUrl}/api/health`);
      assert.equal(notFoundRes.status, 404);
    });
  });
});
