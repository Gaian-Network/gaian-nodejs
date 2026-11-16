import { createHmac, randomUUID } from 'node:crypto';

/**
 * Gaian v2 request signing.
 *
 * signingString = apiKey + method + path + query + canonicalBody + timestamp
 * signature      = base64url( HMAC_SHA256(secretKey, signingString) )
 *
 * Details that MUST match the gateway exactly, otherwise verification
 * fails even though the HMAC math is "correct":
 *
 * 1. KEY = the secret used as a raw UTF-8 string — do NOT base64-decode
 *    it, even though it looks like base64.
 * 2. ENCODING = base64url (alphabet `-_`) WITH padding `=` kept.
 * 3. PATH = the percent-decoded path with every `:` removed (see canonicalPath).
 * 4. BODY = the JSON the gateway re-marshals (see canonicalBody); "" for GET.
 */
export interface SignParams {
  apiKey: string;
  secretKey: string;
  method: string;
  path: string;
  query: string;
  bodyString: string;
  timestamp: string;
}

export function sign({ apiKey, secretKey, method, path, query, bodyString, timestamp }: SignParams): string {
  const message = apiKey + method.toUpperCase() + path + query + bodyString + timestamp;

  return createHmac('sha256', secretKey)
    .update(message)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

/**
 * Returns the path string the gateway signs for a percent-encoded
 * request path: decoded, with every `:` removed.
 */
export function canonicalPath(endpoint: string): string {
  return decodeURIComponent(endpoint).replace(/:/g, '');
}

function compareUtf8(a: string, b: string): number {
  return Buffer.compare(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

function marshalSorted(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(marshalSorted).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const members = Object.keys(obj)
      .sort(compareUtf8)
      .map((key) => JSON.stringify(key) + ':' + marshalSorted(obj[key]));
    return '{' + members.join(',') + '}';
  }
  return JSON.stringify(value);
}

function escapeLikeGo(json: string): string {
  return json.replace(/[<>&\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

/**
 * Canonicalizes a request body the way the gateway does before it
 * verifies the signature: keys sorted at every depth, compact JSON,
 * `< > &` and U+2028/U+2029 escaped as `\uXXXX`. Returns "" for no
 * body and for a body with no keys. The result is both signed and sent.
 */
export function canonicalBody(body?: Record<string, unknown>): string {
  if (body === undefined || body === null) return '';

  const plain: unknown = JSON.parse(JSON.stringify(body));
  const json = marshalSorted(plain);
  if (json === '{}') return '';
  return escapeLikeGo(json);
}

export interface SignedHeaders {
  'X-GAIAN-KEY': string;
  'X-GAIAN-SIGNATURE': string;
  'X-GAIAN-TIMESTAMP': string;
  'X-REQUEST-ID': string;
}

export function buildHeaders(
  apiKey: string,
  secretKey: string,
  params: { method: string; path: string; query: string; bodyString: string },
): SignedHeaders {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = sign({ apiKey, secretKey, timestamp, ...params });

  return {
    'X-GAIAN-KEY': apiKey,
    'X-GAIAN-SIGNATURE': signature,
    'X-GAIAN-TIMESTAMP': timestamp,
    'X-REQUEST-ID': randomUUID(),
  };
}
