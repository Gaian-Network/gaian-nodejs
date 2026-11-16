import { GaianError } from './errors';
import { buildQuery, type InternalRequest } from './request';
import { buildHeaders, canonicalBody, canonicalPath } from './signer';

import { createUser, type CreateUserRequest, type CreateUserResponse } from './user_create';
import { getUserById, type GetUserByIdRequest, type GetUserByIdResponse } from './user_get_by_id';
import { getUserByWallet, type GetUserByWalletRequest, type GetUserByWalletResponse } from './user_get_by_wallet';
import { listUserOrders, type ListUserOrdersRequest, type ListUserOrdersResponse } from './user_list_orders';
import { getMarkets, type GetMarketsRequest, type GetMarketsResponse } from './user_markets';
import {
  getMarketRequirements,
  type GetMarketRequirementsRequest,
  type GetMarketRequirementsResponse,
} from './user_market_requirements';
import {
  getPaymentMethods,
  type GetPaymentMethodsRequest,
  type GetPaymentMethodsResponse,
} from './user_payment_methods';
import { getUserOrder, type GetUserOrderRequest, type GetUserOrderResponse } from './user_order';
import { createWallet, type CreateWalletRequest, type CreateWalletResponse } from './wallet_create';
import { listWallets, type ListWalletsRequest, type ListWalletsResponse } from './wallet_list';
import { submitKyc, type SubmitKycRequest, type SubmitKycResponse } from './kyc_submit';
import { updateKyc, type UpdateKycRequest, type UpdateKycResponse } from './kyc_update';
import { generateKycLink, type GenerateKycLinkRequest, type GenerateKycLinkResponse } from './kyc_generate_link';
import { importSharedKyc, type ImportSharedKycRequest, type ImportSharedKycResponse } from './kyc_import_shared';
import {
  getOrganizationBalance,
  type GetOrganizationBalanceRequest,
  type GetOrganizationBalanceResponse,
} from './organization_balance';
import { quote, type QuoteRequest, type QuoteResponse } from './payment_quote';
import { quoteDirect, type QuoteDirectRequest, type QuoteDirectResponse } from './payment_quote_direct';
import { quotePrefund, type QuotePrefundRequest, type QuotePrefundResponse } from './payment_quote_prefund';
import {
  quoteDirectPrefund,
  type QuoteDirectPrefundRequest,
  type QuoteDirectPrefundResponse,
} from './payment_quote_direct_prefund';
import { placeOrder, type PlaceOrderRequest, type PlaceOrderResponse } from './payment_place_order';
import {
  placePrefundedOrder,
  type PlacePrefundedOrderRequest,
  type PlacePrefundedOrderResponse,
} from './payment_place_prefunded_order';
import { parseQr, type ParseQrRequest, type ParseQrResponse } from './payment_parse_qr';
import { verifyOrder, type VerifyOrderRequest, type VerifyOrderResponse } from './payment_verify_order';
import { getOrderStatus, type GetOrderStatusRequest, type GetOrderStatusResponse } from './payment_get_order_status';
import { listBanks, type ListBanksRequest, type ListBanksResponse } from './bank_list';
import { verifyAccount, type VerifyAccountRequest, type VerifyAccountResponse } from './bank_verify_account';
import { getUserLimits, type GetUserLimitsRequest, type GetUserLimitsResponse } from './limits_user';
import { getExchangeRates, type GetExchangeRatesRequest, type GetExchangeRatesResponse } from './exchange_rate';

/**
 * Target environment shortcut for baseUrl. This is a TS-only convenience
 * on top of gaian-go's NewClient, which always takes a raw baseURL with
 * no environment concept — see BASE_URLS below for the URLs it expands to.
 */
export type Environment = 'sandbox' | 'production';

/** Base URLs per Environment. See gaian-go's README "Environments" table — kept in sync with it. */
const BASE_URLS: Record<Environment, string> = {
  sandbox: 'https://sandbox.gaian.network',
  production: 'https://api.gaian.network',
};

/** Sent as the User-Agent header on every request. Mirrors gaian-go's UserArgent const (name intentionally not carried over — that's a typo in the Go source). */
const USER_AGENT = 'gaian-nodejs-sdk';

/** Mirrors gaian-go's Logger interface. Implement this to route debug output (see GaianClientOptions.debug) somewhere other than the console. */
export interface Logger {
  info(msg: string, ...args: unknown[]): void;
  error(msg: string, ...args: unknown[]): void;
  debug(msg: string, ...args: unknown[]): void;
}

const consoleLogger: Logger = {
  info: (msg, ...args) => console.info(msg, ...args),
  error: (msg, ...args) => console.error(msg, ...args),
  debug: (msg, ...args) => console.debug(msg, ...args),
};

