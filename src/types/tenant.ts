/** Response from `tenant.getBalance()`. */
export interface TenantBalanceResponse {
  /** Currency code of the balance (e.g. `'USDC'`). */
  currency: string;
  /** Available balance that can be used for pre-funded orders. */
  availableBalance: number;
  /** Wallet address holding the pre-funded balance. */
  walletAddress: string;
  /** Blockchain network of the wallet. */
  chain: string;
}

/** Response from `tenant.getTotalSpent()`. */
export interface TenantTotalSpentResponse {
  /** Cumulative amount spent by this tenant account. */
  totalSpent: number;
  /** Configured spending limit for this account. */
  limit: number;
}

/** Parameters for checking transaction policy for a user in a market. */
export interface CheckPolicyParams {
  [key: string]: unknown;
  /** The user's wallet address. */
  walletAddress: string;
  /** ISO 3166-1 alpha-2 destination country code (e.g. `'VN'`). */
  countryCode: string;
}

/** Per-tier transaction limits. */
export interface PolicyLimits {
  /** Maximum amount per single transaction (in USD equivalent). */
  perTransaction: number;
  /** Maximum cumulative amount per day (in USD equivalent). */
  perDay: number;
}

/** Response from `tenant.checkPolicy()`. */
export interface CheckPolicyResponse {
  /** Whether the user is allowed to transact in the requested market. */
  isAllowed: boolean;
  /**
   * Payment route assigned for this user/market combination.
   * - `1` — standard route
   * - `2` — alternative route (may apply different limits)
   */
  routeId: 1 | 2;
  /** Transaction limits applicable to this user in the requested market. */
  limits: PolicyLimits;
  /**
   * KYC tier for this user.
   * - `'KYC'` — user has completed identity verification.
   * - `'NON_KYC'` — user has not completed KYC; lower limits apply.
   */
  tier: 'KYC' | 'NON_KYC';
  /** Human-readable reason when `isAllowed` is `false`. */
  reason?: string;
}
