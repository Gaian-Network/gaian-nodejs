/** Deployment environment. Use `'sandbox'` for testing, `'production'` for live transactions. */
export type Environment = 'sandbox' | 'production';

/** KYC verification status for a user. */
export type KycStatus = 'approved' | 'pending' | 'not_started' | 'rejected';

/** Market (country) approval status for a user. */
export type MarketStatus = 'approved' | 'pending' | 'not_started' | 'rejected';

/** Supported destination markets (countries). */
export type Market = 'VN' | 'PH' | 'BR';

/** Supported fiat currencies for payouts. */
export type FiatCurrency = 'VND' | 'PHP' | 'BRL';

/** Supported stablecoins accepted for payment. */
export type CryptoCurrency = 'USDC' | 'USDT';

/** Supported blockchain networks for crypto transfers. */
export type Chain = 'Solana' | 'Ethereum' | 'Polygon' | 'Arbitrum' | 'Base';

/**
 * Lifecycle states of a payment order.
 *
 * | Status | Meaning |
 * |---|---|
 * | `awaiting_crypto_transfer` | Order created — waiting for the user's on-chain transfer |
 * | `verified` | Transaction proof accepted — fiat payout queued |
 * | `processing` | Fiat payout is in progress |
 * | `completed` | Fiat successfully delivered to the recipient |
 * | `failed` | Order could not be completed |
 */
export type OrderStatus =
  | 'awaiting_crypto_transfer'
  | 'verified'
  | 'processing'
  | 'completed'
  | 'failed';

/** Pagination metadata included in list responses. */
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/** Query parameters for paginated list endpoints. */
export interface PaginationParams {
  [key: string]: unknown;
  /** 1-based page number. Defaults to `1`. */
  page?: number;
  /** Number of items per page. Defaults to `10`. */
  limit?: number;
  /** Filter results by order status string. */
  status?: string;
}