/** Mirrors gaian-go's HTTPClient interface — how you inject timeouts, proxies, or a mock in tests (see GaianClientOptions.fetch / WithHTTPClient in Go). */
export type FetchLike = typeof fetch;

/**
 * Options for initializing the Gaian v2 SDK client.
 */
export interface GaianClientOptions {
  /** Public API key, from the Client Admin Portal. */
  apiKey: string;
  /** HMAC secret paired with apiKey — shown only once at creation, keep it server-side only. */
  secretKey: string;
  /**
   * Target environment.
   * - `'sandbox'` — safe for testing, no real money moves.
   * - `'production'` — live environment, real transactions.
   * Defaults to `'sandbox'`.
   */
  environment?: Environment;
  /** Override the base URL — useful for local proxies or automated tests. */
  baseUrl?: string;
  /** Custom fetch implementation — how you inject timeouts/proxies/mocks. Defaults to global fetch. */
  fetch?: FetchLike;
  /** Optional logger for debug output. Defaults to console. */
  logger?: Logger;
  /** Log each request's method and path and each response's status via the logger. The query string, headers and bodies are never logged. Defaults to false. */
  debug?: boolean;
}

/**
 * Client for the Gaian Network v2 API — a single signed gateway for user
 * onboarding, KYC, wallets, and crypto-to-fiat payments across Vietnam,
 * Thailand, and other supported markets.
 *
 * Every method hangs directly off the client (there are no per-resource
 * sub-clients): client.createUser, client.quote, client.placeOrder, and
 * so on. Every request is HMAC-signed with the apiKey/secretKey pair
 * issued from the Client Admin portal — see signer.ts for the signing
 * mechanics.
 *
 * # Quick start
 *
 * ```ts
 * const client = new GaianClient({
 *   apiKey: process.env.GAIAN_API_KEY!,
 *   secretKey: process.env.GAIAN_API_SECRET!,
 * });
 *
 * const resp = await client.createUser();
 * const userId = resp.data!.userId;
 * ```
 *
 * # Payment flow
 *
 * The v2 payment flow is quote-first: quote (or one of its parseQr/
 * prefund/direct variants) reserves a rate for ~120s, placeOrder
 * consumes it and returns a transaction to sign and broadcast,
 * verifyOrder submits the resulting transaction hash, and
 * getOrderStatus is polled until the order reaches a terminal state.
 *
 * # Response envelopes
 *
 * Every method returns one of two generic wrappers from response.ts:
 * UserResponse<T> for User/KYC/Wallet/Organization endpoints, or
 * PaymentResponse<T> for Payment endpoints — the two backing services
 * shape their responses (and errors) differently. Check the doc comment
 * on each method for which one it returns.
 */
