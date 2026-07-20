import type { GaianClient } from './client';
import type { PaymentResponse } from './response';

/** Specifies the market to list direct-transfer banks for. country is an ISO-3166-1 alpha-2 code (e.g. "VN"). */
export interface ListBanksRequest {
  country: string;
}

/** One bank supporting direct transfer. */
export interface Bank {
  /** Display row number only — not a stable identifier. */
  id: number;
  /** Transfer BIN — pass this to quoteDirect/quoteDirectPrefund/verifyAccount. */
  code: string;
  name: string;
}

/** The set of banks available for direct transfer in the requested country. */
export interface ListBanksResponse {
  country: string;
  banks: Bank[];
}

/**
 * Returns the banks supporting direct transfer in req.country.
 * Production only — not available in sandbox. Call this first in the
 * direct-bank-transfer flow to get a bank's code, which verifyAccount
 * and quoteDirect/quoteDirectPrefund both need.
 *
 * @example
 * ```ts
 * const resp = await client.listBanks({ country: 'VN' });
 * for (const b of resp.data!.banks) {
 *   console.log(b.code, b.name);
 * }
 * ```
 */
export async function listBanks(client: GaianClient, req: ListBanksRequest): Promise<PaymentResponse<ListBanksResponse>> {
  return client.execute<PaymentResponse<ListBanksResponse>>({
    method: 'GET',
    endpoint: '/api/v2/banks',
    params: { country: req.country },
  });
}
