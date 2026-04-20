import type { HttpClient } from '../HttpClient';
import type { CalculateExchangeParams, CalculateExchangeResponse } from '../types';

/**
 * Exchange rate endpoints.
 *
 * Access via `gaian.exchange.*`.
 */
export class ExchangeResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Calculate the crypto-to-fiat exchange rate for a given amount.
   *
   * Call this before placing an order to show the user the estimated fiat
   * amount they will receive. Rates are indicative and may shift slightly
   * by the time the order is placed.
   *
   * @param params.amount - Amount of stablecoin to convert.
   * @param params.country - ISO 3166-1 alpha-2 country code of the recipient (e.g. `'VN'`).
   * @param params.chain - Blockchain network the funds will travel over.
   * @param params.token - Stablecoin to exchange (`'USDC'` or `'USDT'`).
   */
  calculate(params: CalculateExchangeParams): Promise<CalculateExchangeResponse> {
    return this.http.post('payment', 'api/v1/calculateExchange', params);
  }
}
