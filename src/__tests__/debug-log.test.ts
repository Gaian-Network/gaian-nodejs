import { beforeEach, describe, expect, it } from 'vitest';
import { GaianClient, type Logger } from '../client';
import { getHeaders, mockFetch } from './helpers';

beforeEach(() => {
  mockFetch.mockReset();
});

describe('debug log redaction', () => {
  it('logs method and URL but not signature, secret, request body or response body', async () => {
    const lines: string[] = [];
    const sink = (msg: string, ...args: unknown[]) => lines.push(JSON.stringify([msg, ...args]));
    const logger: Logger = { info: sink, error: sink, debug: sink };
    const client = new GaianClient({
      apiKey: 'test-api-key',
      secretKey: 'test-secret-key',
      baseUrl: 'https://gw.test',
      fetch: mockFetch as unknown as typeof fetch,
      logger,
      debug: true,
    });
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ requestId: 'r1', data: { cardPan: '4111111111111111' } }),
    } as Response);

    await client.placeOrder({ quoteId: 'quote-secret-body-value' });

    const log = lines.join('\n');
    const signature = getHeaders()['X-GAIAN-SIGNATURE'] as string;
    expect(log).toContain('/api/v2/orders');
    expect(log).not.toContain(signature);
    expect(log).not.toContain('test-secret-key');
    expect(log).not.toContain('quote-secret-body-value');
    expect(log).not.toContain('4111111111111111');
  });
});
