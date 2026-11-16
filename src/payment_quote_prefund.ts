import type { GaianClient } from './client';
import { omitEmptyStrings } from './request';
import type { PaymentResponse } from './response';
import type { QuoteResponse } from './payment_quote';
import type { QrNetwork } from './payment_parse_qr';

/** QuoteRequest without chainId and fromAddress — the payment settles from the tenant's prefunded balance, so there's no on-chain step. Requires the tenant to be on the prefund billing model. Exactly one of userId, walletAddress, or email must be set. */
export interface QuotePrefundRequest {
  qrString: string;
  amount: number;
  country?: string;
  /** Peru only. */
  network?: QrNetwork;
  settlementCurrency: string;
  userId?: string;
  walletAddress?: string;
  email?: string;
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
    params: omitEmptyStrings(req, ['network', 'userId', 'walletAddress', 'email']),
  });
}
