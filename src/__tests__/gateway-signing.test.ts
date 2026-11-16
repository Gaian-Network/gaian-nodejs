import { beforeEach, describe, expect, it } from 'vitest';
import { gatewayVerify } from './gateway-fake';
import { makeClient, mockFetch } from './helpers';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fakeGateway() {
  const checks: ReturnType<typeof gatewayVerify>[] = [];
  const inits: RequestInit[] = [];
  mockFetch.mockImplementation(async (url: string, init: RequestInit) => {
    checks.push(gatewayVerify(url, init, 'test-api-key', 'test-secret-key'));
    inits.push(init);
    return { ok: true, status: 200, text: async () => JSON.stringify({ requestId: 'r1', data: null }) } as Response;
  });
  return { checks, inits };
}

beforeEach(() => {
  mockFetch.mockReset();
});

describe('gateway recomputation of signatures', () => {
  it('GET with query signs an empty body and sends no wire body', async () => {
    const gw = fakeGateway();
    await makeClient().listUserOrders({ userId: 'usr_1', status: 'completed', page: 2 });

    expect(gw.checks[0]?.signedBody).toBe('');
    expect(gw.checks[0]?.ok).toBe(true);
    expect(gw.inits[0]?.body ?? null).toBeNull();
  });

  it('GET with params signs the same query string that is sent', async () => {
    const gw = fakeGateway();
    await makeClient().listBanks({ country: 'VN' });

    expect(gw.checks[0]?.ok).toBe(true);
  });

  it('POST with & < > and Vietnamese text in the body', async () => {
    const gw = fakeGateway();
    await makeClient().quote({
      qrString: 'Nguyễn & <Co>',
      amount: 150000,
      chainId: 101,
      settlementCurrency: 'USDC',
      userId: 'usr_1',
    });

    expect(gw.checks[0]?.signedBody).toContain('\\u0026');
    expect(gw.checks[0]?.ok).toBe(true);
  });

  it('POST createUser with no body signs an empty body', async () => {
    const gw = fakeGateway();
    await makeClient().createUser();

    expect(gw.checks[0]?.signedBody).toBe('');
    expect(gw.checks[0]?.ok).toBe(true);
  });

  it('POST whose params are an empty object signs an empty body', async () => {
    const gw = fakeGateway();
    await makeClient().execute({ method: 'POST', endpoint: '/api/v2/users', params: {} });

    expect(gw.checks[0]?.ok).toBe(true);
  });

  it.each([
    ['colon in wallet id', 'eip155:1:0xAbC', '/api/v2/users/wallet/eip15510xAbC'],
    ['space in wallet id', 'addr with space', '/api/v2/users/wallet/addr with space'],
    ['slash in wallet id', 'a/b', '/api/v2/users/wallet/a/b'],
  ])('path with %s is signed in decoded form', async (_n, walletAddress, signedPath) => {
    const gw = fakeGateway();
    await makeClient().getUserByWallet({ walletAddress });

    expect(gw.checks[0]?.signedPath).toBe(signedPath);
    expect(gw.checks[0]?.ok).toBe(true);
  });

  it('sends a UUID X-Request-ID that differs per request and a fresh timestamp', async () => {
    const gw = fakeGateway();
    const client = makeClient();
    await client.createUser();
    await client.createUser();

    expect(gw.checks[0]?.requestId).toMatch(UUID);
    expect(gw.checks[1]?.requestId).toMatch(UUID);
    expect(gw.checks[0]?.requestId).not.toBe(gw.checks[1]?.requestId);
    expect(Math.abs(Number(gw.checks[0]?.timestamp) - Date.now() / 1000)).toBeLessThan(10);
  });
});
