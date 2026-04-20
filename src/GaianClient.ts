import { HttpClient } from './HttpClient';
import { UsersResource } from './resources/UsersResource';
import { KycResource } from './resources/KycResource';
import { PaymentsResource } from './resources/PaymentsResource';
import { ExchangeResource } from './resources/ExchangeResource';
import { QrResource } from './resources/QrResource';
import { TenantResource } from './resources/TenantResource';
import type { Environment } from './types';

const BASE_URLS: Record<Environment, { user: string; payment: string }> = {
  sandbox: {
    user: 'https://dev-user.gaian-dev.network',
    payment: 'https://dev-payments.gaian-dev.network',
  },
  production: {
    user: 'https://user.gaian-dev.network',
    payment: 'https://payments.gaian-dev.network',
  },
};

/**
 * Options for initializing the Gaian SDK client.
 */
export interface GaianClientOptions {
  /** Your API key — keep this secret, never expose it in client-side code. */
  apiKey: string;
  /**
   * Target environment.
   * - `'sandbox'` — safe for testing, no real money moves.
   * - `'production'` — live environment, real transactions.
   * Defaults to `'sandbox'`.
   */
  environment?: Environment;
  /** Override base URLs — useful for local proxies or automated tests. */
  baseUrls?: {
    user?: string;
    payment?: string;
  };
  /** Request timeout in milliseconds. Defaults to 30 000 ms. */
  timeoutMs?: number;
}

/**
 * Main entry point for the Gaian Network SDK.
 *
 * Instantiate once per API key and reuse across your application.
 *
 * @example
 * ```ts
 * import { GaianClient } from '@gaian-network/sdk';
 *
 * const gaian = new GaianClient({
 *   apiKey: process.env.GAIAN_API_KEY!,
 *   environment: 'sandbox',
 * });
 *
 * // Register a user
 * const result = await gaian.users.register({ walletAddress: '0xABC…' });
 *
 * // Place a payment order
 * const order = await gaian.payments.placeOrder({ … });
 * ```
 */
export class GaianClient {
  /** User registration and order-history endpoints. */
  readonly users: UsersResource;
  /** KYC link generation and manual KYC submission. */
  readonly kyc: KycResource;
  /** Payment order placement, verification, and status polling. */
  readonly payments: PaymentsResource;
  /** Crypto-to-fiat exchange rate calculation. */
  readonly exchange: ExchangeResource;
  /** QR code parsing. */
  readonly qr: QrResource;
  /** Tenant balance, spend reporting, and policy checks. */
  readonly tenant: TenantResource;

  constructor(options: GaianClientOptions) {
    const env = options.environment ?? 'sandbox';
    const defaults = BASE_URLS[env];

    const http = new HttpClient({
      apiKey: options.apiKey,
      userApiBaseUrl: options.baseUrls?.user ?? defaults.user,
      paymentApiBaseUrl: options.baseUrls?.payment ?? defaults.payment,
      ...(options.timeoutMs !== undefined && { timeoutMs: options.timeoutMs }),
    });

    this.users = new UsersResource(http);
    this.kyc = new KycResource(http);
    this.payments = new PaymentsResource(http);
    this.exchange = new ExchangeResource(http);
    this.qr = new QrResource(http);
    this.tenant = new TenantResource(http);
  }
}
