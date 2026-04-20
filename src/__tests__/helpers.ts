import { vi } from 'vitest';
import { GaianClient } from '../GaianClient';

export const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

export function makeClient() {
  return new GaianClient({ apiKey: 'test-key', environment: 'sandbox' });
}

export function mockOk(body: unknown) {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    json: async () => body,
  });
}

export function mockError(status: number, body: unknown = { message: 'error' }) {
  mockFetch.mockResolvedValueOnce({
    ok: false,
    status,
    json: async () => body,
  });
}

/** Returns the arguments of the nth fetch call as a typed tuple. */
export function getCall(n = 0): [string, RequestInit] {
  const call = mockFetch.mock.calls[n];
  if (!call) throw new Error(`No fetch call at index ${n}`);
  return call as [string, RequestInit];
}
