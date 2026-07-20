import type { GaianClient } from './client';
import type { UserResponse } from './response';

/** Identifies the user whose linked wallets to list. */
export interface ListWalletsRequest {
  userId: string;
}

/** Describes one wallet linked to a user. */
export interface WalletInfo {
  address: string;
  chain: string;
  isPrimary: boolean;
}

/** The list of wallets linked to a user. There's no pagination on this endpoint — it always returns the full list. */
export type ListWalletsResponse = WalletInfo[];

/**
 * Returns all wallets linked to req.userId. Use createWallet to link a
 * new one — the first wallet added becomes primary automatically.
 *
 * @example
 * ```ts
 * const resp = await client.listWallets({ userId });
 * for (const w of resp.data ?? []) {
 *   console.log(w.address, w.chain, w.isPrimary);
 * }
 * ```
 */
export async function listWallets(
  client: GaianClient,
  req: ListWalletsRequest,
): Promise<UserResponse<ListWalletsResponse>> {
  return client.execute<UserResponse<ListWalletsResponse>>({
    method: 'GET',
    endpoint: `/api/v2/users/${encodeURIComponent(req.userId)}/wallets`,
  });
}
