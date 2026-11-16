import { beforeEach, describe, expect, expectTypeOf, it } from 'vitest';
import { GaianError } from '../errors';
import * as quoteModule from '../payment_quote';
import type { QuoteRequest, QuoteResponse } from '../payment_quote';
import type { PlaceOrderResponse } from '../payment_place_order';
import type { ParseQrResponse } from '../payment_parse_qr';
import type { GetOrganizationBalanceResponse } from '../organization_balance';
import type { User } from '../user_get_by_id';
import { getCall, makeClient, mockError, mockFetch, mockOk } from './helpers';

beforeEach(() => {
  mockFetch.mockReset();
});

const bodyOf = () => JSON.parse(getCall()[1].body as string) as Record<string, unknown>;

describe('quote identity', () => {
  it('sends walletAddress instead of userId, with network and fromAddress', async () => {
    mockOk({ success: true, requestId: 'r1', data: { quoteId: 'q1' } });

    await makeClient().quote({
      qrString: 'qr',
      amount: 500000,
      chainId: 101,
      settlementCurrency: 'USDC',
      network: 'YAPE',
      fromAddress: '0xfrom',
      walletAddress: '0xabc',
    });

    expect(bodyOf()).toEqual({
      qrString: 'qr',
      amount: 500000,
      chainId: 101,
      settlementCurrency: 'USDC',
      network: 'YAPE',
      fromAddress: '0xfrom',
      walletAddress: '0xabc',
    });
  });

  it('sends email instead of userId', async () => {
    mockOk({ success: true, requestId: 'r1', data: { quoteId: 'q1' } });

    await makeClient().quote({ qrString: 'qr', amount: 1, chainId: 101, settlementCurrency: 'USDC', email: 'a@example.com' });

    expect(bodyOf()).toEqual({ qrString: 'qr', amount: 1, chainId: 101, settlementCurrency: 'USDC', email: 'a@example.com' });
  });

  it('does not block a quote without identity and returns the server 400', async () => {
    mockError(400, { success: false, requestId: 'r1', error: { code: 'IDENTITY_REQUIRED', message: 'identity required' } });

    const err = await makeClient()
      .quote({ qrString: 'qr', amount: 1, chainId: 101, settlementCurrency: 'USDC' } as unknown as QuoteRequest)
      .catch((e: unknown) => e);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(err).toBeInstanceOf(GaianError);
    expect((err as GaianError).statusCode).toBe(400);
  });
});

describe('quotePrefund identity', () => {
  it('sends walletAddress and network without userId', async () => {
    mockOk({ success: true, requestId: 'r1', data: { quoteId: 'q1' } });

    await makeClient().quotePrefund({ qrString: 'qr', amount: 1, settlementCurrency: 'USDC', network: 'PLIN', walletAddress: '0xabc' });

    expect(bodyOf()).toEqual({ qrString: 'qr', amount: 1, settlementCurrency: 'USDC', network: 'PLIN', walletAddress: '0xabc' });
  });
});

describe('parseQr identity', () => {
  it('sends network, userId, email and walletAddress', async () => {
    mockOk({ success: true, requestId: 'r1', data: { isValid: true, bankName: 'Yape' } });

    const resp = await makeClient().parseQr({
      qrString: 'qr',
      country: 'PE',
      network: 'PLIN',
      userId: 'u1',
      email: 'a@example.com',
      walletAddress: '0xabc',
    });

    expect(bodyOf()).toEqual({
      qrString: 'qr',
      country: 'PE',
      network: 'PLIN',
      userId: 'u1',
      email: 'a@example.com',
      walletAddress: '0xabc',
    });
    expect(resp.data?.bankName).toBe('Yape');
  });
});

describe('response fields', () => {
  it('quote exposes settlementBaseUsd and tenantFeeUsd', async () => {
    mockOk({ success: true, requestId: 'r1', data: { quoteId: 'q1', settlementBaseUsd: '10.00', tenantFeeUsd: '0.10' } });
    const resp = await makeClient().quote({ qrString: 'qr', amount: 1, chainId: 1, settlementCurrency: 'USDC', userId: 'u' });

    expect(resp.data?.settlementBaseUsd).toBe('10.00');
    expect(resp.data?.tenantFeeUsd).toBe('0.10');
    expectTypeOf<QuoteResponse['settlementBaseUsd']>().toEqualTypeOf<string>();
    expectTypeOf<QuoteResponse['tenantFeeUsd']>().toEqualTypeOf<string>();
  });

  it('placeOrder exposes token and settlement fields, memo optional', async () => {
    mockOk({
      success: true,
      requestId: 'r1',
      data: {
        orderId: 'o1',
        tokenAddress: '0xtoken',
        settlementAmount: '10',
        settlementAmountBaseUnits: '10000000',
        settlementCurrency: 'USDC',
      },
    });
    const resp = await makeClient().placeOrder({ quoteId: 'q1' });

    expect(resp.data?.tokenAddress).toBe('0xtoken');
    expect(resp.data?.settlementAmountBaseUnits).toBe('10000000');
    expectTypeOf<PlaceOrderResponse['tokenAddress']>().toEqualTypeOf<string>();
    expectTypeOf<PlaceOrderResponse['settlementAmount']>().toEqualTypeOf<string>();
    expectTypeOf<PlaceOrderResponse['settlementAmountBaseUnits']>().toEqualTypeOf<string>();
    expectTypeOf<PlaceOrderResponse['settlementCurrency']>().toEqualTypeOf<string>();
    expectTypeOf<PlaceOrderResponse>().toHaveProperty('memo');
  });

  it('balance exposes walletAddress and a nullable chain', async () => {
    mockOk({
      requestId: 'r1',
      data: { currency: 'USDC', availableBalance: '1', totalSpent: '0', pendingSettlement: '0', walletAddress: '0xw', chain: null },
    });
    const resp = await makeClient().getOrganizationBalance();

    expect(resp.data?.walletAddress).toBe('0xw');
    expect(resp.data?.chain).toBeNull();
    expectTypeOf<GetOrganizationBalanceResponse['walletAddress']>().toEqualTypeOf<string | null>();
    const nullable: null extends GetOrganizationBalanceResponse['chain'] ? true : false = true;
    expect(nullable).toBe(true);
  });

  it('parseQr response type has bankName', () => {
    expectTypeOf<ParseQrResponse>().toHaveProperty('bankName');
  });

  it('exports Stellar, Avalanche and Arc chain ids', () => {
    const m = quoteModule as Record<string, unknown>;
    expect(m['ChainStellar']).toBe(148);
    expect(m['ChainAvalanche']).toBe(43114);
    expect(m['ChainArc']).toBe(5042002);
  });

  it('user fields the service treats as optional are typed nullable', () => {
    type Nullable<T> = null extends T ? true : false;
    const checks: Nullable<User['phoneNumber']>[] = [true];
    const more: [
      Nullable<User['phoneCountryCode']>,
      Nullable<User['rejectReason']>,
      Nullable<User['addressLine2']>,
      Nullable<User['state']>,
      Nullable<User['zipCode']>,
    ] = [true, true, true, true, true];
    expect(checks.concat(more)).toEqual([true, true, true, true, true, true]);
  });
});
