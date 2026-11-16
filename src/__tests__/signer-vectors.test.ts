import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GaianClient } from '../client';
import vectors from './fixtures/signature-vectors.json';
import { mockFetch, mockOk, getHeaders } from './helpers';

interface Vector {
  name: string;
  method: 'GET' | 'POST' | 'PATCH';
  path: string;
  query: string;
  body: Record<string, unknown> | null;
  signature: string;
}

beforeEach(() => {
  mockFetch.mockReset();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Number(vectors.timestamp) * 1000);
});

afterEach(() => {
  vi.useRealTimers();
});

function clientFor(): GaianClient {
  return new GaianClient({
    apiKey: vectors.apiKey,
    secretKey: vectors.secretKey,
    baseUrl: 'https://gw.test',
    fetch: mockFetch as unknown as typeof fetch,
  });
}

describe('signer vectors', () => {
  it.each(vectors.requests as Vector[])('signs $name exactly as the gateway does', async (v) => {
    mockOk({ requestId: 'r1', data: null });

    const endpoint = v.path
      .split('/')
      .map((s) => encodeURIComponent(s))
      .join('/');
    const params =
      v.method === 'GET'
        ? v.query
          ? Object.fromEntries(new URLSearchParams(v.query))
          : undefined
        : (v.body ?? undefined);

    await clientFor().execute({ method: v.method, endpoint, ...(params ? { params } : {}) });

    const headers = getHeaders();
    expect(headers['X-GAIAN-SIGNATURE']).toBe(v.signature);
    expect(headers['X-GAIAN-TIMESTAMP']).toBe(vectors.timestamp);
    expect(headers['X-GAIAN-KEY']).toBe(vectors.apiKey);
  });
});
