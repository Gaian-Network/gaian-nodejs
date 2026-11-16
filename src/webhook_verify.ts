import { createHmac, timingSafeEqual } from 'node:crypto';
import { GaianError } from './errors';

/** Default maximum distance, in seconds, between the webhook timestamp and the local clock. */
export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

/** Inputs for verifyWebhook, all taken from one incoming webhook delivery. */
export interface VerifyWebhookRequest {
  /** Signing secret of the webhook endpoint. Server-side only. */
  secret: string;
  /** Value of the `X-Gaian-Signature` header, in the form `sha256=<hex>`. */
  signature: string;
  /** Value of the `X-Gaian-Timestamp` header (unix seconds). */
  timestamp: string;
  /** The request body exactly as received, before any JSON parsing. */
  body: string | Buffer;
  /** Maximum accepted clock distance in seconds, past or future. Defaults to 300; a value that is not a finite number above 0 also means 300. */
  toleranceSeconds?: number;
}

function reject(reason: string): never {
  throw new GaianError(`webhook verification failed: ${reason}`, 'INVALID_WEBHOOK_SIGNATURE');
}

/**
 * Verifies that a webhook delivery was signed by Gaian with the
 * endpoint's secret and is recent. Throws a GaianError with code
 * `INVALID_WEBHOOK_SIGNATURE` on a wrong signature or a timestamp
 * outside the tolerance; returns nothing on success.
 *
 * Pass the raw body. A body that was parsed and re-serialized will not verify.
 *
 * @example
 * ```ts
 * verifyWebhook({
 *   secret: process.env.GAIAN_WEBHOOK_SECRET!,
 *   signature: req.headers['x-gaian-signature'],
 *   timestamp: req.headers['x-gaian-timestamp'],
 *   body: rawBody,
 * });
 * ```
 */
export function verifyWebhook(req: VerifyWebhookRequest): void {
  if (!req.secret) reject('secret is required');
  if (typeof req.timestamp !== 'string' || !/^\d+$/.test(req.timestamp)) reject('timestamp is not a unix time in seconds');

  const mac = createHmac('sha256', req.secret);
  mac.update(req.timestamp + '.');
  mac.update(req.body);
  const expected = Buffer.from('sha256=' + mac.digest('hex'), 'utf8');
  const received = Buffer.from(typeof req.signature === 'string' ? req.signature : '', 'utf8');

  if (received.length !== expected.length || !timingSafeEqual(received, expected)) reject('signature mismatch');

  const given = req.toleranceSeconds;
  const tolerance =
    typeof given === 'number' && Number.isFinite(given) && given > 0 ? given : DEFAULT_WEBHOOK_TOLERANCE_SECONDS;
  const age = Math.floor(Date.now() / 1000) - Number(req.timestamp);
  if (Math.abs(age) > tolerance) reject('timestamp outside tolerance');
}
