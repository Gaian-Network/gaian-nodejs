/**
 * TypeScript SDK for the Gaian Network v2 API — a single signed gateway
 * for user onboarding, KYC, wallets, and crypto-to-fiat payments across
 * Vietnam, Thailand, and other supported markets.
 *
 * Every method hangs directly off {@link GaianClient} (there are no
 * per-resource sub-clients): client.createUser, client.quote,
 * client.placeOrder, and so on. Every request is HMAC-signed with an
 * apiKey + secretKey pair issued from the Client Admin portal — see
 * signer.ts for the signing mechanics.
 *
 * # Quick start
 *
 * ```ts
 * import { GaianClient } from '@gaian-network/sdk';
 *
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
 * See each method's doc comment for the full sequence and its
 * prefund/direct-transfer variants.
 *
 * # Response envelopes
 *
 * Every method returns one of two generic wrappers from response.ts:
 * {@link UserResponse} for User/KYC/Wallet/Organization endpoints, or
 * {@link PaymentResponse} for Payment endpoints — the two backing
 * services shape their responses (and errors) differently.
 *
 * @packageDocumentation
 */
export { GaianClient } from './client';
export type { GaianClientOptions, Environment, Logger, FetchLike } from './client';

export { GaianError } from './errors';
export type { GaianErrorCode, GaianErrorInfo } from './errors';

export { verifyWebhook, DEFAULT_WEBHOOK_TOLERANCE_SECONDS } from './webhook_verify';
export type { VerifyWebhookRequest } from './webhook_verify';

export type { UserResponse, PaymentResponse } from './response';

export type { CreateUserRequest, CreateUserResponse } from './user_create';
export type { User, GetUserByIdRequest, GetUserByIdResponse } from './user_get_by_id';
export type { GetUserByWalletRequest, GetUserByWalletResponse } from './user_get_by_wallet';
export type {
  ListUserOrdersRequest,
  ListUserOrdersResponse,
  Pagination,
  PaymentInfo,
  CryptoTransferInfo,
  UserOrder,
} from './user_list_orders';
export {
  type MarketStatus,
  type MarketStatusResult,
  type GetMarketsRequest,
  type GetMarketsResponse,
  MarketApproved,
  MarketPending,
  MarketNotStarted,
  MarketRejected,
} from './user_markets';
export type { GetUserOrderRequest, GetUserOrderResponse } from './user_order';
export type {
  MarketKycRequirement,
  GetMarketRequirementsRequest,
  GetMarketRequirementsResponse,
} from './user_market_requirements';
export {
  type PaymentMethodType,
  type PaymentMethod,
  type GetPaymentMethodsRequest,
  type GetPaymentMethodsResponse,
  PaymentMethodQR,
  PaymentMethodCard,
} from './user_payment_methods';

export type { CreateWalletRequest, CreateWalletResponse } from './wallet_create';
export type { WalletInfo, ListWalletsRequest, ListWalletsResponse } from './wallet_list';

export {
  type Gender,
  type DocumentType,
  type OccupationCode,
  type NationalityCode,
  ISO_3166_ALPHA_2_CODES,
  isValidNationalityCode,
  GenderMale,
  GenderFemale,
  DocumentTypeIDCard,
  DocumentTypePassport,
  DocumentTypeDriversLicense,
  DocumentTypeResidencePermit,
  OccupationCSuiteExecutive,
  OccupationEmployee,
  OccupationEntrepreneur,
  OccupationForeignWorker,
  OccupationForeignDomesticWorker,
  OccupationHomeMaker,
  OccupationMiddleManagement,
  OccupationPilot,
  OccupationProfessional,
  OccupationSeniorManagement,
  OccupationStudent,
  OccupationOthers,
} from './kyc_enums';
export type { SubmitKycRequest, SubmitKycResponse } from './kyc_submit';
export type { UpdateKycRequest, UpdateKycResponse } from './kyc_update';
export type { GenerateKycLinkRequest, GenerateKycLinkResponse } from './kyc_generate_link';
export type { ImportSharedKycRequest, ImportSharedKycResponse } from './kyc_import_shared';

export type { GetOrganizationBalanceRequest, GetOrganizationBalanceResponse } from './organization_balance';

export { type QRInfo, type QrNetwork, type ParseQrRequest, type ParseQrResponse, QrNetworkYape, QrNetworkPlin } from './payment_parse_qr';
export {
  type ChainID,
  type Route,
  type QuoteRequest,
  type QuoteResponse,
  ChainEthereum,
  ChainOptimism,
  ChainBSC,
  ChainPolygon,
  ChainBase,
  ChainArbitrum,
  ChainSolana,
  ChainStellar,
  ChainAvalanche,
  ChainArc,
} from './payment_quote';
export type { DirectQRInfo, QuoteDirectRequest, QuoteDirectResponse } from './payment_quote_direct';
export type { QuotePrefundRequest, QuotePrefundResponse } from './payment_quote_prefund';
export type { QuoteDirectPrefundRequest, QuoteDirectPrefundResponse } from './payment_quote_direct_prefund';
export type { PlaceOrderRequest, PlaceOrderResponse } from './payment_place_order';
export type { PlacePrefundedOrderRequest, PlacePrefundedOrderResponse } from './payment_place_prefunded_order';
export {
  type VerifyStatus,
  type VerifyOrderRequest,
  type VerifyOrderResponse,
  VerifyPending,
  VerifyVerified,
  VerifyFailed,
} from './payment_verify_order';
export {
  type OrderStatus,
  type Order,
  type GetOrderStatusRequest,
  type GetOrderStatusResponse,
  OrderPending,
  OrderAwaitingDeposit,
  OrderPaymentReceived,
  OrderQueued,
  OrderProcessing,
  OrderCompleted,
  OrderFailed,
  OrderCancelled,
  OrderExpired,
  OrderUnknown,
  isTerminal,
} from './payment_get_order_status';

export type { Bank, ListBanksRequest, ListBanksResponse } from './bank_list';
export type { VerifyAccountRequest, VerifyAccountResponse } from './bank_verify_account';

export type {
  UserDailySpend,
  UserVelocityLimit,
  UserWeeklyLimit,
  UserCountryLimit,
  GetUserLimitsRequest,
  GetUserLimitsResponse,
} from './limits_user';
export type { ExchangeRate, GetExchangeRatesRequest, GetExchangeRatesResponse } from './exchange_rate';
