import type { GaianClient } from './client';
import type { UserResponse } from './response';

/** Identifies the user whose KYC requirements to check. */
export interface GetMarketRequirementsRequest {
  userId: string;
}

/** KYC field names (as used in SubmitKycRequest) one market needs, and the subset the user has not provided yet. */
export interface MarketKycRequirement {
  requiredFields: string[];
  missingFields: string[];
}

/** Maps ISO-3166-1 alpha-2 country codes (e.g. "VN", "PH") to that market's KYC requirements for the user. */
export interface GetMarketRequirementsResponse {
  markets: Record<string, MarketKycRequirement>;
}

/**
 * Returns, per market, which KYC fields are required and which of them
 * req.userId is still missing. Use it to decide what to collect before
 * calling submitKyc or updateKyc.
 *
 * @example
 * ```ts
 * const resp = await client.getMarketRequirements({ userId });
 * console.log(resp.data!.markets['VN']?.missingFields);
 * ```
 */
export async function getMarketRequirements(
  client: GaianClient,
  req: GetMarketRequirementsRequest,
): Promise<UserResponse<GetMarketRequirementsResponse>> {
  return client.execute<UserResponse<GetMarketRequirementsResponse>>({
    method: 'GET',
    endpoint: `/api/v2/users/${encodeURIComponent(req.userId)}/markets/requirements`,
  });
}
