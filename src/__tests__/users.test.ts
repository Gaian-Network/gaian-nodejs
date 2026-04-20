import { describe, it, expect, beforeEach } from 'vitest';
import { GaianError } from '../GaianError';
import { makeClient, mockFetch, mockOk, mockError, getCall } from './helpers';

const gaian = makeClient();

beforeEach(() => mockFetch.mockReset());

describe('users.register', () => {
  it('posts to the user API with wallet address', async () => {
    mockOk({ status: 'ok', message: 'created', user: { id: 1, walletAddress: '0xABC', createdAt: null, updatedAt: null } });

    const res = await gaian.users.register({ walletAddress: '0xABC' });

    expect(res.user.id).toBe(1);
    const [url, init] = getCall();
    expect(url).toContain('dev-user.gaian-dev.network');
    expect(url).toContain('api/v1/user/register');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({ walletAddress: '0xABC' });
  });

  it('throws GaianError on 409 conflict', async () => {
    mockError(409, { message: 'wallet already registered' });

    await expect(gaian.users.register({ walletAddress: '0xABC' }))
      .rejects.toMatchObject({ code: 'CONFLICT', statusCode: 409 });
  });
});

describe('users.getById', () => {
  it('sends GET with user id in path', async () => {
    mockOk({ status: 'ok', data: { id: 42 } });

    await gaian.users.getById(42);

    const [url] = getCall();
    expect(url).toContain('/api/v1/users/42');
  });
});

describe('users.getByWallet', () => {
  it('sends wallet address as query param', async () => {
    mockOk({ status: 'ok', data: { id: 1 } });

    await gaian.users.getByWallet('0xDEF');

    const [url] = getCall();
    expect(url).toContain('walletAddress=0xDEF');
  });
});

describe('users.getMarkets', () => {
  it('sends wallet address as query param', async () => {
    mockOk({ status: 'ok', data: { markets: {} } });

    await gaian.users.getMarkets('0xABC');

    const [url] = getCall();
    expect(url).toContain('walletAddress=0xABC');
    expect(url).toContain('users/markets');
  });
});

describe('users.getOrdersByIdentifier', () => {
  it('URL-encodes the identifier and passes pagination params', async () => {
    mockOk({ status: 'ok', data: { user: {}, orders: { items: [], pagination: {} } } });

    await gaian.users.getOrdersByIdentifier('user@example.com', { page: 2, limit: 5 });

    const [url] = getCall();
    expect(url).toContain(encodeURIComponent('user@example.com'));
    expect(url).toContain('page=2');
    expect(url).toContain('limit=5');
  });
});

describe('users.getOrdersByWallet', () => {
  it('URL-encodes wallet and passes status filter', async () => {
    mockOk({ status: 'ok', data: { user: {}, orders: { items: [], pagination: {} } } });

    await gaian.users.getOrdersByWallet('0xABC', { status: 'completed' });

    const [url] = getCall();
    expect(url).toContain('0xABC');
    expect(url).toContain('status=completed');
  });
});

describe('GaianError — auth errors', () => {
  it('throws UNAUTHORIZED on 401', async () => {
    mockError(401);
    const err = await gaian.users.getById(1).catch(e => e);
    expect(err).toBeInstanceOf(GaianError);
    expect(err.code).toBe('UNAUTHORIZED');
  });
});
