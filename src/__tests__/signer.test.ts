import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildHeaders, canonicalBody, canonicalPath, sign } from '../signer';

function expectedSign(secretKey: string, message: string): string {
  return createHmac('sha256', secretKey)
    .update(message)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

describe('sign', () => {
  it('matches a manually computed HMAC-SHA256, base64url with padding kept', () => {
    const secretKey = 'test-secret';
    const method = 'GET';
    const path = 'some/path';
    const query = 'query=1';
    const bodyString = '{}';
    const timestamp = '1700000000';

    const got = sign({ apiKey: '', secretKey, method, path, query, bodyString, timestamp });
    const want = expectedSign(secretKey, '' + method + path + query + bodyString + timestamp);

    expect(got).toBe(want);
    expect(got).not.toMatch(/[+/]/);
  });

  it('is deterministic', () => {
    const params = { apiKey: 'k', secretKey: 'secret', method: 'GET', path: '/p', query: '', bodyString: '', timestamp: 't' };
    expect(sign(params)).toBe(sign(params));
  });

  it('produces different signatures for different inputs', () => {
    const base = { apiKey: 'k', secretKey: 'secret', method: 'GET', path: '/p', query: '', bodyString: '', timestamp: 't' };
    expect(sign({ ...base, bodyString: 'a' })).not.toBe(sign({ ...base, bodyString: 'b' }));
    expect(sign({ ...base, secretKey: 'different-secret' })).not.toBe(sign(base));
  });
});

describe('canonicalBody', () => {
  it('returns "" for undefined body', () => {
    expect(canonicalBody(undefined)).toBe('');
  });

  it('returns "" for an empty object', () => {
    expect(canonicalBody({})).toBe('');
  });

  it('sorts top-level keys alphabetically and serializes compactly', () => {
    expect(canonicalBody({ z: 1, a: 2, m: 3 })).toBe('{"a":2,"m":3,"z":1}');
  });

  it('produces identical output regardless of input key order', () => {
    expect(canonicalBody({ z: 1, a: 2, m: 3 })).toBe(canonicalBody({ m: 3, z: 1, a: 2 }));
  });

  it('omits keys with undefined values (mirrors omitempty)', () => {
    expect(canonicalBody({ a: 1, b: undefined })).toBe('{"a":1}');
  });
});

describe('canonicalBody matches Go json.Marshal of a map', () => {
  it('sorts keys at every depth, inside arrays too', () => {
    expect(canonicalBody({ b: { z: 1, a: [{ y: 1, x: 2 }] }, a: 1 })).toBe('{"a":1,"b":{"a":[{"x":2,"y":1}],"z":1}}');
  });

  it('orders integer-like keys as strings, not numerically', () => {
    expect(canonicalBody({ b: 1, '10': 2, '2': 3 })).toBe('{"10":2,"2":3,"b":1}');
  });

  it('escapes < > & and the line separators', () => {
    const lineSeparators = String.fromCharCode(0x2028) + String.fromCharCode(0x2029);
    expect(canonicalBody({ a: '<&>' + lineSeparators })).toBe('{"a":"\\u003c\\u0026\\u003e\\u2028\\u2029"}');
  });

  it('returns "" when every value is undefined', () => {
    expect(canonicalBody({ a: undefined })).toBe('');
  });
});

describe('canonicalPath', () => {
  it('decodes percent-escapes and drops colons', () => {
    expect(canonicalPath('/api/v2/users/wallet/eip155%3A1%3Aa%20b%2Fc')).toBe('/api/v2/users/wallet/eip1551a b/c');
  });
});

describe('buildHeaders', () => {
  it('sets all four signed headers with a reproducible signature', () => {
    const apiKey = 'test-api-key';
    const secretKey = 'test-secret-key';
    const body = { quoteId: 'quote_123' };
    const bodyString = canonicalBody(body);

    const headers = buildHeaders(apiKey, secretKey, { method: 'POST', path: '/api/v2/orders', query: '', bodyString });

    expect(headers['X-GAIAN-KEY']).toBe(apiKey);
    expect(headers['X-GAIAN-SIGNATURE']).not.toBe('');
    expect(headers['X-GAIAN-TIMESTAMP']).not.toBe('');
    expect(headers['X-REQUEST-ID']).toMatch(/^[0-9a-f-]{36}$/i);

    const message = apiKey + 'POST' + '/api/v2/orders' + '' + bodyString + headers['X-GAIAN-TIMESTAMP'];
    expect(headers['X-GAIAN-SIGNATURE']).toBe(expectedSign(secretKey, message));
  });

  it('signs an empty body as "" for a GET with no params', () => {
    const headers = buildHeaders('key', 'secret', { method: 'GET', path: '/api/v2/orders/ord_1', query: '', bodyString: '' });
    const message = 'key' + 'GET' + '/api/v2/orders/ord_1' + '' + '' + headers['X-GAIAN-TIMESTAMP'];
    expect(headers['X-GAIAN-SIGNATURE']).toBe(expectedSign('secret', message));
  });

  it('includes the query string in the signed message', () => {
    const noQuery = buildHeaders('key', 'secret', { method: 'GET', path: '/api/v2/users/wallet/0xabc', query: '', bodyString: '' });
    const withQuery = buildHeaders('key', 'secret', { method: 'GET', path: '/api/v2/users/wallet/0xabc', query: 'page=2', bodyString: '' });

    expect(noQuery['X-GAIAN-SIGNATURE']).not.toBe(withQuery['X-GAIAN-SIGNATURE']);
  });
});
