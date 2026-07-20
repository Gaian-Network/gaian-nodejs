import { beforeEach, describe, expect, it } from 'vitest';
import { GaianClient } from '../client';
import { GaianError } from '../errors';
import { sign } from '../signer';
import { getCall, getHeaders, makeClient, mockError, mockFetch, mockOk } from './helpers';

beforeEach(() => {
  mockFetch.mockReset();
});

describe('GaianClient construction', () => {
  it('throws when apiKey is missing', () => {
    expect(() => new GaianClient({ apiKey: '', secretKey: 'secret' })).toThrow(/apiKey/);
  });

  it('throws when secretKey is missing', () => {
    expect(() => new GaianClient({ apiKey: 'key', secretKey: '' })).toThrow(/secretKey/);
  });

  it('defaults to the sandbox base URL', async () => {
    const client = makeClient();
    mockOk({ requestId: 'r1', data: { userId: 'usr_1' } });
    await client.createUser();
    const [url] = getCall();
    expect(url).toBe('https://sandbox.gaian.network/api/v2/users');
  });

  it('uses the production base URL when selected', async () => {
    const client = new GaianClient({
      apiKey: 'k',
      secretKey: 's',
      environment: 'production',
      fetch: mockFetch as unknown as typeof fetch,
    });
    mockOk({ requestId: 'r1', data: { userId: 'usr_1' } });
    await client.createUser();
    const [url] = getCall();
    expect(url).toBe('https://api.gaian.network/api/v2/users');
  });

  it('respects an explicit baseUrl override', async () => {
    const client = new GaianClient({
      apiKey: 'k',
      secretKey: 's',
      baseUrl: 'http://localhost:4000',
      fetch: mockFetch as unknown as typeof fetch,
    });
    mockOk({ requestId: 'r1', data: { userId: 'usr_1' } });
    await client.createUser();
    const [url] = getCall();
    expect(url).toBe('http://localhost:4000/api/v2/users');
  });
});

describe('GET requests', () => {
  it('sends no query string when there are no params', async () => {
    const client = makeClient();
    mockOk({ requestId: 'r1', data: { id: 'usr_1' } });
    await client.getUserById({ userId: 'usr_1' });
    const [url] = getCall();
    expect(url).toBe('https://sandbox.gaian.network/api/v2/users/usr_1');
  });

  it('URL-encodes path segments', async () => {
    const client = makeClient();
    mockOk({ requestId: 'r1', data: { id: 'usr_1' } });
    await client.getUserByWallet({ walletAddress: '0x abc/def' });
    const [url] = getCall();
    expect(url).toBe('https://sandbox.gaian.network/api/v2/users/wallet/0x%20abc%2Fdef');
  });

  it('excludes the path-carried userId from the query string on listUserOrders', async () => {
    const client = makeClient();
    mockOk({ requestId: 'r1', data: [], pagination: { page: 1, pageSize: 20, totalCount: 0, totalPages: 0 } });
    await client.listUserOrders({ userId: 'usr_1', status: 'completed' });
    const [url] = getCall();
    expect(url).toBe('https://sandbox.gaian.network/api/v2/users/usr_1/orders?status=completed');
  });

  it('signs a GET-with-query request (listUserOrders) with an empty body, not the query params re-encoded as JSON', async () => {
    // Locks down a deliberate deviation from gaian-go: Go's sign() re-feeds
    // the same params struct into the signed body even for GET requests
    // with query params. We sign "" instead, since a GET never carries a
    // wire body and the query string is already its own signed component.
    // See the comment in client.ts#execute for the full reasoning.
    const client = makeClient();
    mockOk({ requestId: 'r1', data: [], pagination: { page: 1, pageSize: 20, totalCount: 0, totalPages: 0 } });

    await client.listUserOrders({ userId: 'usr_1', status: 'completed', page: 2 });

    const headers = getHeaders();
    const timestamp = headers['X-GAIAN-TIMESTAMP'];
    const expectedSignature = sign({
      apiKey: 'test-api-key',
      secretKey: 'test-secret-key',
      method: 'GET',
      path: '/api/v2/users/usr_1/orders',
      query: 'page=2&status=completed',
      bodyString: '',
      timestamp,
    });

    expect(headers['X-GAIAN-SIGNATURE']).toBe(expectedSignature);
  });
});

describe('POST requests', () => {
  it('sets Content-Type and User-Agent headers', async () => {
    const client = makeClient();
    mockOk({ requestId: 'r1', data: { userId: 'usr_1' } });
    await client.createUser();
    const headers = getHeaders();
    expect(headers['Content-Type']).toBe('application/json');
    expect(headers['User-Agent']).toBe('gaian-nodejs-sdk');
  });

  it('sends a canonical (sorted, compact) JSON body', async () => {
    const client = makeClient();
    mockOk({ requestId: 'r1', data: { orderId: 'ord_1', status: 0, statusLabel: 'pending' } });
    await client.placePrefundedOrder({ quoteId: 'quote_123' });
    const [, init] = getCall();
    expect(init.body).toBe('{"quoteId":"quote_123"}');
  });

  it('sends no body (not the literal string "null") when there are no params', async () => {
    const client = makeClient();
    mockOk({ requestId: 'r1', data: { userId: 'usr_1' } });
    await client.createUser();
    const [, init] = getCall();
    expect(init.body).toBeNull();
  });

  it('signs every request with the four HMAC headers', async () => {
    const client = makeClient();
    mockOk({ requestId: 'r1', data: { userId: 'usr_1' } });
    await client.createUser();
    const headers = getHeaders();
    expect(headers['X-GAIAN-KEY']).toBe('test-api-key');
    expect(headers['X-GAIAN-SIGNATURE']).toBeTruthy();
    expect(headers['X-GAIAN-TIMESTAMP']).toBeTruthy();
    expect(headers['X-REQUEST-ID']).toBeTruthy();
  });
});

describe('error handling', () => {
  it('throws a GaianError with the mapped code for a User-service flat {message} error', async () => {
    const client = makeClient();
    mockError(404, { message: 'user not found' });
    await expect(client.getUserById({ userId: 'does-not-exist' })).rejects.toMatchObject({
      name: 'GaianError',
      code: 'NOT_FOUND',
      statusCode: 404,
      message: 'user not found',
    });
  });

  it('throws a GaianError with the mapped code for a Payment-service {success:false,error:{message}} error', async () => {
    const client = makeClient();
    mockError(409, { success: false, error: { code: 'QUOTE_CONSUMED', message: 'quote already consumed' } });
    await expect(client.placeOrder({ quoteId: 'quote_1' })).rejects.toMatchObject({
      code: 'CONFLICT',
      statusCode: 409,
      message: 'quote already consumed',
    });
  });

  it('falls back to "HTTP <status>" when the body has no recognizable message', async () => {
    const client = makeClient();
    mockError(500, { unexpected: 'shape' });
    await expect(client.getUserById({ userId: 'x' })).rejects.toMatchObject({
      code: 'SERVER_ERROR',
      message: 'HTTP 500',
    });
  });

  it('wraps a transport failure as a NETWORK_ERROR', async () => {
    const client = makeClient();
    mockFetch.mockRejectedValueOnce(new Error('connection refused'));
    const err = await client.getUserById({ userId: 'x' }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(GaianError);
    expect(err).toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
