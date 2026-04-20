/**
 * Machine-readable error codes returned by the SDK.
 *
 * | Code | Cause |
 * |---|---|
 * | `UNAUTHORIZED` | Missing or invalid API key (HTTP 401) |
 * | `FORBIDDEN` | Valid key but insufficient permissions (HTTP 403) |
 * | `NOT_FOUND` | Resource does not exist (HTTP 404) |
 * | `BAD_REQUEST` | Invalid request payload (HTTP 400) |
 * | `CONFLICT` | Duplicate resource or conflicting state (HTTP 409) |
 * | `SERVER_ERROR` | Gaian server error (HTTP 5xx) |
 * | `NETWORK_ERROR` | Request never reached the server (timeout, DNS, …) |
 * | `UNKNOWN` | Any other HTTP status code |
 */
export type GaianErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'BAD_REQUEST'
  | 'CONFLICT'
  | 'SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

/**
 * All SDK errors are instances of `GaianError`.
 *
 * @example
 * ```ts
 * import { GaianError } from '@gaian-network/sdk';
 *
 * try {
 *   await gaian.payments.placeOrder(params);
 * } catch (err) {
 *   if (err instanceof GaianError) {
 *     console.error(err.code, err.statusCode, err.message);
 *   }
 * }
 * ```
 */
export class GaianError extends Error {
  /** Machine-readable error code — use this for programmatic error handling. */
  readonly code: GaianErrorCode;
  /** HTTP status code when the error originated from an API response. */
  readonly statusCode?: number;
  /** Raw response body or original caught value — useful for debugging. */
  readonly details?: unknown;

  constructor(message: string, code: GaianErrorCode, statusCode?: number, details?: unknown) {
    super(message);
    this.name = 'GaianError';
    this.code = code;
    if (statusCode !== undefined) this.statusCode = statusCode;
    if (details !== undefined) this.details = details;
  }

  /** @internal */
  static fromStatus(status: number, body: unknown): GaianError {
    const message = extractMessage(body) ?? `HTTP ${status}`;
    const code = statusToCode(status);
    return new GaianError(message, code, status, body);
  }
}

function extractMessage(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const b = body as Record<string, unknown>;
  const msg = b['message'] ?? b['error'];
  return typeof msg === 'string' ? msg : undefined;
}

function statusToCode(status: number): GaianErrorCode {
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 400) return 'BAD_REQUEST';
  if (status === 409) return 'CONFLICT';
  if (status >= 500) return 'SERVER_ERROR';
  return 'UNKNOWN';
}
