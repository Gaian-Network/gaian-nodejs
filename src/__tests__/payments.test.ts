import { describe, it, expect, beforeEach } from 'vitest';
import { makeClient, mockFetch, mockOk, mockError, getCall } from './helpers';

const gaian = makeClient();

beforeEach(() => mockFetch.mockReset());

const baseOrderResponse = {
  orderId: 'ord_123',
  status: 'awaiting_crypto_transfer',
  fiatAmount: 230000,
  fiatCurrency: 'VND',
  cryptoAmount: 10,
  cryptoCurrency: 'USDC',
  exchangeRate: 23000,
  qrInfo: {},
  cryptoTransferInfo: {},
  timestamp: '2024-01-01T00:00:00Z',
};

describe('payments.placeOrder', () => {
  it('posts to placeOrder and returns order details', async () => {
    mockOk(baseOrderResponse);

    const res = await gaian.payments.placeOrder({
      qrString: 'vn-qr-string',
      amount: 10,
      cryptoCurrency: 'USDC',
      fromAddress: '0xABC',
      chain: 'Solana',
    });

    expect(res.orderId).toBe('ord_123');
    expect(res.fiatCurrency).toBe('VND');

    const [url, init] = getCall();
    expect(url).toContain('api/v1/placeOrder');
    expect(url).not.toContain('prefund');
    const body = JSON.parse(init.body as string);
    expect(body.cryptoCurrency).toBe('USDC');
    expect(body.chain).toBe('Solana');
  });

  it('throws GaianError on 400', async () => {
    mockError(400, { message: 'invalid qr string' });

    await expect(
      gaian.payments.placeOrder({ qrString: 'bad', amount: 10, cryptoCurrency: 'USDC', fromAddress: '0xABC' }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });
});

describe('payments.placeOrderPrefund', () => {
  it('posts to the prefund endpoint without chain field', async () => {
    mockOk({ ...baseOrderResponse, isPrefunded: true });

    const res = await gaian.payments.placeOrderPrefund({
      qrString: 'vn-qr-string',
      amount: 10,
      cryptoCurrency: 'USDC',
      fromAddress: '0xABC',
    });

    expect(res.isPrefunded).toBe(true);
    const [url, init] = getCall();
    expect(url).toContain('placeOrder/prefund');
    const body = JSON.parse(init.body as string);
    expect(body.chain).toBeUndefined();
  });
});

describe('payments.verifyOrder', () => {
  it('posts orderId and transactionProof', async () => {
    mockOk({ orderId: 'ord_123', status: 'verified', transactionHash: '0xTX', message: 'ok', bankTransferStatus: 'queued' });

    const res = await gaian.payments.verifyOrder({ orderId: 'ord_123', transactionProof: '0xTX' });

    expect(res.status).toBe('verified');
    const [url, init] = getCall();
    expect(url).toContain('api/v1/verifyOrder');
    expect(JSON.parse(init.body as string)).toMatchObject({ orderId: 'ord_123', transactionProof: '0xTX' });
  });

  it('throws GaianError on 404 when order not found', async () => {
    mockError(404, { message: 'order not found' });

    await expect(gaian.payments.verifyOrder({ orderId: 'bad', transactionProof: '0xTX' }))
      .rejects.toMatchObject({ code: 'NOT_FOUND', statusCode: 404 });
  });
});

describe('payments.getOrderStatus', () => {
  it('sends orderId as query param and returns status', async () => {
    mockOk({ ...baseOrderResponse, status: 'completed', id: 1, userId: null, paymentMethod: 'qr', transactionHash: null, walletAddress: null, network: null, expiresAt: '2024-01-01T01:00:00Z', bankTransactionReference: { requestId: null, requestDate: null }, createdAt: '2024-01-01T00:00:00Z', updatedAt: '2024-01-01T00:05:00Z' });

    const res = await gaian.payments.getOrderStatus('ord_123');

    expect(res.status).toBe('completed');
    const [url] = getCall();
    expect(url).toContain('api/v1/status');
    expect(url).toContain('orderId=ord_123');
  });
});
