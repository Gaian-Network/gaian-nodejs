import { beforeEach, describe, expect, it } from 'vitest';
import { isTerminal, OrderCompleted, OrderPending } from '../payment_get_order_status';
import { VerifyFailed, VerifyPending, VerifyVerified } from '../payment_verify_order';
import { getCall, makeClient, mockFetch, mockOk } from './helpers';

beforeEach(() => {
  mockFetch.mockReset();
});

describe('quote flow', () => {
  it('quote sends chainId and returns a PaymentResponse envelope', async () => {
    const client = makeClient();
    mockOk({
      success: true,
      requestId: 'req_1',
      data: { quoteId: 'quote_1', route: { routeId: 1 }, fiatAmount: 500000, fiatCurrency: 'VND' },
    });

    const resp = await client.quote({
      qrString: 'qr',
      amount: 500000,
      chainId: 101,
      settlementCurrency: 'USDC',
      userId: 'usr_1',
    });

    expect(resp.success).toBe(true);
    expect(resp.data?.quoteId).toBe('quote_1');
    const [, init] = getCall();
    expect(JSON.parse(init.body as string)).toMatchObject({ chainId: 101, qrString: 'qr' });
  });

  it('placeOrder sends only quoteId', async () => {
    const client = makeClient();
    mockOk({ success: true, requestId: 'req_1', data: { orderId: 'ord_1' } });

    await client.placeOrder({ quoteId: 'quote_1' });

    const [url, init] = getCall();
    expect(url).toBe('https://sandbox.gaian.network/api/v2/orders');
    expect(init.body).toBe('{"quoteId":"quote_1"}');
  });
});

describe('verifyOrder', () => {
  it('resolves (HTTP 200) even when verification did not succeed — callers must branch on data.status', async () => {
    const client = makeClient();
    mockOk({
      success: true,
      requestId: 'req_1',
      data: { orderId: 'ord_1', status: VerifyFailed, statusLabel: 'failed', transactionHash: '0xabc', message: 'insufficient funds' },
    });

    const resp = await client.verifyOrder({ orderId: 'ord_1', transactionHash: '0xabc' });

    expect(resp.data?.status).toBe(VerifyFailed);
    expect(resp.data?.status).not.toBe(VerifyVerified);
  });

  it('VerifyPending signals the caller should resubmit, not treat it as success', async () => {
    const client = makeClient();
    mockOk({ success: true, requestId: 'req_1', data: { orderId: 'ord_1', status: VerifyPending, statusLabel: 'pending', transactionHash: '0xabc', message: '' } });

    const resp = await client.verifyOrder({ orderId: 'ord_1', transactionHash: '0xabc' });

    expect(resp.data?.status).toBe(VerifyPending);
  });
});

describe('getOrderStatus / isTerminal', () => {
  it('OrderCompleted is terminal, OrderPending is not', () => {
    expect(isTerminal(OrderCompleted)).toBe(true);
    expect(isTerminal(OrderPending)).toBe(false);
  });
});
