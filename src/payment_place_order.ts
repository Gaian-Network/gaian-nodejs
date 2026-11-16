import type { GaianClient } from './client';
import type { PaymentResponse } from './response';
import type { ChainID } from './payment_quote';

/** Consumes a quote from quote or quoteDirect. Fails with a 409 if the quote is already consumed, expired, or was created for the prefunded flow (use placePrefundedOrder for a quotePrefund/quoteDirectPrefund quoteId instead). */
export interface PlaceOrderRequest {
  quoteId: string;
}

/** Carries the on-chain transaction the caller must sign and broadcast to fund the order. settlementAmountBaseUnits is settlementAmount in the token's smallest unit. */
export interface PlaceOrderResponse {
  orderId: string;
  status: number;
  statusLabel: string;
  chainId: ChainID;
  depositAddress: string;
  tokenAddress: string;
  settlementAmount: string;
  settlementAmountBaseUnits: string;
  settlementCurrency: string;
  encodedTransaction: string;
  expiresAt: string;
  /** Memo to attach to the transfer, on chains that need one (e.g. Stellar). */
  memo?: string;
}

/**
 * Consumes a quote (from quote or quoteDirect) and creates an order.
 * After this call, sign and broadcast encodedTransaction on-chain
 * yourself, then call verifyOrder with the resulting transaction hash.
 *
 * This is step 2 of the standard payment flow:
 *
 *   quote → placeOrder → (sign & broadcast) → verifyOrder → getOrderStatus (poll)
 *
 * @example
 * ```ts
 * const resp = await client.placeOrder({ quoteId });
 * const txHash = await broadcastTransaction(resp.data!.encodedTransaction);
 * ```
 */
export async function placeOrder(
  client: GaianClient,
  req: PlaceOrderRequest,
): Promise<PaymentResponse<PlaceOrderResponse>> {
  return client.execute<PaymentResponse<PlaceOrderResponse>>({
    method: 'POST',
    endpoint: '/api/v2/orders',
    params: { quoteId: req.quoteId },
  });
}
