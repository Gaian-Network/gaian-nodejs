import type { GaianClient } from './client';
import type { UserResponse } from './response';
import type { MarketStatus } from './user_markets';

/** Identifies the user whose payment methods to list. */
export interface GetPaymentMethodsRequest {
  userId: string;
}

/** Known values are `QR_PAYMENT` and `CARD_PAYMENT`; the API may add more. */
export type PaymentMethodType = 'QR_PAYMENT' | 'CARD_PAYMENT' | (string & {});

export const PaymentMethodQR: PaymentMethodType = 'QR_PAYMENT';
export const PaymentMethodCard: PaymentMethodType = 'CARD_PAYMENT';

/** One payment method and whether the user may use it. rejectReason and action are only present when there is something to act on. */
export interface PaymentMethod {
  method: PaymentMethodType;
  name: string;
  status: MarketStatus;
  rejectReason?: string | null;
  action?: string | null;
}

/** Every payment method known for the user. */
export type GetPaymentMethodsResponse = PaymentMethod[];

/**
 * Returns the payment methods for req.userId with the gating status of
 * each (same status values as getMarkets).
 *
 * @example
 * ```ts
 * const resp = await client.getPaymentMethods({ userId });
 * const canPayByQr = resp.data!.some((m) => m.method === 'QR_PAYMENT' && m.status === 'APPROVED');
 * ```
 */
export async function getPaymentMethods(
  client: GaianClient,
  req: GetPaymentMethodsRequest,
): Promise<UserResponse<GetPaymentMethodsResponse>> {
  return client.execute<UserResponse<GetPaymentMethodsResponse>>({
    method: 'GET',
    endpoint: `/api/v2/users/${encodeURIComponent(req.userId)}/payment-methods`,
  });
}
