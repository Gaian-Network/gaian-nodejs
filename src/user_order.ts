import type { GaianClient } from './client';
import type { UserResponse } from './response';
import type { UserOrder } from './user_list_orders';

/** Identifies a single order belonging to a user. */
export interface GetUserOrderRequest {
  userId: string;
  orderId: string;
}

/** The same shape as an item in ListUserOrdersResponse.data. */
export type GetUserOrderResponse = UserOrder;

/**
 * Returns a single order for req.userId by req.orderId. Use
 * listUserOrders if you need to browse/page through a user's order
 * history instead.
 *
 * @example
 * ```ts
 * const resp = await client.getUserOrder({ userId, orderId });
 * ```
 */
export async function getUserOrder(
  client: GaianClient,
  req: GetUserOrderRequest,
): Promise<UserResponse<GetUserOrderResponse>> {
  return client.execute<UserResponse<GetUserOrderResponse>>({
    method: 'GET',
    endpoint: `/api/v2/users/${encodeURIComponent(req.userId)}/orders/${encodeURIComponent(req.orderId)}`,
  });
}
