import { beforeEach, describe, expect, it } from 'vitest';
import { MarketApproved } from '../user_markets';
import { getCall, makeClient, mockFetch, mockOk } from './helpers';

beforeEach(() => {
  mockFetch.mockReset();
});

describe('listUserOrders', () => {
  it('returns the unwrapped envelope (data/pagination as siblings of requestId, no extra nesting)', async () => {
    const client = makeClient();
    mockOk({
      requestId: 'req_1',
      data: [{ orderId: 'ord_1', status: 'completed' }],
      pagination: { page: 1, pageSize: 20, totalCount: 1, totalPages: 1 },
    });

    const resp = await client.listUserOrders({ userId: 'usr_1' });

    expect(resp.requestId).toBe('req_1');
    expect(resp.data).toHaveLength(1);
    expect(resp.data[0]?.orderId).toBe('ord_1');
    expect(resp.pagination.totalCount).toBe(1);
  });

  it('builds the query from page/pageSize/status, sorted alphabetically', async () => {
    const client = makeClient();
    mockOk({ requestId: 'req_1', data: [], pagination: { page: 1, pageSize: 20, totalCount: 0, totalPages: 0 } });

    await client.listUserOrders({ userId: 'usr_1', page: 2, pageSize: 10, status: 'completed' });

    const [url] = getCall();
    expect(url).toBe(
      'https://sandbox.gaian.network/api/v2/users/usr_1/orders?page=2&page_size=10&status=completed',
    );
  });
});

describe('getMarkets', () => {
  it('exposes per-market gating status keyed by country code', async () => {
    const client = makeClient();
    mockOk({ requestId: 'req_1', data: { markets: { VN: { status: 'APPROVED' } } } });

    const resp = await client.getMarkets({ userId: 'usr_1' });

    expect(resp.data?.markets['VN']?.status).toBe(MarketApproved);
  });
});

describe('submitKyc / updateKyc', () => {
  it('excludes userId from the request body (it only appears in the path)', async () => {
    const client = makeClient();
    mockOk({ requestId: 'req_1', data: { userId: 'usr_1', email: 'a@b.com', kycStatus: 'PROCESSING' } });

    await client.submitKyc({
      userId: 'usr_1',
      firstName: 'A',
      lastName: 'B',
      email: 'a@b.com',
      gender: 'male',
      dateOfBirth: '1990-01-01',
      nationality: 'VN',
      nationalId: '123',
      type: 'ID_CARD',
      expiryDate: '2030-01-01',
      addressLine1: 'x',
      city: 'HCMC',
      countryOfResidence: 'VN',
      occupation: 'OCC9',
      phoneCountryCode: '+84',
      phoneNumber: '912345678',
    });

    const [url, init] = getCall();
    expect(url).toBe('https://sandbox.gaian.network/api/v2/users/usr_1/kyc');
    expect(JSON.parse(init.body as string)).not.toHaveProperty('userId');
  });

  it('sends updateKyc as a PATCH with only the provided fields', async () => {
    const client = makeClient();
    mockOk({ requestId: 'req_1', data: {} });

    await client.updateKyc({ userId: 'usr_1', email: 'new@example.com' });

    const [, init] = getCall();
    expect(init.method).toBe('PATCH');
    expect(init.body).toBe('{"email":"new@example.com"}');
  });
});
