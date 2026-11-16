import type { GaianClient } from './client';
import { omitEmptyStrings } from './request';
import type { PaymentResponse } from './response';
import type { QRInfo, QrNetwork } from './payment_parse_qr';

/** Identifies the settlement chain for on-chain quotes/orders. */
export type ChainID = number;

export const ChainEthereum: ChainID = 1;
export const ChainOptimism: ChainID = 10;
export const ChainBSC: ChainID = 56;
export const ChainPolygon: ChainID = 137;
export const ChainBase: ChainID = 8453;
export const ChainArbitrum: ChainID = 42161;
export const ChainSolana: ChainID = 101;
export const ChainStellar: ChainID = 148;
export const ChainAvalanche: ChainID = 43114;
export const ChainArc: ChainID = 5042002;

/** Identifies the payment route chosen for a quote. */
export interface Route {
  routeId: number;
}

/**
 * Carries the parameters for a QR-based on-chain quote. Use
 * quotePrefund instead if the tenant settles from a prefunded balance
 * (no on-chain step), or quoteDirect/quoteDirectPrefund for a
 * bank-account-only flow with no QR code at all.
 *
 * Exactly one of userId, walletAddress, or email must be set to
 * identify the payer; the API answers 400 otherwise.
 */
export interface QuoteRequest {
  qrString: string;
  amount: number;
  country?: string;
  /** Peru only. */
  network?: QrNetwork;
  chainId: ChainID;
  settlementCurrency: string;
  userId?: string;
  walletAddress?: string;
  email?: string;
  /** On-chain address the deposit must come from, when it is not a wallet linked to the payer. */
  fromAddress?: string;
}

/**
 * The result of a quote request. chainId is unset on prefund quotes (no on-chain step involved).
 * settlementAmount = settlementBaseUsd + protocolFeeUsd + minimumFeeUsd + tenantFeeUsd.
 */
export interface QuoteResponse {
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
    params: omitEmptyStrings(req, ['network', 'userId', 'walletAddress', 'email', 'fromAddress']),
  });
}
