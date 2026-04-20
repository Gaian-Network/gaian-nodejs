import type { Chain, CryptoCurrency, FiatCurrency, OrderStatus } from './common';

/** Parameters for placing a payment order. */
export interface PlaceOrderParams {
  /** Raw QR code string scanned from the recipient's payment QR. */
  qrString: string;
  /** Fiat amount the recipient should receive (e.g. `500000` for 500 000 VND). */
  amount: number;
  /** Stablecoin to send. */
  cryptoCurrency: CryptoCurrency;
  /** Sender's wallet address. */
  fromAddress: string;
  /** Target fiat currency. Inferred from the QR code when omitted. */
  fiatCurrency?: FiatCurrency;
  /** Blockchain network for the transfer. Required for non-prefunded orders. */
  chain?: Chain;
  /** Optional partner reference ID for reconciliation in your own system. */
  transactionReference?: string;
}

/** On-chain transfer details needed to complete a crypto payment. */
export interface CryptoTransferInfo {
  [key: string]: unknown;
}

/** Recipient bank or wallet details decoded from a QR code. */
export interface QrInfo {
  bankInfo?: {
    /** Bank identification number. */
    bankBin?: string | null;
    bankNumber?: string | null;
  };
  providerInfo?: {
    guid?: string | null;
    name?: string | null;
    service?: string | null;
  };
  beneficiaryName?: string | null;
  encodedString?: string | null;
  additionalData?: string | null;
  /** ISO 3166-1 alpha-2 country code. */
  countryCode?: string | null;
  amount?: number | null;
  purpose?: string | null;
}

/** Response from `payments.placeOrder()` and `payments.placeOrderPrefund()`. */
export interface PlaceOrderResponse {
  orderId: string;
  status: string;
  fiatAmount: number;
  fiatCurrency: string;
  cryptoAmount: number;
  cryptoCurrency: string;
  /** Exchange rate applied at the time of order creation. */
  exchangeRate: number;
  qrInfo: QrInfo;
  /** On-chain transfer details — use these to construct the blockchain transaction. */
  cryptoTransferInfo: CryptoTransferInfo;
  /** ISO 8601 datetime string. */
  timestamp: string;
  /** Echoed back from the request if provided. */
  transactionReference?: string;
  routeId?: number;
  /** `true` when the order was placed using the tenant's pre-funded balance. */
  isPrefunded?: boolean;
}

/** Parameters for verifying an order with the on-chain transaction proof. */
export interface VerifyOrderParams {
  /** The `orderId` returned by `placeOrder`. */
  orderId: string;
  /** Solana transaction signature or EVM transaction hash (66–100 characters). */
  transactionProof: string;
}

/** Response from `payments.verifyOrder()`. */
export interface VerifyOrderResponse {
  orderId: string;
  status: 'verified' | 'failed' | 'pending';
  transactionHash: string;
  message: string;
  /** `null` until Gaian initiates the bank transfer. */
  bankTransferStatus: 'queued' | 'failed' | null;
}

/** Bank transfer reference for reconciliation. */
export interface BankTransactionReference {
  requestId: string | null;
  requestDate: string | null;
}

/** Full order detail returned by `payments.getOrderStatus()`. */
export interface OrderStatusResponse {
  id: number;
  orderId: string;
  status: OrderStatus;
  fiatAmount: number;
  fiatCurrency: string;
  cryptoAmount: number;
  cryptoCurrency: string;
  exchangeRate: number;
  qrInfo: QrInfo;
  userId: number | null;
  paymentMethod: string;
  transactionHash: string | null;
  walletAddress: string | null;
  network: string | null;
  /** ISO 8601 datetime — order expires if crypto transfer is not received by this time. */
  expiresAt: string;
  bankTransactionReference: BankTransactionReference;
  metadata?: Record<string, unknown>;
  /** ISO 8601 datetime string. */
  createdAt: string;
  /** ISO 8601 datetime string. */
  updatedAt: string;
}

/** Parameters for parsing a QR code string. */
export interface ParseQrParams {
  /** Raw string scanned from a payment QR code. */
  qrString: string;
  /** ISO 3166-1 alpha-2 country code hint to improve parsing accuracy (e.g. `'VN'`). */
  country?: string;
}

/** Decoded QR code details returned by `qr.parse()`. */
export interface ParsedQrInfo {
  isValid: boolean;
  encodedString: string;
  country: string;
  qrProvider: string | null;
  bankBin: string | null;
  accountNumber: string | null;
  amount: number | null;
  currency: string | null;
  purpose: string | null;
  nation: string | null;
  beneficiaryName: string | null;
  detailedQrInfo?: Record<string, unknown>;
}

/** Response from `qr.parse()`. */
export interface ParseQrResponse {
  success: boolean;
  qrInfo: ParsedQrInfo;
  /** ISO 8601 datetime string. */
  timestamp: string;
}

/** Parameters for calculating an exchange rate. */
export interface CalculateExchangeParams {
  /** Fiat amount to convert (e.g. `500000` for 500 000 VND). */
  amount: number;
  /** ISO 3166-1 alpha-2 destination country code (e.g. `'VN'`). */
  country: string;
  /** Blockchain network the funds will travel over. */
  chain: Chain;
  /** Stablecoin to exchange. */
  token: CryptoCurrency;
}

/** Exchange rate details for a specific route. */
export interface ExchangeInfo {
  fiatAmount: number;
  fiatCurrency: string;
  cryptoAmount: string;
  cryptoCurrency: string;
  exchangeRate: string;
  chain: string;
  token: string;
  /** Platform fee included in the quoted rate. */
  feeAmount?: string;
  /** ISO 8601 datetime — rate is indicative and valid near this timestamp. */
  timestamp: string;
}

/** Response from `exchange.calculate()`. */
export interface CalculateExchangeResponse {
  success: boolean;
  exchangeInfo: ExchangeInfo;
}
