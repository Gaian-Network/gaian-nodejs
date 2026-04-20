import { describe, it, expect, beforeEach } from 'vitest';
import { makeClient, mockFetch, mockOk, mockError, getCall } from './helpers';

const gaian = makeClient();

beforeEach(() => mockFetch.mockReset());

describe('kyc.generateLink', () => {
  it('posts wallet address and returns websdkUrl', async () => {
    mockOk({ status: true, message: 'ok', websdkUrl: 'https://kyc.gaian.network/verify?token=abc' });

    const res = await gaian.kyc.generateLink({ walletAddress: '0xABC' });

    expect(res.websdkUrl).toContain('https://');
    const [url, init] = getCall();
    expect(url).toContain('api/v1/kyc/link');
    expect(JSON.parse(init.body as string)).toEqual({ walletAddress: '0xABC' });
  });

  it('throws GaianError on 400 bad request', async () => {
    mockError(400, { message: 'invalid wallet' });

    await expect(gaian.kyc.generateLink({ walletAddress: 'bad' }))
      .rejects.toMatchObject({ code: 'BAD_REQUEST', statusCode: 400 });
  });
});

describe('kyc.submit', () => {
  const params = {
    userWalletAddress: '0xABC',
    userEmail: 'user@example.com',
    firstName: 'John',
    lastName: 'Doe',
    dateOfBirth: '1990-01-15',
    gender: 'M',
    nationality: 'VN',
    type: 'national_id',
    nationalId: '123456789',
    issueDate: '2015-01-01',
    expiryDate: '2025-01-01',
    addressLine1: '123 Main St',
    addressLine2: '',
    city: 'Hanoi',
    state: 'HN',
    zipCode: '100000',
    frontIdImage: 'data:image/jpeg;base64,/9j/abc',
    backIdImage: 'data:image/jpeg;base64,/9j/def',
    holdIdImage: 'data:image/jpeg;base64,/9j/ghi',
    phoneNumber: '0912345678',
    phoneCountryCode: '+84',
  };

  it('posts all fields to the submit-kyc endpoint', async () => {
    mockOk({ status: true, message: 'submitted', data: { kycStatus: 'pending' } });

    const res = await gaian.kyc.submit(params);

    expect(res.data.kycStatus).toBe('pending');
    const [url, init] = getCall();
    expect(url).toContain('api/v1/submit-kyc-information');
    const body = JSON.parse(init.body as string);
    expect(body.firstName).toBe('John');
    expect(body.frontIdImage).toContain('base64');
  });
});
