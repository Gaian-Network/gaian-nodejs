import type { GaianClient } from './client';
import type { PaymentResponse } from './response';
import type { QRInfo } from './payment_parse_qr';

/** Identifies the settlement chain for on-chain quotes/orders. */
export type ChainID = number;

export const ChainEthereum: ChainID = 1;
export const ChainOptimism: ChainID = 10;
export const ChainBSC: ChainID = 56;
export const ChainPolygon: ChainID = 137;
export const ChainBase: ChainID = 8453;
export const ChainArbitrum: ChainID = 42161;
export const ChainSolana: ChainID = 101;

/** Identifies the payment route chosen for a quote. */
export interface Route {
  routeId: number;
}

/**
 * Carries the parameters for a QR-based on-chain quote. Use
 * quotePrefund instead if the tenant settles from a prefunded balance
 * (no on-chain step), or quoteDirect/quoteDirectPrefund for a
 * bank-account-only flow with no QR code at all.
 */
export interface QuoteRequest {
  qrString: string;
  amount: number;
  country?: string;
  chainId: ChainID;
  settlementCurrency: string;
  userId: string;
}

/** The result of a quote request. chainId is unset on prefund quotes (no on-chain step involved). */
export interface QuoteResponse {
  quoteId: string;
  route: Route;
  fiatAmount: number;
  fiatCurrency: string;
  settlementAmount: string;
  settlementCurrency: string;
  chainId?: ChainID;
  exchangeRate: string;
  protocolFeeUsd: string;
  minimumFeeUsd: string;
  qrInfo: QRInfo;
  expiresAt: string;
}

/**
 * Creates a single-use quote (~120s TTL) for a QR-based on-chain
 * payment, locking in an exchange rate and route. Consume it with
 * placeOrder before it expires; an expired or already-consumed quoteId
 * fails placeOrder with a 409.
 *
 * This is step 1 of the standard payment flow:
 *
 *   quote → placeOrder → (sign & broadcast the returned transaction) → verifyOrder → getOrderStatus (poll)
 *
 * @example
 * ```ts
 * const resp = await client.quote({
 *   qrString,
 *   amount: 500000,
 *   chainId: ChainSolana,
 *   settlementCurrency: 'USDC',
 *   userId,
 * });
 * const quoteId = resp.data!.quoteId;
 * ```
 */
export async function quote(client: GaianClient, req: QuoteRequest): Promise<PaymentResponse<QuoteResponse>> {
  return client.execute<PaymentResponse<QuoteResponse>>({
    method: 'POST',
    endpoint: '/api/v2/quote',
    params: { ...req },
  });
}
