import type { GaianClient } from './client';
import { omitEmptyStrings } from './request';
import type { PaymentResponse } from './response';

/** Phone-payment rail for Peru. Only used when the country is PE. */
export type QrNetwork = 'YAPE' | 'PLIN';

export const QrNetworkYape: QrNetwork = 'YAPE';
export const QrNetworkPlin: QrNetwork = 'PLIN';

/**
 * Carries a raw QR payment string to decode. country is an optional
 * ISO-3166-1 alpha-2 hint; omit it to auto-detect from the QR's bank BIN.
 * Some markets (BR, AR, PE, BO) answer 400 `IDENTITY_REQUIRED` unless
 * one of userId, email or walletAddress identifies the payer.
 */
export interface ParseQrRequest {
  qrString: string;
  country?: string;
  network?: QrNetwork;
  userId?: string;
  email?: string;
  walletAddress?: string;
}

/** The parsed content of a QR payment code, shared by parseQr and the QR-based quote/quotePrefund responses. */
export interface QRInfo {
  isValid: boolean;
  encodedString: string;
  country: string;
  qrProvider: string;
  bankBin: string;
  accountNumber: string;
  amount?: number | null;
  currency?: string | null;
  purpose?: string | null;
  beneficiaryName: string;
  detailedQrInfo?: Record<string, unknown>;
}

/** The decoded QR content. bankName is the human-readable bank or wallet name when the QR carries one. */
export interface ParseQrResponse extends QRInfo {
  bankName?: string | null;
}

/**
 * Decodes a QR payment code (EMVCO-standard QR from Vietnam, Thailand,
 * and other supported markets) without creating a quote or reserving
 * routing. Call quote/quoteDirect afterward to actually price and
 * reserve the payment.
 *
 * @example
 * ```ts
 * const resp = await client.parseQr({ qrString });
 * console.log(resp.data!.bankBin, resp.data!.accountNumber);
 * ```
 */
export async function parseQr(client: GaianClient, req: ParseQrRequest): Promise<PaymentResponse<ParseQrResponse>> {
  return client.execute<PaymentResponse<ParseQrResponse>>({
    method: 'POST',
    endpoint: '/api/v2/parseQr',
    params: omitEmptyStrings(req, ['network', 'userId', 'email', 'walletAddress']),
  });
}
