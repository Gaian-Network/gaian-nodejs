import type { HttpClient } from '../HttpClient';
import type { ParseQrParams, ParseQrResponse } from '../types';

/**
 * QR code parsing endpoints.
 *
 * Access via `gaian.qr.*`.
 */
export class QrResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Parse a payment QR code string and extract recipient bank/wallet details.
   *
   * Use this to validate a QR code and preview recipient information before
   * calling `payments.placeOrder`.
   *
   * @param params.qrString - Raw string scanned from the payment QR code.
   * @param params.country - ISO 3166-1 alpha-2 country code hint (e.g. `'VN'`).
   *   Providing this improves parsing accuracy for country-specific QR formats.
   */
  parse(params: ParseQrParams): Promise<ParseQrResponse> {
    return this.http.post('payment', 'api/v1/parseQr', params);
  }
}
