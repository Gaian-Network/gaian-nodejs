import { describe, it, expect, beforeEach } from 'vitest';
import { makeClient, mockFetch, mockOk, mockError, getCall } from './helpers';

const gaian = makeClient();

beforeEach(() => mockFetch.mockReset());

describe('tenant.getBalance', () => {
  it('fetches balance without currency filter', async () => {
    mockOk({ currency: 'USDC', availableBalance: 1000, walletAddress: '0xTENANT', chain: 'Solana' });

    const res = await gaian.tenant.getBalance();

    expect(res.availableBalance).toBe(1000);
    const [url] = getCall();
    expect(url).toContain('api/v1/tenant/balance');
    expect(url).not.toContain('currency=');
  });

  it('passes currency as query param when provided', async () => {
    mockOk({ currency: 'USDT', availableBalance: 500, walletAddress: '0xTENANT', chain: 'Ethereum' });

    await gaian.tenant.getBalance('USDT');

    const [url] = getCall();
    expect(url).toContain('currency=USDT');
  });
});

describe('tenant.getTotalSpent', () => {
  it('returns totalSpent and limit', async () => {
    mockOk({ totalSpent: 5000, limit: 10000 });

    const res = await gaian.tenant.getTotalSpent();

    expect(res.totalSpent).toBe(5000);
    expect(res.limit).toBe(10000);
    const [url] = getCall();
    expect(url).toContain('api/v1/tenant/total-spent');
  });
});

describe('tenant.checkPolicy', () => {
  it('sends wallet and country as query params', async () => {
    mockOk({ isAllowed: true, routeId: 1, limits: { perTransaction: 500, perDay: 2000 }, tier: 'KYC' });

    const res = await gaian.tenant.checkPolicy({ walletAddress: '0xABC', countryCode: 'VN' });

    expect(res.isAllowed).toBe(true);
    expect(res.tier).toBe('KYC');
    expect(res.limits.perTransaction).toBe(500);

    const [url] = getCall();
    expect(url).toContain('api/v1/checkPolicy');
    expect(url).toContain('walletAddress=0xABC');
    expect(url).toContain('countryCode=VN');
  });

  it('returns isAllowed false with reason when policy blocks the user', async () => {
    mockOk({ isAllowed: false, routeId: 1, limits: { perTransaction: 0, perDay: 0 }, tier: 'NON_KYC', reason: 'KYC required for this market' });

    const res = await gaian.tenant.checkPolicy({ walletAddress: '0xNEW', countryCode: 'BR' });

    expect(res.isAllowed).toBe(false);
    expect(res.reason).toBe('KYC required for this market');
  });

  it('throws GaianError on 403', async () => {
    mockError(403, { message: 'forbidden' });

    await expect(gaian.tenant.checkPolicy({ walletAddress: '0xABC', countryCode: 'VN' }))
      .rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });
  });
});
