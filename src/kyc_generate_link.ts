import type { GaianClient } from './client';
import type { UserResponse } from './response';

/**
 * Identifies the user to start a hosted KYC session for. callbackUrl is
 * optional — the Didit flow redirects there on completion; leave it
 * unset to skip the redirect.
 */
export interface GenerateKycLinkRequest {
  userId: string;
  callbackUrl?: string;
}

/** Carries the hosted session URL to redirect the user to. */
export interface GenerateKycLinkResponse {
  url: string;
}

/**
 * Creates a hosted Didit KYC session URL for req.userId. callbackUrl is
 * optional. The URL is time-limited — use it immediately, do not cache
 * it. Use submitKyc instead if you'd rather collect and submit KYC
 * information directly, without the hosted redirect flow.
 *
 * @example
 * ```ts
 * const resp = await client.generateKycLink({ userId });
 * redirectTo(resp.data!.url);
 * ```
 */
export async function generateKycLink(
  client: GaianClient,
  req: GenerateKycLinkRequest,
): Promise<UserResponse<GenerateKycLinkResponse>> {
  return client.execute<UserResponse<GenerateKycLinkResponse>>({
    method: 'POST',
    endpoint: `/api/v2/users/${encodeURIComponent(req.userId)}/kyc-url`,
    params: { callbackUrl: req.callbackUrl },
  });
}
