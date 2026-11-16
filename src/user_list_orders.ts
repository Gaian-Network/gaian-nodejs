import type { GaianClient } from './client';

/**
 * Paginates and optionally filters a user's order history. status,
 * page, and pageSize are all optional — omit them to get the API's
 * defaults (all statuses, page 1, 50 per page; pageSize is capped at 100).
 */
export interface ListUserOrdersRequest {
  userId: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

/** Paging metadata for list endpoints. */
export interface Pagination {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

/** The fiat settlement leg of a UserOrder. */
export interface PaymentInfo {
  amount: string;
  currency: string;
  status: string;
  provider: string;
  providerRef?: string | null;
  paidAt?: string | null;
}

/** The on-chain leg of a UserOrder. */
export interface CryptoTransferInfo {
  amount: string;
  chain: string;
  token: string;
  fromAddress: string;
  toAddress: string;
  txHash: string;
  status: string;
  isConfirmed: boolean;
  confirmedAt?: string | null;
}

/**
 * The order shape returned by the User service's order-list and
 * order-detail endpoints (listUserOrders / getUserOrder). It is
 * intentionally a distinct type from Order (payment_get_order_status.ts,
 * the Payment service's GET /orders/{id} shape) — same real-world
 * thing, two different backing services with different field sets.
 * Don't mix them up.
 */
export interface UserOrder {
  orderId: string;
  status: string;
  fiatAmount: string;
  fiatCurrency: string;
  cryptoAmount: string;
  cryptoCurrency: string;
  exchangeRate?: string | null;
  protocolFee?: string | null;
  expiresAt?: string | null;
  createdAt: string;
  payment?: PaymentInfo | null;
  cryptoTransfer?: CryptoTransferInfo | null;
}

/**
 * A page of a user's order history.
 *
 * Unlike every other endpoint in this SDK, requestId/data/pagination
 * are siblings at the top level of the response body — there's no
 * outer {data: ...} envelope wrapping this one. So, unlike the rest of
 * the User-service endpoints, listUserOrders returns
 * ListUserOrdersResponse directly instead of UserResponse<ListUserOrdersResponse>.
 */
export interface ListUserOrdersResponse {
  requestId: string;
  data: UserOrder[];
  pagination: Pagination;
}

/**
 * Returns a page of order history for req.userId. Use getUserOrder to
 * fetch a single order by ID instead of paging through this list.
 *
 * @example
 * ```ts
 * const resp = await client.listUserOrders({ userId, page: 1 });
 * for (const o of resp.data) {
 *   console.log(o.orderId, o.status, o.fiatAmount, o.fiatCurrency);
 * }
 * ```
 */
export async function listUserOrders(
  client: GaianClient,
  req: ListUserOrdersRequest,
): Promise<ListUserOrdersResponse> {
  return client.execute<ListUserOrdersResponse>({
    method: 'GET',
    endpoint: `/api/v2/users/${encodeURIComponent(req.userId)}/orders`,
    params: {
      status: req.status,
      page: req.page,
      page_size: req.pageSize,
    },
  });
}
