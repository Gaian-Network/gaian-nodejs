import { vi } from 'vitest';
import { GaianClient } from '../client';

export const mockFetch = vi.fn();

export function makeClient() {
  return new GaianClient({
    apiKey: 'test-api-key',
    secretKey: 'test-secret-key',
    environment: 'sandbox',
    fetch: mockFetch as unknown as typeof fetch,
  });
}

function jsonResponse(status: number, body: unknown): Response {
  const text = body === undefined ? '' : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => text,
  } as Response;
}

export function mockOk(body: unknown) {
  mockFetch.mockResolvedValueOnce(jsonResponse(200, body));
}

export function mockError(status: number, body: unknown = { message: 'error' }) {
  mockFetch.mockResolvedValueOnce(jsonResponse(status, body));
}

/** Returns the arguments of the nth fetch call as a typed tuple. */
export function getCall(n = 0): [string, RequestInit] {
  const call = mockFetch.mock.calls[n];
  if (!call) throw new Error(`No fetch call at index ${n}`);
  return call as [string, RequestInit];
}

export function getHeaders(n = 0): Record<string, string> {
  const [, init] = getCall(n);
  return init.headers as Record<string, string>;
}
