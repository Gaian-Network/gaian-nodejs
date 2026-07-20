import type { GaianClient } from './client';
import type { PaymentResponse } from './response';

/** The outcome of verifyOrder. Its integer values overlap with OrderStatus (payment_get_order_status.ts) but mean something different — never compare a VerifyStatus to an OrderStatus constant. */
export type VerifyStatus = 0 | 1 | 2;

export const VerifyPending: VerifyStatus = 0;
export const VerifyVerified: VerifyStatus = 1;
export const VerifyFailed: VerifyStatus = 2;

/** Submits the on-chain transaction hash for orderId (the order returned by placeOrder) so the gateway can confirm the deposit and trigger settlement. */
export interface VerifyOrderRequest {
  orderId: string;
  transactionHash: string;
}

/**
 * The outcome of verifying an order's on-chain transaction.
 *
 * IMPORTANT: the API returns HTTP 200 even when verification did not
 * succeed — a resolved promise from verifyOrder does NOT mean the
 * payment is confirmed. Callers MUST branch on status:
 *   - VerifyPending: the transaction hasn't propagated on-chain yet.
 *     Wait a few seconds and resubmit the same transactionHash.
 *   - VerifyVerified: confirmed — poll getOrderStatus for settlement.
 *   - VerifyFailed: verification failed outright; see message.
 */
export interface VerifyOrderResponse {
  orderId: string;
  status: VerifyStatus;
  statusLabel: string;
  transactionHash: string;
  message: string;
}

/**
 * Submits the on-chain transaction hash for req.orderId so the gateway
 * can confirm the deposit and trigger settlement.
 *
 * This is step 3 of the standard payment flow:
 *
 *   quote → placeOrder → (sign & broadcast) → verifyOrder → getOrderStatus (poll)
 *
 * See the VerifyOrderResponse doc comment for the "200 on failure"
 * gotcha before wiring up error handling around this call.
 *
 * @example
 * ```ts
 * const resp = await client.verifyOrder({ orderId, transactionHash: txHash });
 * switch (resp.data!.status) {
 *   case VerifyPending:
 *     // resubmit the same transactionHash after a short delay
 *     break;
 *   case VerifyFailed:
 *     throw new Error(`verification failed: ${resp.data!.message}`);
 * }
 * ```
 */
export async function verifyOrder(
  client: GaianClient,
  req: VerifyOrderRequest,
): Promise<PaymentResponse<VerifyOrderResponse>> {
  return client.execute<PaymentResponse<VerifyOrderResponse>>({
    method: 'POST',
    endpoint: `/api/v2/orders/${encodeURIComponent(req.orderId)}/verify`,
    params: { transactionHash: req.transactionHash },
  });
}
