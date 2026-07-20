import type { GaianClient } from './client';
import type { UserResponse } from './response';
import type { User } from './user_get_by_id';

/** Identifies a user by one of their linked wallet addresses. */
export interface GetUserByWalletRequest {
  walletAddress: string;
}

/** The full user record. */
export type GetUserByWalletResponse = User;

/**
 * Retrieves a user by req.walletAddress. Use getUserById if you already
 * have the user's ID — it's a more direct lookup.
 *
 * @example
 * ```ts
 * const resp = await client.getUserByWallet({ walletAddress });
 * ```
 */
export async function getUserByWallet(
  client: GaianClient,
  req: GetUserByWalletRequest,
): Promise<UserResponse<GetUserByWalletResponse>> {
  return client.execute<UserResponse<GetUserByWalletResponse>>({
    method: 'GET',
    endpoint: `/api/v2/users/wallet/${encodeURIComponent(req.walletAddress)}`,
  });
}
