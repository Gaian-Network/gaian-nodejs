import type { GaianClient } from './client';
import type { UserResponse } from './response';

/** createUser has no parameters — the user record starts empty and is filled in later via submitKyc/updateKyc and createWallet. */
export type CreateUserRequest = Record<string, never>;

/** Holds the server-generated ID for the new user. */
export interface CreateUserResponse {
  userId: string;
}

/**
 * Creates a new user and returns its userId. v2 no longer links a
 * wallet or any KYC data at registration time — call createWallet and
 * submitKyc/generateKycLink afterward using the returned userId.
 *
 * @example
 * ```ts
 * const resp = await client.createUser();
 * const userId = resp.data!.userId;
 * ```
 */
export async function createUser(
  client: GaianClient,
  _req?: CreateUserRequest,
): Promise<UserResponse<CreateUserResponse>> {
  return client.execute<UserResponse<CreateUserResponse>>({
    method: 'POST',
    endpoint: '/api/v2/users',
  });
}
