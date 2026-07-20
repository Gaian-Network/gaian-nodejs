import type { GaianClient } from './client';
import type { PaymentResponse } from './response';
import type { QuoteResponse } from './payment_quote';

/** QuoteRequest without chainId — the payment settles from the tenant's prefunded balance, so there's no on-chain step. Requires the tenant to be on the prefund billing model. */
export interface QuotePrefundRequest {
  qrString: string;
  amount: number;
  country?: string;
  settlementCurrency: string;
  userId: string;
}

/** The same shape as QuoteResponse (chainId will be unset since no chain is involved). */
export type QuotePrefundResponse = QuoteResponse;

/**
 * Creates a single-use prefunded quote. Consume it with
 * placePrefundedOrder before it expires.
 *
 * This is step 1 of the prefunded payment flow:
 *
 *   quotePrefund → placePrefundedOrder → getOrderStatus (poll)
 *
 * No verifyOrder step — there's no on-chain transaction to confirm.
 *
 * @example
 * ```ts
 * const resp = await client.quotePrefund({
 *   qrString,
 *   amount: 500000,
 *   settlementCurrency: 'USDC',
 *   userId,
 * });
 * ```
 */
export async function quotePrefund(
  client: GaianClient,
  req: QuotePrefundRequest,
): Promise<PaymentResponse<QuotePrefundResponse>> {
  return client.execute<PaymentResponse<QuotePrefundResponse>>({
    method: 'POST',
    endpoint: '/api/v2/quote/prefund',
    params: { ...req },
  });
}
