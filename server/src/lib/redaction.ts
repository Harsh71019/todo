export const REDACTED = '[REDACTED]';

const NORMALIZED_SENSITIVE_KEYS = new Set([
  // Auth, secrets, tokens, sessions
  'authorization',
  'proxyauthorization',
  'cookie',
  'cookies',
  'setcookie',
  'token',
  'authtoken',
  'accesstoken',
  'refreshtoken',
  'idtoken',
  'bearer',
  'jwt',
  'session',
  'sessionid',
  'sid',
  'csrf',
  'csrftoken',
  'xsrf',
  'xsrftoken',
  'password',
  'passwd',
  'pwd',
  'secret',
  'jwtsecret',
  'metricsauthtoken',
  'metricstoken',
  'sentrydsn',
  'apikey',
  'xapikey',
  'xauthtoken',
  'xmetricstoken',
  'privatekey',
  'clientsecret',
  'credential',
  'credentials',
  'mongodb_uri',
  'mongodburi',

  // Request / response bodies
  'body',
  'reqbody',
  'resbody',
  'requestbody',
  'responsebody',
  'rawbody',

  // Personal & financial data
  'email',
  'phone',
  'phonenumber',
  'mobile',
  'address',
  'street',
  'ssn',
  'dob',
  'dateofbirth',
  'passport',
  'creditcard',
  'cardnumber',
  'cvv',
  'cvc',
  'iban',
  'routingnumber',
  'accountnumber',
  'bankaccount',
  'salary',
  'amount',
  'price',
  'cost',
  'billing',
  'payment',
  'keyvalue',
]);

const SENSITIVE_KEY_SUBSTRINGS = [
  'password',
  'passwd',
  'secret',
  'token',
  'cookie',
  'authorization',
  'sessionid',
  'apikey',
  'privatekey',
  'credential',
  'creditcard',
  'cardnumber',
];

const URL_QUERY_KEYS = new Set(['url', 'originalurl', 'rawurl', 'referer', 'referrer']);

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function isSensitiveKey(key: string): boolean {
  const normalized = normalizeKey(key);
  if (NORMALIZED_SENSITIVE_KEYS.has(normalized)) {
    return true;
  }
  return SENSITIVE_KEY_SUBSTRINGS.some((sub) => normalized.includes(sub));
}

export function stripQueryString(url: string): string {
  const qIdx = url.indexOf('?');
  const hashIdx = url.indexOf('#');
  let cutIdx = -1;
  if (qIdx !== -1 && hashIdx !== -1) {
    cutIdx = Math.min(qIdx, hashIdx);
  } else if (qIdx !== -1) {
    cutIdx = qIdx;
  } else if (hashIdx !== -1) {
    cutIdx = hashIdx;
  }
  return cutIdx === -1 ? url : url.slice(0, cutIdx);
}

export function redactString(input: string): string {
  let out = input;

  // Redact Bearer / Basic auth headers
  out = out.replace(/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, `$1 ${REDACTED}`);

  // Redact embedded credentials in connection strings or URLs (e.g. mongodb+srv://user:pass@host)
  out = out.replace(/([a-zA-Z][a-zA-Z0-9+.-]*:\/\/)[^/@\s]+:[^/@\s]+@/g, `$1${REDACTED}@`);

  // Redact JWT tokens
  out = out.replace(/\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]+\b/g, '[REDACTED_JWT]');

  // Redact email addresses
  out = out.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_EMAIL]');

  // Redact query strings attached to URLs or paths (preserve normal English '?' followed by space)
  out = out.replace(/((?:https?:\/\/|\/)[A-Za-z0-9._~:/#[\]@!$&'()*+,;=%-]*)\?(?!\[REDACTED\])([^\s"'`<>]+)/g, `$1?${REDACTED}`);

  // Redact inline key=value or key: value secrets
  out = out.replace(
    /\b(password|passwd|pwd|secret|token|auth_token|access_token|refresh_token|authorization|cookie|set-cookie|session_?id|sid|api_?key|jwt|client_secret|private_key|ssn|credit_?card|card_?number|cvv)\b(\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;}\]]+)/gi,
    `$1$2${REDACTED}`,
  );

  return out;
}

export interface SanitizedError {
  name: string;
  message: string;
  statusCode?: number;
  code?: string | number;
  stack?: string;
  cause?: SanitizedError;
}

export function sanitizeError(
  err: unknown,
  options: { includeStack?: boolean; depth?: number } = {},
): SanitizedError {
  const { includeStack = false, depth = 0 } = options;

  if (err instanceof Error) {
    const ext = err as Error & {
      statusCode?: unknown;
      code?: unknown;
      cause?: unknown;
    };
    const sanitized: SanitizedError = {
      name: err.name || 'Error',
      message: redactString(err.message || ''),
    };

    if (typeof ext.statusCode === 'number') {
      sanitized.statusCode = ext.statusCode;
    }
    if (typeof ext.code === 'string' || typeof ext.code === 'number') {
      sanitized.code = typeof ext.code === 'string' ? redactString(ext.code) : ext.code;
    }
    if (includeStack && typeof err.stack === 'string') {
      sanitized.stack = redactString(err.stack);
    }
    if (ext.cause !== undefined && depth < 2) {
      sanitized.cause = sanitizeError(ext.cause, { includeStack: false, depth: depth + 1 });
    }
    return sanitized;
  }

  if (typeof err === 'string') {
    return { name: 'Error', message: redactString(err) };
  }

  if (err && typeof err === 'object') {
    const record = err as Record<string, unknown>;
    const sanitized: SanitizedError = {
      name: typeof record.name === 'string' ? record.name : 'Error',
      message: typeof record.message === 'string' ? redactString(record.message) : 'Unknown error',
    };
    if (typeof record.statusCode === 'number') {
      sanitized.statusCode = record.statusCode;
    }
    if (typeof record.code === 'string' || typeof record.code === 'number') {
      sanitized.code = typeof record.code === 'string' ? redactString(record.code) : record.code;
    }
    if (includeStack && typeof record.stack === 'string') {
      sanitized.stack = redactString(record.stack);
    }
    return sanitized;
  }

  return { name: 'Error', message: 'Unknown error' };
}

export function redactValue(
  value: unknown,
  key?: string,
  seen: WeakSet<object> = new WeakSet(),
  depth = 0,
): unknown {
  if (key && isSensitiveKey(key)) {
    return REDACTED;
  }

  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === 'string') {
    const normalized = key ? normalizeKey(key) : '';
    const cleaned = URL_QUERY_KEYS.has(normalized) ? stripQueryString(value) : value;
    return redactString(cleaned);
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value instanceof Error) {
    return sanitizeError(value, { includeStack: true });
  }

  if (typeof value !== 'object') {
    return String(value);
  }

  if (depth >= 6) {
    return '[Truncated]';
  }

  if (seen.has(value)) {
    return '[Circular]';
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, undefined, seen, depth + 1));
  }

  const out: Record<string, unknown> = {};
  for (const [entryKey, entryValue] of Object.entries(value as Record<string, unknown>)) {
    if (isSensitiveKey(entryKey)) {
      out[entryKey] = REDACTED;
    } else {
      out[entryKey] = redactValue(entryValue, entryKey, seen, depth + 1);
    }
  }
  return out;
}
