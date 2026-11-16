import type { GaianClient } from './client';
import type { UserResponse } from './response';

/** Identifies the user and carries the share token issued by the KYC provider for an already-completed verification. */
export interface ImportSharedKycRequest {
  userId: string;
  shareToken: string;
}

/** The imported KYC session. status is the provider's own label (e.g. "Approved", "In Review"), not a fixed enum. */
export interface ImportSharedKycResponse {
  sessionId: string;
  status: string;
}

/**
 * Imports a KYC verification that req.userId already completed with
 * another integrator, identified by req.shareToken. Returns a 409 if
 * the verification was already imported.
 *
 * @example
 * ```ts
 * const resp = await client.importSharedKyc({ userId, shareToken });
 * console.log(resp.data!.sessionId, resp.data!.status);
 * ```
 */
export async function importSharedKyc(
  client: GaianClient,
  req: ImportSharedKycRequest,
): Promise<UserResponse<ImportSharedKycResponse>> {
  return client.execute<UserResponse<ImportSharedKycResponse>>({
    method: 'POST',
    endpoint: `/api/v2/users/${encodeURIComponent(req.userId)}/kyc/import-shared`,
    params: { shareToken: req.shareToken },
  });
}
