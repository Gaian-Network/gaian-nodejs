import type { HttpClient } from '../HttpClient';
import type {
  RegisterUserParams,
  RegisterUserResponse,
  GetUserResponse,
  GetUserMarketsResponse,
  GetOrdersResponse,
  PaginationParams,
} from '../types';

/**
 * User management endpoints.
 *
 * Access via `gaian.users.*`.
 */
export class UsersResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Register a new user by wallet address.
   *
   * Call this once per unique wallet before placing any orders.
   * If the wallet is already registered the API returns the existing user.
   *
   * @param params.walletAddress - The user's blockchain wallet address.
   * @param params.email - Optional email for notifications.
   */
  register(params: RegisterUserParams): Promise<RegisterUserResponse> {
    return this.http.post('user', 'api/v1/user/register', params);
  }

  /**
   * Fetch a user by their internal numeric ID.
   *
   * @param id - The `user.id` returned from `register()`.
   */
  getById(id: number): Promise<GetUserResponse> {
    return this.http.get('user', `api/v1/users/${id}`);
  }

  /**
   * Fetch a user by their wallet address.
   *
   * @param walletAddress - The wallet address used during registration.
   */
  getByWallet(walletAddress: string): Promise<GetUserResponse> {
    return this.http.get('user', 'api/v1/users', { walletAddress });
  }

  /**
   * Get the market (country) approvals for a user.
   *
   * Returns per-market KYC status — use this to determine whether the user
   * is cleared to transact in a specific country before placing an order.
   *
   * @param walletAddress - The user's wallet address.
   */
  getMarkets(walletAddress: string): Promise<GetUserMarketsResponse> {
    return this.http.get('user', 'api/v1/users/markets', { walletAddress });
  }

  /**
   * List orders for a user identified by wallet address or email.
   *
   * @param identifier - Wallet address or email of the user.
   * @param params.page - 1-based page number (default 1).
   * @param params.limit - Items per page (default 10).
   * @param params.status - Filter by order status string.
   */
  getOrdersByIdentifier(identifier: string, params?: PaginationParams): Promise<GetOrdersResponse> {
    return this.http.get('user', `api/v1/users/${encodeURIComponent(identifier)}/orders`, params);
  }

  /**
   * List orders for a user identified by wallet address.
   *
   * @param walletAddress - The user's wallet address.
   * @param params.page - 1-based page number (default 1).
   * @param params.limit - Items per page (default 10).
   * @param params.status - Filter by order status string.
   */
  getOrdersByWallet(walletAddress: string, params?: PaginationParams): Promise<GetOrdersResponse> {
    return this.http.get('user', `api/v1/users/wallet/${encodeURIComponent(walletAddress)}/orders`, params);
  }
}
