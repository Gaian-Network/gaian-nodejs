import type { GaianClient } from './client';
import { omitEmptyStrings } from './request';
import type { PaymentResponse } from './response';
import type { ChainID, Route } from './payment_quote';

/** The qrInfo shape returned by the direct-bank-transfer quote endpoints — distinct from QRInfo (no isValid/provider/amount, since there's no QR code involved). */
export interface DirectQRInfo {
  accountNumber: string;
  beneficiaryName: string;
  bankBin: string;
  country: string;
}

/**
 * Carries the parameters for a direct-bank-transfer on-chain quote — no
 * QR code, the beneficiary is identified purely by bank account (code
 * comes from listBanks). Exactly one of walletAddress, userId, or email
 * must be set to identify the payer.
 *
 * Production only — this endpoint isn't available in sandbox.
 */
export interface QuoteDirectRequest {
  accountNumber: string;
  code: string;
  amount: number;
  country: string;
  chainId: ChainID;
  settlementCurrency: string;
  walletAddress?: string;
  userId?: string;
  email?: string;
  /** On-chain address the deposit must come from, when it is not a wallet linked to the payer. */
  fromAddress?: string;
  /** Accepted but ignored by the API — the bank-verified account name (see verifyAccount) always takes precedence. */
  beneficiaryName?: string;
}

/** The result of a direct-bank-transfer quote request. */
export interface QuoteDirectResponse {
  quoteId: string;
  route: Route;
  fiatAmount: number;
  fiatCurrency: string;
  settlementAmount: string;
  settlementBaseUsd: string;
  settlementCurrency: string;
  chainId?: ChainID;
  exchangeRate: string;
  protocolFeeUsd: string;
  minimumFeeUsd: string;
  tenantFeeUsd: string;
  qrInfo: DirectQRInfo;
  expiresAt: string;
}

/**
 * Creates a single-use direct-bank-transfer quote. Production only —
 * not available in sandbox. The resulting quoteId must be consumed by
 * placeOrder (not placePrefundedOrder) — cross-use is rejected.
 *
 * Recommended sequence: listBanks → verifyAccount → quoteDirect →
 * placeOrder → verifyOrder → getOrderStatus (poll).
 *
 * @example
 * ```ts
 * const resp = await client.quoteDirect({
 *   accountNumber: '0123456789',
 *   code: bankCode, // from listBanks
 *   amount: 500000,
 *   country: 'VN',
 *   chainId: ChainSolana,
 *   settlementCurrency: 'USDC',
 *   userId,
 * });
 * ```
 */
export async function quoteDirect(
  client: GaianClient,
  req: QuoteDirectRequest,
): Promise<PaymentResponse<QuoteDirectResponse>> {
  return client.execute<PaymentResponse<QuoteDirectResponse>>({
    method: 'POST',
    endpoint: '/api/v2/quote/direct',
    params: omitEmptyStrings(req, ['walletAddress', 'userId', 'email', 'fromAddress']),
  });
}
