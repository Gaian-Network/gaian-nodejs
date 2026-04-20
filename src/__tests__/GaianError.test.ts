import { describe, it, expect, beforeEach } from 'vitest';
import { GaianError } from '../GaianError';
import { makeClient, mockFetch, mockError } from './helpers';

const gaian = makeClient();

beforeEach(() => mockFetch.mockReset());

describe('GaianError.fromStatus', () => {
  const cases: [number, string][] = [
    [400, 'BAD_REQUEST'],
    [401, 'UNAUTHORIZED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [409, 'CONFLICT'],
    [500, 'SERVER_ERROR'],
    [503, 'SERVER_ERROR'],
  ];

  it.each(cases)('HTTP %i maps to code %s', async (status, code) => {
    mockError(status);
    await expect(gaian.users.getById(1)).rejects.toMatchObject({ code, statusCode: status });
  });
});

describe('GaianError message', () => {
  it('uses message field from response body', async () => {
    mockError(400, { message: 'wallet address is required' });

    await expect(gaian.users.getById(1))
      .rejects.toThrow('wallet address is required');
  });

  it('falls back to HTTP status when body has no message', async () => {
    mockError(400, {});

    await expect(gaian.users.getById(1))
      .rejects.toThrow('HTTP 400');
  });

  it('is an instance of both GaianError and Error', async () => {
    mockError(401);

    const err = await gaian.users.getById(1).catch(e => e);
    expect(err).toBeInstanceOf(GaianError);
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('GaianError');
  });
});

describe('GaianError — network failure', () => {
  it('throws NETWORK_ERROR when fetch rejects', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Failed to fetch'));

    await expect(gaian.users.getById(1))
      .rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
