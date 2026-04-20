import type { HttpClient } from '../HttpClient';
import type {
  GenerateKycLinkParams,
  GenerateKycLinkResponse,
  SubmitKycParams,
  SubmitKycResponse,
} from '../types';

/**
 * KYC (Know Your Customer) verification endpoints.
 *
 * Gaian supports two KYC flows:
 * 1. **Hosted link** — redirect the user to a Gaian-hosted verification page (`generateLink`).
 * 2. **Direct submission** — collect the documents in your own UI and submit them (`submit`).
 *
 * Access via `gaian.kyc.*`.
 */
export class KycResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Generate a hosted KYC verification URL for the given wallet.
   *
   * Redirect the user to the returned `websdkUrl`. Gaian handles the
   * identity check flow and notifies you via webhook when complete.
   *
   * @param params.walletAddress - The wallet address of the user to verify.
   */
  generateLink(params: GenerateKycLinkParams): Promise<GenerateKycLinkResponse> {
    return this.http.post('user', 'api/v1/kyc/link', params);
  }

  /**
   * Submit KYC information directly, without the hosted page.
   *
   * Use this when you have collected identity documents in your own UI.
   * All image fields must be base64 data URLs (`data:image/jpeg;base64,…`).
   *
   * @param params - Full identity data including government ID images.
   */
  submit(params: SubmitKycParams): Promise<SubmitKycResponse> {
    return this.http.post('user', 'api/v1/submit-kyc-information', params);
  }
}
