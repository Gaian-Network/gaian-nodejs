import type { HttpClient } from '../HttpClient';
import type {
  TenantBalanceResponse,
  TenantTotalSpentResponse,
  CheckPolicyParams,
  CheckPolicyResponse,
} from '../types';

/**
 * Tenant (partner account) management endpoints.
 *
 * These endpoints operate at the API-key level, not on individual users.
 * Use them to monitor your account balance, spending, and transaction policies.
 *
 * Access via `gaian.tenant.*`.
 */
export class TenantResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Get the current pre-funded balance for this tenant account.
   *
   * @param currency - Optional currency code to filter the balance (e.g. `'USDC'`).
   *   Returns the default balance when omitted.
   */
  getBalance(currency?: string): Promise<TenantBalanceResponse> {
    return this.http.get('payment', 'api/v1/tenant/balance', currency ? { currency } : undefined);
  }

  /**
   * Get the total amount spent by this tenant account.
   *
   * Returns cumulative spend and the configured spending limit so you can
   * track utilisation.
   */
  getTotalSpent(): Promise<TenantTotalSpentResponse> {
    return this.http.get('payment', 'api/v1/tenant/total-spent');
  }

  /**
   * Check whether a user is allowed to transact in a given country.
   *
   * Call this before placing an order to get the applicable transaction
   * limits and determine whether KYC is required for the user.
   *
   * @param params.walletAddress - The user's wallet address.
   * @param params.countryCode - ISO 3166-1 alpha-2 country code (e.g. `'VN'`).
   */
  checkPolicy(params: CheckPolicyParams): Promise<CheckPolicyResponse> {
    return this.http.get('payment', 'api/v1/checkPolicy', params);
  }
}
