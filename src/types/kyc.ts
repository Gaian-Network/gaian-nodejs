/** Parameters for generating a hosted KYC verification link. */
export interface GenerateKycLinkParams {
  /** The wallet address of the user to verify. */
  walletAddress: string;
}

/** Response from `kyc.generateLink()`. */
export interface GenerateKycLinkResponse {
  status: boolean;
  message: string;
  /** URL to redirect the user to for Gaian-hosted identity verification. */
  websdkUrl: string;
}

/**
 * Parameters for direct KYC submission.
 *
 * All image fields must be base64 data URLs in the format:
 * `data:image/jpeg;base64,<base64-encoded-content>`
 */
export interface SubmitKycParams {
  /** The user's wallet address. */
  userWalletAddress: string;
  /** The user's email address. */
  userEmail: string;
  firstName: string;
  lastName: string;
  /** ISO 8601 date string, e.g. `'1990-01-15'`. */
  dateOfBirth: string;
  gender: string;
  /** ISO 3166-1 alpha-2 nationality code, e.g. `'VN'`. */
  nationality: string;
  /** ID document type, e.g. `'passport'` or `'national_id'`. */
  type: string;
  /** National ID / passport number. */
  nationalId: string;
  /** ISO 8601 date string. */
  issueDate: string;
  /** ISO 8601 date string. */
  expiryDate: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  zipCode: string;
  /** base64 data URL of the front of the government-issued ID. */
  frontIdImage: string;
  /** base64 data URL of the back of the government-issued ID. */
  backIdImage: string;
  /** base64 data URL of the user holding their ID (selfie with ID). */
  holdIdImage: string;
  phoneNumber: string;
  /** E.164 country calling code prefix, e.g. `'+84'`. */
  phoneCountryCode: string;
}

/** Response from `kyc.submit()`. */
export interface SubmitKycResponse {
  status: boolean;
  message: string;
  data: {
    kycStatus: string;
  };
}
