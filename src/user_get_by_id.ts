import type { GaianClient } from './client';
import type { UserResponse } from './response';

/**
 * A Gaian v2 platform user. Dates are left as strings (rather than
 * Date) since the API's exact timestamp format isn't guaranteed — parse
 * them yourself if you need Date objects.
 */
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  gender: string;
  dateOfBirth: string;
  nationality: string;
  nationalId: string;
  type: string;
  issueDate: string;
  expiryDate: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  zipCode: string;
  phoneCountryCode: string;
  phoneNumber: string;
  kycStatus: string;
  rejectReason: string;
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
