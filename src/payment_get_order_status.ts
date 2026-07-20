import type { GaianClient } from './client';
import type { PaymentResponse } from './response';
import type { ChainID } from './payment_quote';

/** The lifecycle state of an order, from getOrderStatus. */
export type OrderStatus = 0 | 1 | 2 | 3 | 4 | 10 | 20 | 21 | 22 | 99;

export const OrderPending: OrderStatus = 0;
export const OrderAwaitingDeposit: OrderStatus = 1;
export const OrderPaymentReceived: OrderStatus = 2;
export const OrderQueued: OrderStatus = 3;
export const OrderProcessing: OrderStatus = 4;
export const OrderCompleted: OrderStatus = 10;
export const OrderFailed: OrderStatus = 20;
export const OrderCancelled: OrderStatus = 21;
export const OrderExpired: OrderStatus = 22;
export const OrderUnknown: OrderStatus = 99;

const TERMINAL_STATUSES: ReadonlySet<OrderStatus> = new Set([OrderCompleted, OrderFailed, OrderCancelled, OrderExpired]);

/** Reports whether the order has reached a final state (OrderCompleted, OrderFailed, OrderCancelled, or OrderExpired). Poll getOrderStatus until this returns true. */
export function isTerminal(status: OrderStatus): boolean {
  return TERMINAL_STATUSES.has(status);
}

/** Identifies the order to look up. */
export interface GetOrderStatusRequest {
  orderId: string;
}

/**
 * The Payment service's order representation. Distinct from UserOrder
 * (user_list_orders.ts, the User service's
 * listUserOrders/getUserOrder shape) — same real-world thing, two
 * different backing services with different field sets.
 */
export interface Order {
  orderId: string;
  status: OrderStatus;
  statusLabel: string;
  chainId: ChainID;
  depositAddress?: string | null;
  transactionHash?: string | null;
  fiatAmount: number;
  fiatCurrency: string;
  settlementAmount: string;
  settlementCurrency: string;
  exchangeRate: string;
  createdAt: string;
  updatedAt: string;
}

/** The current state of an order. */
export type GetOrderStatusResponse = Order;

/**
 * Returns the current state of req.orderId. This is the last step of
 * every payment flow — poll it (e.g. every few seconds) until
 * isTerminal(resp.data.status) is true.
 *
 * @example
 * ```ts
 * for (;;) {
 *   const resp = await client.getOrderStatus({ orderId });
 *   if (isTerminal(resp.data!.status)) {
 *     console.log('final status:', resp.data!.statusLabel);
 *     break;
 *   }
 *   await new Promise((r) => setTimeout(r, 3000));
 * }
 * ```
 */
export async function getOrderStatus(
  client: GaianClient,
  req: GetOrderStatusRequest,
): Promise<PaymentResponse<GetOrderStatusResponse>> {
  return client.execute<PaymentResponse<GetOrderStatusResponse>>({
    method: 'GET',
    endpoint: `/api/v2/orders/${encodeURIComponent(req.orderId)}`,
  });
}
