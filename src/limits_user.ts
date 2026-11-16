import type { GaianClient } from './client';
import type { PaymentResponse } from './response';

/** Identifies the user. country is an optional ISO-3166-1 alpha-2 filter; omit it to get every configured country. */
export interface GetUserLimitsRequest {
  userId: string;
  country?: string;
}

/** The user's rolling 24h spend in USD, one bucket across all countries. */
export interface UserDailySpend {
  spentUsd: number;
  windowStart: string;
  windowEnd: string;
}

/** The user's transaction-count allowance. retryAfterSeconds is 0 while a slot is free. */
export interface UserVelocityLimit {
  enabled: boolean;
  maxPerWindow: number;
  windowSeconds: number;
  usedInWindow: number;
  remaining: number;
  retryAfterSeconds: number;
}

/** The user's weekly cap in USD (UTC Monday to Monday, completed orders only). */
export interface UserWeeklyLimit {
  capUsd: number;
  spentUsd: number;
  remainingUsd: number;
  windowStart: string;
  windowEnd: string;
}

/** The user's remaining allowance in one country. USD amounts are JSON numbers as the API sends them — informational, not for ledger math. */
export interface UserCountryLimit {
  country: string;
  supported: boolean;
  kycVerified: boolean;
  canTransact: boolean;
  /** null when no daily limit applies. */
  maxPerDayUsd?: number | null;
  /** null when no daily limit applies. */
  dailyRemainingUsd?: number | null;
  /** null when no weekly cap applies. */
  weekly?: UserWeeklyLimit | null;
  /** The largest order the user can place right now, in USD. 0 means the allowance is used up. */
  maxNextTransactionUsd: number;
}

/** A user's limits: daily spend, velocity, and one entry per country. */
export interface GetUserLimitsResponse {
  userId: string | null;
  daily: UserDailySpend;
  velocity: UserVelocityLimit;
  countries: UserCountryLimit[];
}

/**
 * Returns how much req.userId can still spend, per country, and the
 * remaining transaction-count allowance. Check
 * `countries[n].canTransact` and `maxNextTransactionUsd` before quoting.
 *
 * @example
 * ```ts
 * const resp = await client.getUserLimits({ userId, country: 'VN' });
 * console.log(resp.data!.countries[0]?.maxNextTransactionUsd);
 * ```
 */
export async function getUserLimits(
  client: GaianClient,
  req: GetUserLimitsRequest,
): Promise<PaymentResponse<GetUserLimitsResponse>> {
  return client.execute<PaymentResponse<GetUserLimitsResponse>>({
    method: 'GET',
    endpoint: '/api/v2/limits/user',
    params: { userId: req.userId, country: req.country },
  });
}
