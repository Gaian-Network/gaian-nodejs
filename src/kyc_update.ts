import type { GaianClient } from './client';
import type { UserResponse } from './response';
import type { DocumentType } from './kyc_enums';

/**
 * Partially updates previously submitted KYC information for a user.
 * Every body field is optional — only the fields you set are sent and
 * updated; omitted fields keep their current value. Use submitKyc for
 * the initial submission instead.
 */
export interface UpdateKycRequest {
  userId: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  nationalId?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female';
  nationality?: string;
  type?: DocumentType;
  issueDate?: string;
  expiryDate?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  countryOfResidence?: string;
  occupation?: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
  frontIdImage?: string;
  backIdImage?: string;
  holdIdImage?: string;
  /** KYC report document as a data URI, e.g. `data:application/pdf;base64,...`. */
  kycReport?: string;
}

/** Mirrors the user's full KYC record back after the update is applied, alongside the resulting kycStatus. A field the user never provided is null. */
export interface UpdateKycResponse {
  userId: string;
  kycStatus: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  nationality: string | null;
  type: string | null;
  nationalId: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  countryOfResidence: string | null;
  occupation: string | null;
  phoneNumber: string | null;
  phoneCountryCode: string | null;
}

/**
 * Applies a partial update to req.userId's previously submitted KYC
 * information. Returns a 409 if the new email or nationalId is already
 * in use by another user.
 *
 * @example
 * ```ts
 * const resp = await client.updateKyc({ userId, email: 'updated@example.com' });
 * ```
 */
export async function updateKyc(
  client: GaianClient,
  req: UpdateKycRequest,
): Promise<UserResponse<UpdateKycResponse>> {
  const { userId, ...body } = req;
  return client.execute<UserResponse<UpdateKycResponse>>({
    method: 'PATCH',
    endpoint: `/api/v2/users/${encodeURIComponent(userId)}/kyc`,
    params: body,
  });
}
