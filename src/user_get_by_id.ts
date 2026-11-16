import type { GaianClient } from './client';
import type { UserResponse } from './response';

/**
 * A Gaian v2 platform user. Every field except id is absent or null
 * until the user has provided it (a new user has only an id). Dates
 * are left as strings (rather than Date) since the API's exact
 * timestamp format isn't guaranteed.
 */
export interface User {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  nationality?: string | null;
  nationalId?: string | null;
  type?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  phoneCountryCode?: string | null;
  phoneNumber?: string | null;
  kycStatus?: string | null;
  rejectReason?: string | null;
}

/** Identifies a user by their server-generated ID. */
export interface GetUserByIdRequest {
  userId: string;
}

/** The full user record. */
export type GetUserByIdResponse = User;

/**
 * Retrieves a user by req.userId (the ID returned by createUser). Use
 * getUserByWallet if you only have a wallet address.
 *
 * @example
 * ```ts
 * const resp = await client.getUserById({ userId });
 * console.log(resp.data!.kycStatus);
 * ```
 */
export async function getUserById(
  client: GaianClient,
  req: GetUserByIdRequest,
): Promise<UserResponse<GetUserByIdResponse>> {
  return client.execute<UserResponse<GetUserByIdResponse>>({
    method: 'GET',
    endpoint: `/api/v2/users/${encodeURIComponent(req.userId)}`,
  });
}
