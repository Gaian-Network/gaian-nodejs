import type { GaianClient } from './client';
import type { PaymentResponse } from './response';

/** Consumes a quote from quotePrefund or quoteDirectPrefund. Fails with a 409 if the quote is already consumed, expired, or was created for the on-chain flow (use placeOrder for a quote/quoteDirect quoteId instead). */
export interface PlacePrefundedOrderRequest {
  quoteId: string;
}

/** Has no on-chain fields (no depositAddress/encodedTransaction/expiresAt/chainId), unlike PlaceOrderResponse — there's no on-chain step for a prefunded order. */
export interface PlacePrefundedOrderResponse {
  orderId: string;
  status: number;
  statusLabel: string;
}

/**
 * Consumes a prefund quote (from quotePrefund or quoteDirectPrefund)
 * and creates an order settled immediately from the tenant's prefunded
 * balance. No on-chain signing required — go straight to polling
 * getOrderStatus.
 *
 * This is step 2 of the prefunded payment flow:
 *
 *   quotePrefund → placePrefundedOrder → getOrderStatus (poll)
 *
 * @example
 * ```ts
 * const resp = await client.placePrefundedOrder({ quoteId });
 * ```
 */
export async function placePrefundedOrder(
  client: GaianClient,
  req: PlacePrefundedOrderRequest,
): Promise<PaymentResponse<PlacePrefundedOrderResponse>> {
  return client.execute<PaymentResponse<PlacePrefundedOrderResponse>>({
    method: 'POST',
    endpoint: '/api/v2/orders/prefund',
    params: { quoteId: req.quoteId },
  });
}
