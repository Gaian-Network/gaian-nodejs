import { beforeEach, describe, expect, it } from 'vitest';
import { GaianError } from '../errors';
import { makeClient, mockFetch } from './helpers';

beforeEach(() => {
  mockFetch.mockReset();
});

function respond(status: number, text: string, headers: Record<string, string> = {}) {
  mockFetch.mockResolvedValueOnce({
    ok: false,
    status,
    text: async () => text,
    headers: new Headers(headers),
  } as Response);
}

async function catchError(): Promise<GaianError> {
  try {
    await makeClient().createUser();
  } catch (e) {
    expect(e).toBeInstanceOf(GaianError);
    return e as GaianError;
  }
  throw new Error('expected createUser to reject');
}

describe('errors shapes', () => {
  it('flat {message} body keeps message, status, raw body and request id from the header', async () => {
    const body = { message: 'user not found' };
    respond(404, JSON.stringify(body), { 'X-Request-ID': 'req-hdr-1' });

    const err = await catchError();

    expect(err.statusCode).toBe(404);
    expect(err.code).toBe('NOT_FOUND');
    expect(err.message).toBe('user not found');
    expect(err.requestId).toBe('req-hdr-1');
    expect(err.details).toEqual(body);
    expect(err.body).toBe(JSON.stringify(body));
  });

  it('keeps the raw body text of a non-JSON error and of an empty one', async () => {
    respond(502, '<html>Bad Gateway</html>');
    expect((await catchError()).body).toBe('<html>Bad Gateway</html>');

    respond(503, '');
    expect((await catchError()).body).toBe('');
  });

  it('has no body on a network error', async () => {
    mockFetch.mockRejectedValueOnce(new Error('boom'));
    const err = await catchError();
    expect(err.code).toBe('NETWORK_ERROR');
    expect(err.body).toBeUndefined();
  });

  it('payments body exposes the service error code and the body request id', async () => {
    const body = {
      success: false,
      requestId: 'req-pay-1',
      error: { code: 'IDENTITY_REQUIRED', message: 'identity required', details: { field: 'userId' } },
    };
    respond(400, JSON.stringify(body));

    const err = await catchError();

    expect(err.statusCode).toBe(400);
    expect(err.code).toBe('BAD_REQUEST');
    expect(err.apiCode).toBe('IDENTITY_REQUIRED');
    expect(err.message).toBe('identity required');
    expect(err.requestId).toBe('req-pay-1');
    expect(err.details).toEqual(body);
  });

  it('402, 422 and 429 get their own codes instead of UNKNOWN', async () => {
    const codes: string[] = [];
    for (const status of [402, 422, 429]) {
      respond(status, JSON.stringify({ message: 'x' }));
      const err = await catchError();
      expect(err.statusCode).toBe(status);
      expect(err.code).not.toBe('UNKNOWN');
      expect(err.code).not.toBe('SERVER_ERROR');
      codes.push(err.code);
    }
    expect(new Set(codes).size).toBe(3);
  });

  it('502 with an empty body is a SERVER_ERROR with a usable message', async () => {
    respond(502, '');

    const err = await catchError();

    expect(err.code).toBe('SERVER_ERROR');
    expect(err.statusCode).toBe(502);
    expect(err.message).toContain('502');
  });

  it('503 with an HTML body keeps the raw HTML in details', async () => {
    const html = '<html><body>Service Unavailable</body></html>';
    respond(503, html);

    const err = await catchError();

    expect(err.code).toBe('SERVER_ERROR');
    expect(err.statusCode).toBe(503);
    expect(err.details).toBe(html);
  });
});
