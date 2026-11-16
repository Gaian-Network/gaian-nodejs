import { createHmac } from 'node:crypto';

export interface GatewayCheck {
  ok: boolean;
  expected: string;
  received: string;
  signedPath: string;
  signedBody: string;
  requestId: string;
  timestamp: string;
}

function goMarshal(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(goMarshal).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return (
      '{' +
      Object.keys(obj)
        .sort()
        .map((k) => goMarshal(k) + ':' + goMarshal(obj[k]))
        .join(',') +
      '}'
    );
  }
  const escaped = new Set(['<', '>', '&', String.fromCharCode(0x2028), String.fromCharCode(0x2029)]);
  return Array.from(JSON.stringify(value))
    .map((c) => (escaped.has(c) ? '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0') : c))
    .join('');
}

/** Gateway-side body normalisation: "" for empty or {}, otherwise parsed and re-marshalled like Go's json.Marshal. */
export function gatewayBody(raw: string): string {
  if (raw === '' || raw === '{}') return '';
  return goMarshal(JSON.parse(raw));
}

/** Recomputes the signature from a raw request the way the gateway does, without using the SDK signer. */
export function gatewayVerify(url: string, init: RequestInit, apiKey: string, secretKey: string): GatewayCheck {
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(init.headers as Record<string, string>)) headers[k.toLowerCase()] = v;

  const u = new URL(url);
  const signedPath = decodeURIComponent(u.pathname).replace(/:/g, '');
  const query = u.search.startsWith('?') ? u.search.slice(1) : '';
  const raw = typeof init.body === 'string' ? init.body : '';
  const signedBody = gatewayBody(raw);
  const timestamp = headers['x-gaian-timestamp'] ?? '';
  const message = apiKey + (init.method ?? 'GET').toUpperCase() + signedPath + query + signedBody + timestamp;
  const expected = createHmac('sha256', secretKey).update(message).digest('base64').replace(/\+/g, '-').replace(/\//g, '_');
  const received = headers['x-gaian-signature'] ?? '';

  return {
    ok: expected === received && headers['x-gaian-key'] === apiKey,
    expected,
    received,
    signedPath,
    signedBody,
    requestId: headers['x-request-id'] ?? '',
    timestamp,
  };
}
