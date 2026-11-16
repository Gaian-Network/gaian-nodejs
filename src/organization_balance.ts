import type { GaianClient } from './client';
import type { UserResponse } from './response';

/** No parameters — balance is looked up for whichever tenant the API key belongs to. */
export type GetOrganizationBalanceRequest = Record<string, never>;

/** The tenant's prefund balance. All amounts are decimal strings (not number) to avoid precision loss. walletAddress and chain say where to top the balance up. */
export interface GetOrganizationBalanceResponse {
  currency: string;
  availableBalance: string;
  totalSpent: string;
  pendingSettlement: string;
  walletAddress: string | null;
  chain: string | null;
}

/**
 * Returns the prefund balance for the tenant that owns the API key used
 * to sign the request. It's restricted to tenants on the prefund
 * billing model — expect a 400 error if the tenant isn't
 * prefund-enabled (see placePrefundedOrder/quotePrefund for the flow
 * this balance is drawn from).
 *
 * Note: unlike the other payments-group endpoints in this SDK
 * (quote/placeOrder/verifyOrder/getOrderStatus/parseQr), this one
 * returns the User-service-style envelope (UserResponse), not
 * PaymentResponse.
 *
 * @example
 * ```ts
 * const resp = await client.getOrganizationBalance();
 * console.log(`${resp.data!.availableBalance} ${resp.data!.currency} available`);
 * ```
 */
export async function getOrganizationBalance(
  client: GaianClient,
  _req?: GetOrganizationBalanceRequest,
): Promise<UserResponse<GetOrganizationBalanceResponse>> {
  return client.execute<UserResponse<GetOrganizationBalanceResponse>>({
    method: 'GET',
    endpoint: '/api/v2/organization/me/balance',
  });
}
