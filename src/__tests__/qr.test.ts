import { describe, it, expect, beforeEach } from 'vitest';
import { makeClient, mockFetch, mockOk, mockError, getCall } from './helpers';

const gaian = makeClient();

beforeEach(() => mockFetch.mockReset());

const parsedQrResponse = {
  success: true,
  qrInfo: {
    isValid: true,
    encodedString: 'vn-qr-encoded',
    country: 'VN',
    qrProvider: 'VietQR',
    bankBin: '970422',
    accountNumber: '1234567890',
    amount: null,
    currency: 'VND',
    purpose: null,
    nation: 'VN',
    beneficiaryName: 'Nguyen Van A',
  },
  timestamp: '2024-01-01T00:00:00Z',
};

describe('qr.parse', () => {
  it('posts qrString and returns parsed info', async () => {
    mockOk(parsedQrResponse);

    const res = await gaian.qr.parse({ qrString: 'vn-qr-string', country: 'VN' });

    expect(res.success).toBe(true);
    expect(res.qrInfo.isValid).toBe(true);
    expect(res.qrInfo.beneficiaryName).toBe('Nguyen Van A');

    const [url, init] = getCall();
    expect(url).toContain('api/v1/parseQr');
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body as string);
    expect(body.qrString).toBe('vn-qr-string');
    expect(body.country).toBe('VN');
  });

  it('works without optional country param', async () => {
    mockOk(parsedQrResponse);

    await gaian.qr.parse({ qrString: 'vn-qr-string' });

    const [, init] = getCall();
    const body = JSON.parse(init.body as string);
    expect(body.country).toBeUndefined();
  });

  it('throws GaianError on 400 for invalid QR string', async () => {
    mockError(400, { message: 'cannot parse qr string' });

    await expect(gaian.qr.parse({ qrString: 'not-a-qr' }))
      .rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });
});
