import type { GaianClient } from './client';
import type { UserResponse } from './response';
import type { DocumentType, Gender, NationalityCode, OccupationCode } from './kyc_enums';

/**
 * Carries all fields for direct KYC submission (no hosted flow — see
 * generateKycLink for that alternative). gender, type, occupation, and
 * nationality are constrained to the enum types defined in
 * kyc_enums.ts, matching the values the API accepts.
 */
export interface SubmitKycRequest {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  gender: Gender;
  dateOfBirth: string;
  nationality: NationalityCode;
  nationalId: string;
  type: DocumentType;
  issueDate?: string;
  expiryDate: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  zipCode?: string;
  countryOfResidence: string;
  occupation: OccupationCode;
  phoneCountryCode: string;
  phoneNumber: string;
  frontIdImage?: string;
  backIdImage?: string;
  holdIdImage?: string;
}

/**
 * Returned immediately after submission — kycStatus reflects the
 * initial state (typically "PROCESSING"), not the final verification
 * result. Poll getUserById or getMarkets to track progress.
 */
export interface SubmitKycResponse {
  userId: string;
  email: string;
  kycStatus: string;
}

/**
 * Submits KYC information directly for req.userId, bypassing the
 * hosted Didit redirect flow (see generateKycLink for that
 * alternative). Verification itself is processed asynchronously — this
 * call only confirms the submission was accepted.
 *
 * @example
 * ```ts
 * const resp = await client.submitKyc({
 *   userId,
 *   firstName: 'Nguyen',
 *   lastName: 'Van A',
 *   email: 'user@example.com',
 *   gender: 'male',
 *   dateOfBirth: '1990-01-15',
 *   nationality: 'VN',
 *   nationalId: '012345678901',
 *   type: 'ID_CARD',
 *   expiryDate: '2025-01-01',
 *   addressLine1: '123 Le Loi',
 *   city: 'Ho Chi Minh City',
 *   countryOfResidence: 'VN',
 *   occupation: 'OCC9',
 *   phoneCountryCode: '+84',
 *   phoneNumber: '912345678',
 * });
 * ```
 */
export async function submitKyc(
  client: GaianClient,
  req: SubmitKycRequest,
): Promise<UserResponse<SubmitKycResponse>> {
  const { userId, ...body } = req;
  return client.execute<UserResponse<SubmitKycResponse>>({
    method: 'POST',
    endpoint: `/api/v2/users/${encodeURIComponent(userId)}/kyc`,
    params: body,
  });
}
