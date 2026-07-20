import type { GaianClient } from './client';
import type { PaymentResponse } from './response';

/** Identifies a beneficiary bank account to verify before creating a direct quote. code is a bank BIN from listBanks. */
export interface VerifyAccountRequest {
  accountNumber: string;
  code: string;
  country: string;
}

/**
 * The result of verifying a bank account.
 *
 * A failed verification (bad account number) is NOT an error: it comes
 * back as HTTP 200 with valid=false and accountName=null. Check valid,
 * not just whether the call threw, before proceeding to quoteDirect.
 */
export interface VerifyAccountResponse {
  country: string;
  accountNumber: string;
  code: string;
  valid: boolean;
  accountName: string | null;
}

/**
 * Checks a beneficiary bank account before creating a direct quote.
 * Production only — not available in sandbox. Recommended (not
 * required) before quoteDirect/quoteDirectPrefund. Any beneficiaryName
 * passed later in a quote request is ignored — this call's accountName
 * always wins.
 *
 * @example
 * ```ts
 * const resp = await client.verifyAccount({
 *   accountNumber: '0123456789',
 *   code: bankCode, // from listBanks
 *   country: 'VN',
 * });
 * if (!resp.data!.valid) {
 *   throw new Error('invalid bank account');
 * }
 * ```
 */
export async function verifyAccount(
  client: GaianClient,
  req: VerifyAccountRequest,
): Promise<PaymentResponse<VerifyAccountResponse>> {
  return client.execute<PaymentResponse<VerifyAccountResponse>>({
    method: 'POST',
    endpoint: '/api/v2/accounts/verify',
    params: { ...req },
  });
}
