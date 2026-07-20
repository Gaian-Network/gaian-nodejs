import { createHmac, randomUUID } from 'node:crypto';

/**
 * Gaian v2 request signing.
 *
 * signingString = apiKey + method + path + query + canonicalBody + timestamp
 * signature      = base64url( HMAC_SHA256(secretKey, signingString) )
 *
 * Two details that MUST match the server (api-key-service) exactly,
 * otherwise verification fails even though the HMAC math is "correct":
 *
 * 1. KEY = the secret used as a raw UTF-8 string — do NOT base64-decode
 *    it, even though it looks like base64.
 * 2. ENCODING = base64url (alphabet `-_`) WITH padding `=` kept. The
 *    server uses Go's base64.URLEncoding and compares the strings
 *    directly. Node's `.digest('base64url')` strips padding, so we go
 *    via `.digest('base64')` and transliterate `+/` -> `-_` while
 *    keeping `=`.
 *
 * This mirrors gaian-go's `signer` subpackage exactly (same message
 * format, same header names). See CanonicalBody below for one
 * deliberate difference: this SDK sends the exact canonical bytes it
 * signs as the wire body, rather than a separately-marshaled body —
 * removing any dependency on the gateway re-canonicalizing the
 * received body identically.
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
 * Canonicalizes a request body for signing: top-level keys sorted
 * alphabetically, compact JSON, empty string for no body / GET with no
 * params. Only top-level keys are sorted (nested object/array values
 * are serialized as-is) — matching gaian-go's signer.buildSortedBody.
 */
export function canonicalBody(body?: Record<string, unknown>): string {
  if (body === undefined || body === null) return '';

  const keys = Object.keys(body).sort();
  if (keys.length === 0) return '';

  const sorted: Record<string, unknown> = {};
  for (const key of keys) sorted[key] = body[key];
  return JSON.stringify(sorted);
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
