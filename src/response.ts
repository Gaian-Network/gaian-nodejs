/**
 * Response envelope used by the User/KYC/Wallet/Organization endpoints —
 * `{data, requestId}`, no `success` flag. `data` is `null` if the API
 * omitted it, which shouldn't happen on a non-error response but is left
 * nullable defensively — check it before use.
 */
export interface UserResponse<T> {
  requestId: string;
  data: T | null;
}

/**
 * Response envelope used by the Payment endpoints (ParseQR, Quote*,
 * PlaceOrder*, VerifyOrder, GetOrderStatus, ListBanks, VerifyAccount):
 * `{success, requestId, data}`. `success` is true whenever this envelope
 * is populated at all — a request that fails returns a non-2xx status
 * and throws a `GaianError` instead, so callers generally don't need to
 * check `success` themselves.
 */
export interface PaymentResponse<T> {
  requestId: string;
  data: T | null;
  success: boolean;
}
