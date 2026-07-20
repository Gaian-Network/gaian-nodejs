import type { GaianClient } from './client';
import type { UserResponse } from './response';

/** The per-market KYC/payment gating status. Values are uppercase per the API's enum — don't lowercase them when comparing. */
export type MarketStatus = 'APPROVED' | 'PENDING' | 'NOT_STARTED' | 'REJECTED';

export const MarketApproved: MarketStatus = 'APPROVED';
export const MarketPending: MarketStatus = 'PENDING';
export const MarketNotStarted: MarketStatus = 'NOT_STARTED';
export const MarketRejected: MarketStatus = 'REJECTED';

/** Identifies the user whose market access to check. */
export interface GetMarketsRequest {
  userId: string;
}

/**
 * Describes payment/KYC gating for one market. rejectReason is only
 * populated when status is MarketRejected, and only for some markets
 * (PH/BR) — a rejected VN verification instead reverts to
 * MarketNotStarted with no reason attached.
 */
export interface MarketStatusResult {
  status: MarketStatus;
  rejectReason?: string | null;
  action?: string | null;
}

/** Maps ISO-3166-1 alpha-2 country codes (e.g. "VN", "PH", "BR") to that market's gating status for the user. */
export interface GetMarketsResponse {
  markets: Record<string, MarketStatusResult>;
}

/**
 * Returns the payment/KYC gating status per market for req.userId.
 * Check this (or the equivalent field on getUserById) before letting a
 * user attempt a payment in a given country.
 *
 * @example
 * ```ts
 * const resp = await client.getMarkets({ userId });
 * if (resp.data!.markets['VN']?.status !== MarketApproved) {
 *   throw new Error('VN market not approved for this user');
 * }
 * ```
 */
export async function getMarkets(client: GaianClient, req: GetMarketsRequest): Promise<UserResponse<GetMarketsResponse>> {
  return client.execute<UserResponse<GetMarketsResponse>>({
    method: 'GET',
    endpoint: `/api/v2/users/${encodeURIComponent(req.userId)}/markets`,
  });
}
