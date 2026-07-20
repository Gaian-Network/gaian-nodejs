import type { GaianClient } from './client';
import type { UserResponse } from './response';
import type { WalletInfo } from './wallet_list';

/** Links a new wallet to a user. chain is optional — omit it if the wallet isn't chain-specific. */
export interface CreateWalletRequest {
  userId: string;
  address: string;
  chain?: string;
}

/**
 * The wallet that was just linked.
 *
 * Note: per the current openapi spec this response is a bare object,
 * not wrapped in the usual envelope like every sibling user-service
 * endpoint — worth re-verifying against a live v2 environment once
 * available.
 */
export type CreateWalletResponse = WalletInfo;

/**
 * Links a new wallet to req.userId. The first wallet added for a user
 * becomes primary automatically; use listWallets to see all linked
 * wallets and which one is primary.
 *
 * @example
 * ```ts
 * const resp = await client.createWallet({ userId, address: '0xWalletAddress', chain: 'base' });
 * ```
 */
export async function createWallet(
  client: GaianClient,
  req: CreateWalletRequest,
): Promise<UserResponse<CreateWalletResponse>> {
  return client.execute<UserResponse<CreateWalletResponse>>({
    method: 'POST',
    endpoint: `/api/v2/users/${encodeURIComponent(req.userId)}/wallets`,
    params: { address: req.address, chain: req.chain },
  });
}
