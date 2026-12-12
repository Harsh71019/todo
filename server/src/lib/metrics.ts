import { Counter, Histogram, Registry, collectDefaultMetrics } from 'prom-client';

export type HttpMetricLabels = 'method' | 'route' | 'status';

export interface AppMetrics {
  register: Registry;
  httpRequestsTotal: Counter<HttpMetricLabels>;
  httpRequestDurationSeconds: Histogram<HttpMetricLabels>;
}

export function createMetrics(options: { collectDefault?: boolean } = {}): AppMetrics {
  const register = new Registry();

  if (options.collectDefault !== false) {
    collectDefaultMetrics({ register });
  }

  const httpRequestsTotal = new Counter<HttpMetricLabels>({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status'],
    registers: [register],
  });

  const httpRequestDurationSeconds = new Histogram<HttpMetricLabels>({
    name: 'http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    registers: [register],
  });

  return {
    register,
    httpRequestsTotal,
    httpRequestDurationSeconds,
  };
}

export const metrics: AppMetrics = createMetrics();
