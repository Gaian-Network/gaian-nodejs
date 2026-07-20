import type { GaianClient } from './client';
import type { PaymentResponse } from './response';

/** Carries a raw QR payment string to decode. country is an optional ISO-3166-1 alpha-2 hint; omit it to auto-detect from the QR's bank BIN. */
export interface ParseQrRequest {
  qrString: string;
  country?: string;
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

/** The decoded QR content. */
export type ParseQrResponse = QRInfo;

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
    params: { qrString: req.qrString, country: req.country },
  });
}
