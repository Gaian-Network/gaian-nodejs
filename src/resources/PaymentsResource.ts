import type { HttpClient } from '../HttpClient';
import type {
  PlaceOrderParams,
  PlaceOrderResponse,
  VerifyOrderParams,
  VerifyOrderResponse,
  OrderStatusResponse,
} from '../types';

/**
 * Payment order endpoints.
 *
 * Typical payment flow:
 * 1. `placeOrder` — create the order and get the crypto transfer instructions.
 * 2. User sends the requested crypto amount on-chain.
 * 3. `verifyOrder` — submit the transaction proof so Gaian can trigger the fiat payout.
 * 4. `getOrderStatus` — poll until `status` is `'completed'` or `'failed'`.
 *
 * Access via `gaian.payments.*`.
 */
export class PaymentsResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Place a new crypto-to-fiat payment order.
   *
   * The response contains `cryptoTransferInfo` — use these details to
   * construct and broadcast the on-chain transaction.
   *
   * @param params.qrString - Raw QR code string from the recipient's payment QR.
   * @param params.amount - Amount in the specified `cryptoCurrency`.
   * @param params.cryptoCurrency - Stablecoin to send (`'USDC'` or `'USDT'`).
   * @param params.fromAddress - The sender's wallet address.
   * @param params.fiatCurrency - Target fiat currency (inferred from QR if omitted).
   * @param params.chain - Blockchain network for the transfer.
   * @param params.transactionReference - Optional partner reference ID for reconciliation.
   */
  placeOrder(params: PlaceOrderParams): Promise<PlaceOrderResponse> {
    return this.http.post('payment', 'api/v1/placeOrder', params);
  }

  /**
   * Place a pre-funded order.
   *
   * Use this variant when your tenant account is pre-funded and you want
   * Gaian to deduct from the balance instead of requiring a live on-chain
   * transfer. `chain` is not required.
   *
   * @param params - Same as `placeOrder` minus the `chain` field.
   */
  placeOrderPrefund(params: Omit<PlaceOrderParams, 'chain'>): Promise<PlaceOrderResponse> {
    return this.http.post('payment', 'api/v1/placeOrder/prefund', params);
  }

  /**
   * Verify an order by providing the on-chain transaction proof.
   *
   * Submit the transaction hash / signature after the user has broadcast
   * the crypto transfer. Gaian will validate the transaction and trigger
   * the fiat payout.
   *
   * @param params.orderId - The `orderId` returned by `placeOrder`.
   * @param params.transactionProof - Solana signature or EVM transaction hash.
   */
  verifyOrder(params: VerifyOrderParams): Promise<VerifyOrderResponse> {
    return this.http.post('payment', 'api/v1/verifyOrder', params);
  }

  /**
   * Poll the status of an existing order.
   *
   * Recommended polling interval: every 3–5 seconds.
   * Terminal states: `'completed'` and `'failed'`.
   *
   * @param orderId - The `orderId` returned by `placeOrder`.
   */
  getOrderStatus(orderId: string): Promise<OrderStatusResponse> {
    return this.http.get('payment', 'api/v1/status', { orderId });
  }
}
