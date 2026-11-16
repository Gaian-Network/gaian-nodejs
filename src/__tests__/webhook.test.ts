import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyWebhook } from '../webhook_verify';
import vectors from './fixtures/signature-vectors.json';

const NOW = Number(vectors.timestamp);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW * 1000);
});

afterEach(() => {
  vi.useRealTimers();
});

const first = vectors.webhooks[0]!;

function call(over: Partial<{ body: string | Buffer; signature: string; timestamp: string; secret: string; toleranceSeconds: number }> = {}) {
  return () =>
    verifyWebhook({
      secret: vectors.webhookSecret,
      signature: first.signature,
      timestamp: first.timestamp,
      body: first.body,
      ...over,
    });
}

describe('verifyWebhook', () => {
  it.each(vectors.webhooks)('accepts vector $name as string and Buffer', (w) => {
    const args = { secret: vectors.webhookSecret, signature: w.signature, timestamp: w.timestamp };
    expect(() => verifyWebhook({ ...args, body: w.body })).not.toThrow();
    expect(() => verifyWebhook({ ...args, body: Buffer.from(w.body, 'utf8') })).not.toThrow();
  });

  it('rejects a wrong signature', () => {
    expect(call({ signature: 'sha256=' + '0'.repeat(64) })).toThrow();
  });

  it('rejects a signature of the wrong length or without the sha256= prefix', () => {
    expect(call({ signature: 'sha256=abc' })).toThrow();
    expect(call({ signature: first.signature.replace('sha256=', '') })).toThrow();
    expect(call({ signature: '' })).toThrow();
  });

  it('rejects a tampered body', () => {
    expect(call({ body: first.body.replace('150000', '950000') })).toThrow();
  });

  it('rejects a wrong secret', () => {
    expect(call({ secret: 'whsec_other' })).toThrow();
  });

  it('rejects a timestamp older than 300 s and one more than 300 s in the future', () => {
    vi.setSystemTime((NOW + 301) * 1000);
    expect(call()).toThrow();
    vi.setSystemTime((NOW - 301) * 1000);
    expect(call()).toThrow();
  });

  it('accepts a timestamp exactly 300 s away in both directions', () => {
    vi.setSystemTime((NOW + 300) * 1000);
    expect(call()).not.toThrow();
    vi.setSystemTime((NOW - 300) * 1000);
    expect(call()).not.toThrow();
  });

  it('honours a custom tolerance', () => {
    vi.setSystemTime((NOW + 30) * 1000);
    expect(call({ toleranceSeconds: 10 })).toThrow();
    expect(call({ toleranceSeconds: 60 })).not.toThrow();
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'falls back to 300 s when toleranceSeconds is %s',
    (toleranceSeconds) => {
      vi.setSystemTime((NOW + 300) * 1000);
      expect(call({ toleranceSeconds })).not.toThrow();
      vi.setSystemTime((NOW + 301) * 1000);
      expect(call({ toleranceSeconds })).toThrow();
    },
  );

  it('throws a GaianError with code INVALID_WEBHOOK_SIGNATURE', () => {
    expect(call({ signature: 'sha256=' + '0'.repeat(64) })).toThrow(
      expect.objectContaining({ name: 'GaianError', code: 'INVALID_WEBHOOK_SIGNATURE' }),
    );
  });

  it('rejects an empty secret', () => {
    expect(call({ secret: '' })).toThrow();
  });

  it('rejects a non-numeric timestamp', () => {
    expect(call({ timestamp: 'abc' })).toThrow();
  });
});
