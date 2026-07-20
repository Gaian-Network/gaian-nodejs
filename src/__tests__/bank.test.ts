import { beforeEach, describe, expect, it } from 'vitest';
import { getCall, makeClient, mockFetch, mockOk } from './helpers';

beforeEach(() => {
  mockFetch.mockReset();
});

describe('listBanks', () => {
  it('sends country as a query param', async () => {
    const client = makeClient();
    mockOk({ success: true, requestId: 'req_1', data: { country: 'VN', banks: [] } });

    await client.listBanks({ country: 'VN' });

    const [url] = getCall();
    expect(url).toBe('https://sandbox.gaian.network/api/v2/banks?country=VN');
  });
});

describe('verifyAccount', () => {
  it('a failed verification is NOT an error — HTTP 200 with valid=false and accountName=null', async () => {
    const client = makeClient();
    mockOk({
      success: true,
      requestId: 'req_1',
      data: { country: 'VN', accountNumber: '0000000000', code: 'ABC', valid: false, accountName: null },
    });

    const resp = await client.verifyAccount({ accountNumber: '0000000000', code: 'ABC', country: 'VN' });

    expect(resp.data?.valid).toBe(false);
    expect(resp.data?.accountName).toBeNull();
  });
});