export class GaianClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly secretKey: string;
  private readonly fetchImpl: FetchLike;
  private readonly logger: Logger;
  private readonly debug: boolean;

  constructor(options: GaianClientOptions) {
    if (!options.apiKey) throw new Error('apiKey is required');
    if (!options.secretKey) throw new Error('secretKey is required');

    const env = options.environment ?? 'sandbox';
    this.baseUrl = options.baseUrl ?? BASE_URLS[env];
    this.apiKey = options.apiKey;
    this.secretKey = options.secretKey;
    this.fetchImpl = options.fetch ?? fetch;
    this.logger = options.logger ?? consoleLogger;
    this.debug = options.debug ?? false;
  }

  private logDebug(msg: string, ...args: unknown[]): void {
    if (this.debug) this.logger.debug(msg, ...args);
  }

  /**
   * Builds, signs, and sends a single API call, then decodes the JSON
   * response. Feature files (user_create.ts, payment_quote.ts, …) are
   * the only expected callers — most consumers of this SDK should use
   * the bound methods below instead.
   *
   * @internal
   */
  async execute<T>(req: InternalRequest): Promise<T> {
    let url = this.baseUrl + req.endpoint;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': USER_AGENT,
    };

    let query = '';
    if (req.method === 'GET') {
      query = buildQuery(req.params);
      if (query) url += '?' + query;
    }

    const bodyString = req.method === 'GET' ? '' : canonicalBody(req.params);

    if (!req.public) {
      const signedHeaders = buildHeaders(this.apiKey, this.secretKey, {
        method: req.method,
        path: canonicalPath(req.endpoint),
        query,
        bodyString,
      });
      Object.assign(headers, signedHeaders);
    }

    this.logDebug('http request', req.method, req.endpoint);

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        method: req.method,
        headers,
        body: req.method === 'GET' ? null : bodyString || null,
      });
    } catch (err) {
      throw new GaianError(
        err instanceof Error ? err.message : 'Network request failed',
        'NETWORK_ERROR',
        undefined,
        err,
      );
    }

    const responseText = await response.text();
    this.logDebug('http response', response.status);

    let responseBody: unknown = null;
    if (responseText) {
      try {
        responseBody = JSON.parse(responseText);
      } catch {
        responseBody = null;
      }
    }

    if (!response.ok) {
      throw GaianError.fromStatus(
        response.status,
        responseBody ?? (responseText || undefined),
        response.headers?.get('x-request-id') ?? undefined,
        responseText,
      );
    }

    return responseBody as T;
  }

  // ── Users ──────────────────────────────────────────────────────────

  /** Creates a new user and returns its userId. No wallet or KYC data is attached at registration time. Full docs: {@link createUser} in user_create.ts. */
  createUser = (req?: CreateUserRequest) => createUser(this, req);
  /** Retrieves a user by userId. Use getUserByWallet if you only have a wallet address. Full docs: {@link getUserById} in user_get_by_id.ts. */
  getUserById = (req: GetUserByIdRequest) => getUserById(this, req);
  /** Retrieves a user by walletAddress. Use getUserById if you already have the user's ID. Full docs: {@link getUserByWallet} in user_get_by_wallet.ts. */
  getUserByWallet = (req: GetUserByWalletRequest) => getUserByWallet(this, req);
  /** Returns a page of order history for a user. NOT wrapped in the usual envelope — requestId/data/pagination are siblings at the top level. Full docs: {@link listUserOrders} in user_list_orders.ts. */
  listUserOrders = (req: ListUserOrdersRequest) => listUserOrders(this, req);
  /** Returns the payment/KYC gating status per market for a user. Full docs: {@link getMarkets} in user_markets.ts. */
  getMarkets = (req: GetMarketsRequest) => getMarkets(this, req);
  /** Returns, per market, the KYC fields required and the ones the user has not provided yet. Full docs: {@link getMarketRequirements} in user_market_requirements.ts. */
  getMarketRequirements = (req: GetMarketRequirementsRequest) => getMarketRequirements(this, req);
  /** Returns the payment methods (QR, card) available to a user and the gating status of each. Full docs: {@link getPaymentMethods} in user_payment_methods.ts. */
  getPaymentMethods = (req: GetPaymentMethodsRequest) => getPaymentMethods(this, req);
  /** Returns a single order for a user by orderId. Use listUserOrders to browse order history instead. Full docs: {@link getUserOrder} in user_order.ts. */
  getUserOrder = (req: GetUserOrderRequest) => getUserOrder(this, req);

  // ── Wallets ────────────────────────────────────────────────────────

  /** Links a new wallet to a user. The first wallet added becomes primary automatically. Full docs: {@link createWallet} in wallet_create.ts. */
  createWallet = (req: CreateWalletRequest) => createWallet(this, req);
  /** Returns all wallets linked to a user. Full docs: {@link listWallets} in wallet_list.ts. */
  listWallets = (req: ListWalletsRequest) => listWallets(this, req);

  // ── KYC ────────────────────────────────────────────────────────────

  /** Submits KYC information directly for a user, bypassing the hosted Didit redirect flow. Full docs: {@link submitKyc} in kyc_submit.ts. */
  submitKyc = (req: SubmitKycRequest) => submitKyc(this, req);
  /** Applies a partial update to a user's previously submitted KYC information — only the fields you set are sent. Full docs: {@link updateKyc} in kyc_update.ts. */
  updateKyc = (req: UpdateKycRequest) => updateKyc(this, req);
  /** Creates a hosted Didit KYC session URL for a user. The URL is time-limited — do not cache it. Full docs: {@link generateKycLink} in kyc_generate_link.ts. */
  generateKycLink = (req: GenerateKycLinkRequest) => generateKycLink(this, req);
  /** Imports a KYC result the user already completed elsewhere, using a share token. Full docs: {@link importSharedKyc} in kyc_import_shared.ts. */
  importSharedKyc = (req: ImportSharedKycRequest) => importSharedKyc(this, req);

  // ── Organization ───────────────────────────────────────────────────

  /** Returns the prefund balance for the tenant that owns the API key used to sign the request. Full docs: {@link getOrganizationBalance} in organization_balance.ts. */
  getOrganizationBalance = (req?: GetOrganizationBalanceRequest) => getOrganizationBalance(this, req);

  // ── Payments ───────────────────────────────────────────────────────

  /** Decodes a QR payment code without creating a quote or reserving routing. Full docs: {@link parseQr} in payment_parse_qr.ts. */
  parseQr = (req: ParseQrRequest) => parseQr(this, req);
  /** Creates a single-use quote (~120s TTL) for a QR-based on-chain payment — step 1 of the standard payment flow. Full docs: {@link quote} in payment_quote.ts. */
  quote = (req: QuoteRequest) => quote(this, req);
  /** Creates a single-use direct-bank-transfer quote (no QR code). Production only. Full docs: {@link quoteDirect} in payment_quote_direct.ts. */
  quoteDirect = (req: QuoteDirectRequest) => quoteDirect(this, req);
  /** Creates a single-use prefunded quote (no on-chain step) — step 1 of the prefunded payment flow. Full docs: {@link quotePrefund} in payment_quote_prefund.ts. */
  quotePrefund = (req: QuotePrefundRequest) => quotePrefund(this, req);
  /** Creates a single-use prefunded direct-bank-transfer quote. Production only. Full docs: {@link quoteDirectPrefund} in payment_quote_direct_prefund.ts. */
  quoteDirectPrefund = (req: QuoteDirectPrefundRequest) => quoteDirectPrefund(this, req);
  /** Consumes a quote (from quote or quoteDirect) and creates an order — step 2 of the standard payment flow. Full docs: {@link placeOrder} in payment_place_order.ts. */
  placeOrder = (req: PlaceOrderRequest) => placeOrder(this, req);
  /** Consumes a prefund quote and creates an order settled immediately from the tenant's prefunded balance — no on-chain signing required. Full docs: {@link placePrefundedOrder} in payment_place_prefunded_order.ts. */
  placePrefundedOrder = (req: PlacePrefundedOrderRequest) => placePrefundedOrder(this, req);
  /** Submits the on-chain transaction hash for an order. Returns HTTP 200 even on verification failure — branch on `data.status`, don't treat a resolved promise as success. Full docs: {@link verifyOrder} in payment_verify_order.ts. */
  verifyOrder = (req: VerifyOrderRequest) => verifyOrder(this, req);
  /** Returns the current state of an order. Poll until `isTerminal(data.status)` is true. Full docs: {@link getOrderStatus} in payment_get_order_status.ts. */
  getOrderStatus = (req: GetOrderStatusRequest) => getOrderStatus(this, req);

  // ── Banks (direct bank transfer) ──────────────────────────────────

  /** Returns the banks supporting direct transfer in a country. Production only. Full docs: {@link listBanks} in bank_list.ts. */
  listBanks = (req: ListBanksRequest) => listBanks(this, req);
  /** Checks a beneficiary bank account before creating a direct quote. A failed verification is not an error — check `data.valid`. Full docs: {@link verifyAccount} in bank_verify_account.ts. */
  verifyAccount = (req: VerifyAccountRequest) => verifyAccount(this, req);

  // ── Limits and rates ───────────────────────────────────────────────

  /** Returns a user's remaining spend and transaction-count allowance, per country. Full docs: {@link getUserLimits} in limits_user.ts. */
  getUserLimits = (req: GetUserLimitsRequest) => getUserLimits(this, req);
  /** Returns indicative exchange rates. Not binding — only a quote locks a rate. Full docs: {@link getExchangeRates} in exchange_rate.ts. */
  getExchangeRates = (req?: GetExchangeRatesRequest) => getExchangeRates(this, req);
}

