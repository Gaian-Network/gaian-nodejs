import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildHeaders, canonicalBody, sign } from '../signer';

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
