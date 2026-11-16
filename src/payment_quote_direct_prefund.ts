import type { GaianClient } from './client';
import { omitEmptyStrings } from './request';
import type { PaymentResponse } from './response';
import type { QuoteDirectResponse } from './payment_quote_direct';

/** QuoteDirectRequest without chainId, for the prefunded direct-bank-transfer flow (settles from the tenant's prefunded balance, no on-chain step). Production only. */
export interface QuoteDirectPrefundRequest {
  accountNumber: string;
  code: string;
  amount: number;
  country: string;
  settlementCurrency: string;
  walletAddress?: string;
  userId?: string;
  email?: string;
  beneficiaryName?: string;
}

/** The same shape as QuoteDirectResponse (chainId will be unset). */
export type QuoteDirectPrefundResponse = QuoteDirectResponse;

/**
 * Creates a single-use prefunded direct-bank-transfer quote. Production
 * only — not available in sandbox. Requires the tenant to be on the
 * prefund billing model. The resulting quoteId must be consumed by
 * placePrefundedOrder (not placeOrder).
 *
 * Recommended sequence: listBanks → verifyAccount → quoteDirectPrefund
 * → placePrefundedOrder → getOrderStatus (poll). No verifyOrder step.
 *
 * @example
 * ```ts
 * const resp = await client.quoteDirectPrefund({
 *   accountNumber: '0123456789',
 *   code: bankCode, // from listBanks
 *   amount: 500000,
 *   country: 'VN',
 *   settlementCurrency: 'USDC',
 *   userId,
 * });
 * ```
 */
export async function quoteDirectPrefund(
  client: GaianClient,
  req: QuoteDirectPrefundRequest,
): Promise<PaymentResponse<QuoteDirectPrefundResponse>> {
  return client.execute<PaymentResponse<QuoteDirectPrefundResponse>>({
    method: 'POST',
    endpoint: '/api/v2/quote/direct/prefund',
    params: omitEmptyStrings(req, ['walletAddress', 'userId', 'email']),
  });
}
