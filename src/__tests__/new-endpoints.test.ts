import { beforeEach, describe, expect, it } from 'vitest';
import { GaianError } from '../errors';
import { getCall, makeClient, mockError, mockFetch, mockOk } from './helpers';

beforeEach(() => {
  mockFetch.mockReset();
});

const BASE = 'https://sandbox.gaian.network';

describe('importSharedKyc', () => {
  it('POSTs shareToken only and returns sessionId and status', async () => {
    mockOk({ requestId: 'r1', data: { sessionId: 'sess_1', status: 'In Review' } });

    const resp = await makeClient().importSharedKyc({ userId: 'usr_1', shareToken: 'tok' });

    const [url, init] = getCall();
    expect(init.method).toBe('POST');
    expect(url).toBe(`${BASE}/api/v2/users/usr_1/kyc/import-shared`);
    expect(JSON.parse(init.body as string)).toEqual({ shareToken: 'tok' });
    expect(resp.data).toEqual({ sessionId: 'sess_1', status: 'In Review' });
  });

  it('surfaces a 409 as a typed CONFLICT error', async () => {
    mockError(409, { message: 'already imported' });

    const err = await makeClient()
      .importSharedKyc({ userId: 'usr_1', shareToken: 'tok' })
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(GaianError);
    expect((err as GaianError).code).toBe('CONFLICT');
  });
});

describe('getMarketRequirements', () => {
  it('GETs the requirements path and parses the per-country map', async () => {
    mockOk({
      requestId: 'r1',
      data: { markets: { VN: { requiredFields: ['kycReport', 'phoneNumber'], missingFields: ['phoneNumber'] } } },
    });

    const resp = await makeClient().getMarketRequirements({ userId: 'usr_1' });

    const [url, init] = getCall();
    expect(init.method).toBe('GET');
    expect(url).toBe(`${BASE}/api/v2/users/usr_1/markets/requirements`);
    expect(resp.data?.markets['VN']?.missingFields).toEqual(['phoneNumber']);
    expect(resp.data?.markets['VN']?.requiredFields).toEqual(['kycReport', 'phoneNumber']);
  });
});

describe('getPaymentMethods', () => {
  it('GETs payment-methods and parses the array with optional fields', async () => {
    mockOk({
      requestId: 'r1',
      data: [
        { method: 'QR_PAYMENT', name: 'QR', status: 'APPROVED' },
        { method: 'CARD_PAYMENT', name: 'Card', status: 'REJECTED', rejectReason: 'doc', action: 'resubmit' },
      ],
    });

    const resp = await makeClient().getPaymentMethods({ userId: 'usr_1' });

    const [url, init] = getCall();
    expect(init.method).toBe('GET');
    expect(url).toBe(`${BASE}/api/v2/users/usr_1/payment-methods`);
    expect(resp.data).toHaveLength(2);
    expect(resp.data?.[1]).toMatchObject({ method: 'CARD_PAYMENT', status: 'REJECTED', rejectReason: 'doc' });
  });
});

describe('getUserLimits', () => {
  it('GETs limits/user with sorted query and parses nested numeric fields', async () => {
    mockOk({
      success: true,
      requestId: 'r1',
      data: {
        userId: null,
        daily: { spentUsd: 10.5, windowStart: '2026-11-16T00:00:00Z', windowEnd: '2026-11-17T00:00:00Z' },
        velocity: { enabled: true, maxPerWindow: 5, windowSeconds: 3600, usedInWindow: 1, remaining: 4, retryAfterSeconds: 0 },
        countries: [
          {
            country: 'VN',
            supported: true,
            kycVerified: true,
            canTransact: true,
            maxPerDayUsd: 1000,
            dailyRemainingUsd: 989.5,
            weekly: { capUsd: 5000, spentUsd: 10.5, remainingUsd: 4989.5, windowStart: 'a', windowEnd: 'b' },
            maxNextTransactionUsd: 500,
          },
        ],
      },
    });

    const resp = await makeClient().getUserLimits({ userId: 'usr_1', country: 'VN' });

    const [url, init] = getCall();
    expect(init.method).toBe('GET');
    expect(url).toBe(`${BASE}/api/v2/limits/user?country=VN&userId=usr_1`);
    expect(init.body ?? null).toBeNull();
    expect(resp.success).toBe(true);
    expect(resp.data?.userId).toBeNull();
    expect(resp.data?.daily.spentUsd).toBe(10.5);
    expect(resp.data?.countries[0]?.weekly?.remainingUsd).toBe(4989.5);
    expect(resp.data?.velocity.remaining).toBe(4);
  });
});

describe('getExchangeRates', () => {
  it('GETs exchange-rate with sorted query and keeps the rate as a string', async () => {
    mockOk({
      success: true,
      requestId: 'r1',
      data: {
        indicativeOnly: true,
        rates: [
          {
            country: 'VN',
            fiatCurrency: 'VND',
            settlementCurrency: 'USDC',
            routeId: 7,
            exchangeRate: '25400.1234',
            capturedAt: '2026-11-16T10:00:00Z',
          },
        ],
      },
    });

    const resp = await makeClient().getExchangeRates({ country: 'VN', settlementCurrency: 'USDC' });

    const [url, init] = getCall();
    expect(init.method).toBe('GET');
    expect(url).toBe(`${BASE}/api/v2/exchange-rate?country=VN&settlementCurrency=USDC`);
    expect(resp.data?.indicativeOnly).toBe(true);
    expect(resp.data?.rates[0]?.exchangeRate).toBe('25400.1234');
    expect(resp.data?.rates[0]?.routeId).toBe(7);
  });
});

describe('new endpoints surface API errors', () => {
  it.each([
    ['getMarketRequirements', () => makeClient().getMarketRequirements({ userId: 'usr_1' })],
    ['getPaymentMethods', () => makeClient().getPaymentMethods({ userId: 'usr_1' })],
    ['getUserLimits', () => makeClient().getUserLimits({ userId: 'usr_1' })],
    ['getExchangeRates', () => makeClient().getExchangeRates()],
  ])('%s rejects with a typed NOT_FOUND error', async (_name, call) => {
    mockError(404, { message: 'not found' });

    const err = await (call() as Promise<unknown>).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(GaianError);
    expect((err as GaianError).code).toBe('NOT_FOUND');
    expect((err as GaianError).statusCode).toBe(404);
  });

  it('getUserLimits and getExchangeRates leave optional filters out of the query', async () => {
    mockOk({ success: true, requestId: 'r1', data: null });
    mockOk({ success: true, requestId: 'r2', data: null });

    await makeClient().getUserLimits({ userId: 'usr_1' });
    await makeClient().getExchangeRates();

    expect(getCall(0)[0]).toBe(`${BASE}/api/v2/limits/user?userId=usr_1`);
    expect(getCall(1)[0]).toBe(`${BASE}/api/v2/exchange-rate`);
  });
});
