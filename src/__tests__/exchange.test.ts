import { describe, it, expect, beforeEach } from 'vitest';
import { makeClient, mockFetch, mockOk, mockError, getCall } from './helpers';

const gaian = makeClient();

beforeEach(() => mockFetch.mockReset());

describe('exchange.calculate', () => {
  it('posts exchange params and returns rate info', async () => {
    mockOk({
      success: true,
      exchangeInfo: {
        fiatAmount: 230000,
        fiatCurrency: 'VND',
        cryptoAmount: '10',
        cryptoCurrency: 'USDC',
        exchangeRate: '23000',
        chain: 'Solana',
        token: 'USDC',
        timestamp: '2024-01-01T00:00:00Z',
      },
    });

    const res = await gaian.exchange.calculate({ amount: 230000, country: 'VN', chain: 'Solana', token: 'USDC' });

    expect(res.success).toBe(true);
    expect(res.exchangeInfo.fiatCurrency).toBe('VND');
    expect(res.exchangeInfo.exchangeRate).toBe('23000');

    const [url, init] = getCall();
    expect(url).toContain('api/v1/calculateExchange');
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({ amount: 230000, country: 'VN', chain: 'Solana', token: 'USDC' });
  });

  it('uses the payment API base URL', async () => {
    mockOk({ success: true, exchangeInfo: {} });

    await gaian.exchange.calculate({ amount: 500000, country: 'PH', chain: 'Polygon', token: 'USDT' });

    const [url] = getCall();
    expect(url).toContain('dev-payments.gaian-dev.network');
  });

  it('throws GaianError on server error', async () => {
    mockError(500, { message: 'internal server error' });

    await expect(
      gaian.exchange.calculate({ amount: 230000, country: 'VN', chain: 'Solana', token: 'USDC' }),
    ).rejects.toMatchObject({ code: 'SERVER_ERROR', statusCode: 500 });
  });
});