export type {
  CreateUserRequest,
  CreateUserResponse,
  GetUserByIdRequest,
  GetUserByIdResponse,
  GetUserByWalletRequest,
  GetUserByWalletResponse,
  ListUserOrdersRequest,
  ListUserOrdersResponse,
  GetMarketsRequest,
  GetMarketsResponse,
  GetMarketRequirementsRequest,
  GetMarketRequirementsResponse,
  GetPaymentMethodsRequest,
  GetPaymentMethodsResponse,
  GetUserOrderRequest,
  GetUserOrderResponse,
  CreateWalletRequest,
  CreateWalletResponse,
  ListWalletsRequest,
  ListWalletsResponse,
  SubmitKycRequest,
  SubmitKycResponse,
  UpdateKycRequest,
  UpdateKycResponse,
  GenerateKycLinkRequest,
  GenerateKycLinkResponse,
  ImportSharedKycRequest,
  ImportSharedKycResponse,
  GetOrganizationBalanceRequest,
  GetOrganizationBalanceResponse,
  QuoteRequest,
  QuoteResponse,
  QuoteDirectRequest,
  QuoteDirectResponse,
  QuotePrefundRequest,
  QuotePrefundResponse,
  QuoteDirectPrefundRequest,
  QuoteDirectPrefundResponse,
  PlaceOrderRequest,
  PlaceOrderResponse,
  PlacePrefundedOrderRequest,
  PlacePrefundedOrderResponse,
  ParseQrRequest,
  ParseQrResponse,
  VerifyOrderRequest,
  VerifyOrderResponse,
  GetOrderStatusRequest,
  GetOrderStatusResponse,
  ListBanksRequest,
  ListBanksResponse,
  VerifyAccountRequest,
  VerifyAccountResponse,
  GetUserLimitsRequest,
  GetUserLimitsResponse,
  GetExchangeRatesRequest,
  GetExchangeRatesResponse,
};
