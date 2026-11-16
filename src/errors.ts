/**
 * Machine-readable error codes returned by the SDK.
 *
 * | Code | Cause |
 * |---|---|
 * | `BAD_REQUEST` | Invalid request payload (HTTP 400) |
 * | `UNAUTHORIZED` | Missing or invalid signature/API key (HTTP 401) |
 * | `PAYMENT_REQUIRED` | Insufficient balance or payment required (HTTP 402) |
 * | `FORBIDDEN` | Valid key but insufficient permissions (HTTP 403) |
 * | `NOT_FOUND` | Resource does not exist (HTTP 404) |
 * | `CONFLICT` | Duplicate resource or conflicting state, e.g. an already-consumed quote (HTTP 409) |
 * | `UNPROCESSABLE_ENTITY` | Request understood but rejected by a business rule (HTTP 422) |
 * | `RATE_LIMITED` | Too many requests (HTTP 429) |
 * | `SERVER_ERROR` | Gaian server error (HTTP 5xx) |
 * | `NETWORK_ERROR` | Request never reached the server (timeout, DNS, …) |
 * | `INVALID_WEBHOOK_SIGNATURE` | verifyWebhook rejected a signature or timestamp |
 * | `UNKNOWN` | Any other HTTP status code |
 */
export type GaianErrorCode =
  | 'UNAUTHORIZED'
  | 'PAYMENT_REQUIRED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'BAD_REQUEST'
  | 'CONFLICT'
  | 'UNPROCESSABLE_ENTITY'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'INVALID_WEBHOOK_SIGNATURE'
  | 'UNKNOWN';

/** Extra fields of a GaianError that come from the API response. */
export interface GaianErrorInfo {
  /** Error code from the service body, e.g. `IDENTITY_REQUIRED`. */
  apiCode?: string;
  /** Request id from the response body, or from the `X-Request-ID` response header. */
  requestId?: string;
  /** Response body exactly as received, before any JSON parsing. */
  body?: string;
}

/**
 * All SDK errors are instances of `GaianError`.
 *
 * @example
 * ```ts
 * import { GaianError } from '@gaian-network/sdk';
 *
 * try {
 *   await client.placeOrder({ quoteId });
 * } catch (err) {
 *   if (err instanceof GaianError) {
 *     console.error(err.code, err.apiCode, err.statusCode, err.message, err.requestId);
 *   }
 * }
 * ```
 */
export class GaianError extends Error {
  /** Machine-readable error code derived from the HTTP status — use this for programmatic error handling. */
  readonly code: GaianErrorCode;
  /** HTTP status code when the error originated from an API response. */
  readonly statusCode?: number;
  /** Parsed JSON response body, the raw text when the body is not JSON, or the original caught value. */
  readonly details?: unknown;
  /** Error code set by the service itself (Payment endpoints only), e.g. `IDENTITY_REQUIRED`. */
  readonly apiCode?: string;
  /** Request id to quote to Gaian support. */
  readonly requestId?: string;
  /** Raw response body text of an API error, also when it is not JSON. May hold personal data: do not log it whole. */
  readonly body?: string;

  constructor(message: string, code: GaianErrorCode, statusCode?: number, details?: unknown, info?: GaianErrorInfo) {
    super(message);
    this.name = 'GaianError';
    this.code = code;
    if (statusCode !== undefined) this.statusCode = statusCode;
    if (details !== undefined) this.details = details;
    if (info?.apiCode !== undefined) this.apiCode = info.apiCode;
    if (info?.requestId !== undefined) this.requestId = info.requestId;
    if (info?.body !== undefined) this.body = info.body;
  }

  /** @internal */
  static fromStatus(status: number, body: unknown, headerRequestId?: string, rawBody?: string): GaianError {
    const fields = readErrorBody(body);
    const info: GaianErrorInfo = {};
    if (fields.apiCode !== undefined) info.apiCode = fields.apiCode;
    const requestId = fields.requestId ?? headerRequestId;
    if (requestId) info.requestId = requestId;
    if (rawBody !== undefined) info.body = rawBody;

    return new GaianError(fields.message ?? `HTTP ${status}`, statusToCode(status), status, body, info);
  }
}

interface ErrorBodyFields {
  message?: string;
  apiCode?: string;
  requestId?: string;
}

function readErrorBody(body: unknown): ErrorBodyFields {
  if (typeof body !== 'object' || body === null) return {};
  const b = body as Record<string, unknown>;
  const fields: ErrorBodyFields = {};

  if (typeof b['requestId'] === 'string' && b['requestId']) fields.requestId = b['requestId'];

  const nested = b['error'];
  if (typeof b['message'] === 'string') {
    fields.message = b['message'];
  } else if (typeof nested === 'string') {
    fields.message = nested;
  }
  if (typeof nested === 'object' && nested !== null) {
    const e = nested as Record<string, unknown>;
    if (fields.message === undefined && typeof e['message'] === 'string') fields.message = e['message'];
    if (typeof e['code'] === 'string') fields.apiCode = e['code'];
  }

  return fields;
}

function statusToCode(status: number): GaianErrorCode {
  if (status === 400) return 'BAD_REQUEST';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 402) return 'PAYMENT_REQUIRED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 422) return 'UNPROCESSABLE_ENTITY';
  if (status === 429) return 'RATE_LIMITED';
  if (status >= 500) return 'SERVER_ERROR';
  return 'UNKNOWN';
}
