import type { KycStatus, MarketStatus, Pagination } from './common';

/** Per-market approval status for a user. */
export interface UserMarketInfo {
  status: MarketStatus;
  /** Reason provided when `status` is `'rejected'`. */
  rejectReason?: string | null;
  /** `'contact_support'` when manual intervention is needed. */
  action?: 'contact_support';
}

/** KYC and market approval summary for a user. */
export interface UserKyc {
  kycStatus: KycStatus;
  /** Map of market code (e.g. `'VN'`) to approval info. */
  markets: Record<string, UserMarketInfo>;
}

/** Full user profile as returned by the Gaian User API. */
export interface User {
  id: number;
  walletAddress: string | null;
  email: string | null;
  tenantId: number | null;
  kycStatus: KycStatus;
  firstName: string | null;
  lastName: string | null;
  nationality: string | null;
  /** ISO 8601 date string, e.g. `'1990-01-15'`. */
  dateOfBirth: string | null;
  phoneNumber: string | null;
  /** ISO 8601 datetime string. */
  createdAt: string | null;
  /** ISO 8601 datetime string. */
  updatedAt: string | null;
}

/** Parameters for registering a new user. */
export interface RegisterUserParams {
  /** The user's blockchain wallet address. */
  walletAddress: string;
  /** Optional email address for notifications. */
  email?: string;
}

/** Response from `users.register()`. */
export interface RegisterUserResponse {
  status: string;
  message: string;
  user: Pick<User, 'id' | 'walletAddress' | 'createdAt' | 'updatedAt'>;
}

/** Response from `users.getById()` and `users.getByWallet()`. */
export interface GetUserResponse {
  status: string;
  message?: string;
  data: User;
}

/** Response from `users.getMarkets()`. */
export interface GetUserMarketsResponse {
  status: string;
  data: {
    /** Map of market code to approval status. */
    markets: Record<string, UserMarketInfo>;
  };
}

/** A single order entry in a paginated order list. */
export interface OrderItem {
  orderId: string;
  status: string;
  fiatAmount: number;
  fiatCurrency: string;
  cryptoAmount: number;
  cryptoCurrency: string;
  /** ISO 8601 datetime string. */
  createdAt: string;
  /** ISO 8601 datetime string. */
  updatedAt: string;
  [key: string]: unknown;
}

/** Response from `users.getOrdersByIdentifier()` and `users.getOrdersByWallet()`. */
export interface GetOrdersResponse {
  status: string;
  data: {
    user: Partial<User>;
    orders: {
      items: OrderItem[];
      pagination: Pagination;
    };
  };
}
