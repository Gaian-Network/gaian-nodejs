import type { GaianClient } from './client';
import type { PaymentResponse } from './response';

/** Both filters are optional. Omit country to get every supported country; settlementCurrency defaults to USDC on the server. */
export interface GetExchangeRatesRequest {
  country?: string;
  settlementCurrency?: string;
}

/** One indicative rate. exchangeRate is fiat units per 1 settlement token, a decimal string with 4 decimal places. */
export interface ExchangeRate {
  country: string;
  fiatCurrency: string;
  settlementCurrency: string;
  routeId: number;
  exchangeRate: string;
  capturedAt: string;
}

/** Indicative rates. A country missing from rates is not quotable right now. */
export interface GetExchangeRatesResponse {
  indicativeOnly: boolean;
  rates: ExchangeRate[];
}

/**
 * Returns indicative exchange rates. These are not binding: only quote
 * (and its variants) locks the rate an order settles at.
 *
 * @example
 * ```ts
 * const resp = await client.getExchangeRates({ country: 'VN', settlementCurrency: 'USDC' });
 * console.log(resp.data!.rates[0]?.exchangeRate);
 * ```
 */
export async function getExchangeRates(
  client: GaianClient,
  req: GetExchangeRatesRequest = {},
): Promise<PaymentResponse<GetExchangeRatesResponse>> {
  return client.execute<PaymentResponse<GetExchangeRatesResponse>>({
    method: 'GET',
    endpoint: '/api/v2/exchange-rate',
    params: { country: req.country, settlementCurrency: req.settlementCurrency },
  });
}
