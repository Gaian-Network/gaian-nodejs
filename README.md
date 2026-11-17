# @gaian-network/sdk

TypeScript SDK for the [Gaian Network](https://gaian.network) **v2 API** — a single signed gateway for user onboarding, KYC, wallets, and crypto-to-fiat payments across Vietnam, Thailand, and other supported markets.

## Table of contents

- [Installation](#installation)
- [Quick start](#quick-start)
- [Environments](#environments)
- [Authentication](#authentication)
- [Payment flows](#payment-flows)
  - [Standard flow (on-chain signing required)](#standard-flow-on-chain-signing-required)
  - [Prefunded flow (no on-chain signing, settles from tenant balance)](#prefunded-flow-no-on-chain-signing-settles-from-tenant-balance)
  - [Direct bank-transfer flow (production only, no QR code)](#direct-bank-transfer-flow-production-only-no-qr-code)
- [Usage](#usage)
  - [Users](#users)
    - [Create a user](#create-a-user)
    - [Get a user by ID or wallet](#get-a-user-by-id-or-wallet)
    - [Check market access](#check-market-access)
    - [KYC requirements and payment methods](#kyc-requirements-and-payment-methods)
    - [List / get orders](#list--get-orders)
  - [Wallets](#wallets)
  - [KYC](#kyc)
    - [Hosted KYC link](#hosted-kyc-link)
    - [Submit KYC information directly](#submit-kyc-information-directly)
    - [Update KYC information](#update-kyc-information)
    - [Import a shared KYC](#import-a-shared-kyc)
  - [Organization](#organization)
  - [Payments](#payments)
    - [Parse a QR code](#parse-a-qr-code)
    - [Create a quote](#create-a-quote)
    - [Place an order](#place-an-order)
    - [Verify the on-chain transaction](#verify-the-on-chain-transaction)
    - [Poll order status](#poll-order-status)
  - [Banks (direct bank transfer)](#banks-direct-bank-transfer)
  - [Limits and exchange rates](#limits-and-exchange-rates)
- [Webhooks](#webhooks)
- [Response envelopes](#response-envelopes)
- [Error handling](#error-handling)
- [Configuration](#configuration)
- [Upgrading from 2.0.0](#upgrading-from-200)
- [Requirements](#requirements)
- [License](#license)

---

## Installation

```bash
npm install @gaian-network/sdk
```

## Quick start

```typescript
import { GaianClient } from '@gaian-network/sdk';

const client = new GaianClient({
  apiKey: process.env.GAIAN_API_KEY!,
  secretKey: process.env.GAIAN_API_SECRET!,
});

const resp = await client.createUser();
const userId = resp.data!.userId;
```

Get your API key **and secret** from the [Client Admin Portal](https://client-admin.gaian.network/). Both are shown only once at creation — store them securely, server-side only.

Every method hangs directly off the client — there are no per-resource sub-clients (`client.createUser`, `client.quote`, `client.placeOrder`, ...), not `client.users.register(...)`.

---

## Environments

| Environment | Base URL |
|---|---|
| Sandbox (default) | `https://sandbox.gaian.network` |
| Production | `https://api.gaian.network` |

```typescript
const client = new GaianClient({
  apiKey: process.env.GAIAN_API_KEY!,
  secretKey: process.env.GAIAN_API_SECRET!,
  environment: 'production', // defaults to 'sandbox'
});
```

---

## Authentication

Every request is HMAC-signed — there's no static API-key header. Each key has a **public key** (`apiKey`) and a **secret** (`secretKey`); the client signs every outgoing request automatically:

```
message   = apiKey + method + path + query + canonicalBody + timestamp
signature = base64url( HMAC_SHA256(secretKey, message) )
```

where `path` is the decoded request path with every `:` removed, `query` is the query string exactly as sent, and `canonicalBody` is the JSON body with keys sorted at every depth, compact-serialized, with `<`, `>` and `&` escaped as `\u003c`, `\u003e`, `\u0026` (empty string for GET, no body, or `{}`). The signature keeps its `=` padding. This is implemented in `signer.ts` — you never need to call it directly, `GaianClient` handles signing for you.

> **Never** hardcode the API key/secret or expose them in client-side code. Signatures must be generated on your backend.

---

## Payment flows

### Standard flow (on-chain signing required)

```
quote (or parseQr first) → placeOrder → sign & broadcast the returned transaction
→ verifyOrder → getOrderStatus (poll until terminal)
```

### Prefunded flow (no on-chain signing, settles from tenant balance)

```
quotePrefund → placePrefundedOrder → getOrderStatus (poll)
```

### Direct bank-transfer flow (production only, no QR code)

```
listBanks → verifyAccount (recommended) → quoteDirect (or quoteDirectPrefund)
→ placeOrder (or placePrefundedOrder) → verifyOrder (on-chain variant only) → getOrderStatus
```

A `quoteDirect`/`quote` quote must be consumed by `placeOrder`; a `quoteDirectPrefund`/`quotePrefund` quote must be consumed by `placePrefundedOrder` — cross-use is rejected by the API. Quotes are single-use with a short TTL (~120s).

---

## Usage

### Users

#### Create a user

```typescript
const resp = await client.createUser();
const userId = resp.data!.userId;
```

No wallet or KYC data is attached at creation time — link a wallet and submit KYC afterward using the returned `userId`.

#### Get a user by ID or wallet

```typescript
const resp = await client.getUserById({ userId });

const resp2 = await client.getUserByWallet({ walletAddress: '0xWalletAddress' });
```

#### Check market access

```typescript
const resp = await client.getMarkets({ userId });
if (resp.data!.markets['VN']?.status !== 'APPROVED') {
  console.log('Vietnam market not available');
}
```

| `MarketStatus` | Description |
|---|---|
| `MarketApproved` | Approved for payments in this market |
| `MarketPending` | KYC/verification in progress |
| `MarketNotStarted` | Nothing submitted yet for this market |
| `MarketRejected` | Rejected — check `rejectReason` (populated for PH/BR only) |

#### KYC requirements and payment methods

```typescript
const reqs = await client.getMarketRequirements({ userId });
console.log(reqs.data!.markets['VN']?.missingFields); // KYC fields still to collect for Vietnam

const methods = await client.getPaymentMethods({ userId });
for (const m of methods.data ?? []) {
  console.log(m.method, m.status); // 'QR_PAYMENT' | 'CARD_PAYMENT', same statuses as getMarkets
}
```

#### List / get orders

```typescript
const resp = await client.listUserOrders({
  userId,
  page: 1,
  pageSize: 20, // default 50, max 100
  status: 'completed', // optional filter
});
for (const o of resp.data) {
  console.log(o.orderId, o.status, o.fiatAmount, o.fiatCurrency);
}
console.log('total:', resp.pagination.totalCount);

const order = await client.getUserOrder({ userId, orderId });
```

---

### Wallets

```typescript
const wallet = await client.createWallet({
  userId,
  address: '0xWalletAddress',
  chain: 'base',
});
// the first wallet added for a user becomes primary automatically

const resp = await client.listWallets({ userId });
for (const w of resp.data ?? []) {
  console.log(w.address, w.chain, w.isPrimary);
}
```

---

### KYC

#### Hosted KYC link

The returned URL is time-limited. Generate it on demand — do not cache.

```typescript
const resp = await client.generateKycLink({
  userId,
  callbackUrl: 'https://myapp.com/kyc/callback', // optional
});
// Redirect the user to resp.data!.url
```

#### Submit KYC information directly

```typescript
const resp = await client.submitKyc({
  userId,
  firstName: 'Nguyen',
  lastName: 'Van A',
  email: 'user@example.com',
  gender: 'male', // optional
  dateOfBirth: '1990-01-15',
  nationality: 'VN',
  nationalId: '012345678901',
  type: 'ID_CARD',
  expiryDate: '2025-01-01',
  addressLine1: '123 Le Loi',
  city: 'Ho Chi Minh City',
  countryOfResidence: 'VN',
  occupation: 'OCC9',
  phoneCountryCode: '+84', // optional
  phoneNumber: '912345678', // optional
  frontIdImage: '<base64>',
  backIdImage: '<base64>',
  holdIdImage: '<base64>',
});
console.log(resp.data!.kycStatus);
```

`type` is one of `ID_CARD`, `PASSPORT`, `DRIVERS_LICENSE`, `RESIDENCE_PERMIT`.

`gender`, `phoneCountryCode`, `phoneNumber`, `frontIdImage`/`backIdImage`/`holdIdImage` and `kycReport` are optional in the type, but a market may still require some of them — check `getMarketRequirements`. An optional field set to `''` is left out of the request.

#### Update KYC information

All fields are optional — only the fields you set are sent/updated.

```typescript
const resp = await client.updateKyc({ userId, email: 'updated@example.com' });
```

#### Import a shared KYC

Reuses a verification the user already completed elsewhere, identified by a share token.

```typescript
const resp = await client.importSharedKyc({ userId, shareToken });
console.log(resp.data!.sessionId, resp.data!.status);
```

---

### Organization

```typescript
const resp = await client.getOrganizationBalance();
console.log(`${resp.data!.availableBalance} ${resp.data!.currency} available`);
console.log(resp.data!.walletAddress, resp.data!.chain); // where to top up; chain may be null
```

Restricted to tenants on the prefund billing model.

---

### Payments

#### Parse a QR code

```typescript
const resp = await client.parseQr({ qrString });
// country is an optional ISO-3166-1 alpha-2 hint:
const resp2 = await client.parseQr({ qrString, country: 'VN' });

console.log(resp.data!.bankBin, resp.data!.accountNumber, resp.data!.bankName);
```

Brazil, Argentina, Peru and Bolivia need the payer's identity to decode a QR: pass one of `userId`, `email` or `walletAddress`, or the API answers 400 with `apiCode` `IDENTITY_REQUIRED`. Peru also takes `network: 'YAPE' | 'PLIN'`.

#### Create a quote

```typescript
const resp = await client.quote({
  qrString,
  amount: 500000, // fiat amount
  chainId: ChainSolana,
  settlementCurrency: 'USDC',
  userId,
});
const quoteId = resp.data!.quoteId;
```

Identify the payer with exactly one of `userId`, `walletAddress` or `email`. The SDK does not check this; the API answers 400 when none or more than one is set. `fromAddress` (optional) pins the on-chain address the deposit must come from. `network` (`'YAPE' | 'PLIN'`) is for Peru only.

The response splits the amount: `settlementAmount` = `settlementBaseUsd` + `protocolFeeUsd` + `minimumFeeUsd` + `tenantFeeUsd`.

| `ChainID` | Chain |
|---|---|
| `ChainEthereum` | Ethereum (1) |
| `ChainOptimism` | Optimism (10) |
| `ChainBSC` | BSC (56) |
| `ChainPolygon` | Polygon (137) |
| `ChainBase` | Base (8453) |
| `ChainArbitrum` | Arbitrum (42161) |
| `ChainSolana` | Solana (101) |
| `ChainStellar` | Stellar (148) |
| `ChainAvalanche` | Avalanche (43114) |
| `ChainArc` | Arc (5042002) |

Prefunded quote (no on-chain step, no `chainId`):

```typescript
const resp = await client.quotePrefund({
  qrString,
  amount: 500000,
  settlementCurrency: 'USDC',
  userId,
});
```

Direct bank-transfer quote (no QR code, production only — see `listBanks`/`verifyAccount` below):

```typescript
const resp = await client.quoteDirect({
  accountNumber: '0123456789',
  code: bankCode, // from listBanks
  amount: 500000,
  country: 'VN',
  chainId: ChainSolana,
  settlementCurrency: 'USDC',
  userId, // exactly one of userId/walletAddress/email
});

// or, prefunded:
const resp2 = await client.quoteDirectPrefund({ /* same, minus chainId */ });
```

#### Place an order

```typescript
const resp = await client.placeOrder({ quoteId });

// resp.data!.encodedTransaction is what you sign and broadcast on-chain.
const txHash = await broadcastTransaction(resp.data!.encodedTransaction);
```

Prefunded order (no on-chain step — go straight to polling `getOrderStatus`):

```typescript
const resp = await client.placePrefundedOrder({ quoteId });
```

#### Verify the on-chain transaction

```typescript
const resp = await client.verifyOrder({ orderId, transactionHash: txHash });
```

> **The API returns HTTP 200 even when verification did not succeed.** A resolved promise does **not** mean the payment is confirmed — always branch on `resp.data!.status`:

```typescript
switch (resp.data!.status) {
  case VerifyVerified:
    // confirmed — poll getOrderStatus for settlement
    break;
  case VerifyPending:
    // transaction hasn't propagated on-chain yet — resubmit the same transactionHash shortly
    break;
  case VerifyFailed:
    console.error('verification failed:', resp.data!.message);
    break;
}
```

#### Poll order status

```typescript
for (;;) {
  const resp = await client.getOrderStatus({ orderId });
  if (isTerminal(resp.data!.status)) {
    console.log('final status:', resp.data!.statusLabel);
    break;
  }
  await new Promise((r) => setTimeout(r, 3000));
}
```

| `OrderStatus` | Label | Terminal? |
|---|---|---|
| `OrderPending` (0) | `pending` | no |
| `OrderAwaitingDeposit` (1) | `awaiting_deposit` | no |
| `OrderPaymentReceived` (2) | `payment_received` | no |
| `OrderQueued` (3) | `queued` | no |
| `OrderProcessing` (4) | `processing` | no |
| `OrderCompleted` (10) | `completed` | **yes** |
| `OrderFailed` (20) | `failed` | **yes** |
| `OrderCancelled` (21) | `cancelled` | **yes** |
| `OrderExpired` (22) | `expired` | **yes** |
| `OrderUnknown` (99) | `unknown` | no |

`VerifyStatus` (returned by `verifyOrder`) is a **separate type** from `OrderStatus` — their integer values overlap (both have a `1`) but mean different things. Don't compare across the two.

---

### Banks (direct bank transfer)

Production only — not available in sandbox.

```typescript
const resp = await client.listBanks({ country: 'VN' });
for (const b of resp.data!.banks) {
  console.log(b.code, b.name); // b.code is what quoteDirect/verifyAccount expect
}

const verify = await client.verifyAccount({
  accountNumber: '0123456789',
  code: bankCode,
  country: 'VN',
});
```

> A failed verification (bad account number) is **not** an error — it returns HTTP 200 with `valid: false` and `accountName: null`. Check `resp.data!.valid`, not just whether the call threw.

---

### Limits and exchange rates

```typescript
const limits = await client.getUserLimits({ userId, country: 'VN' }); // country is optional
const vn = limits.data!.countries[0];
console.log(vn?.canTransact, vn?.maxNextTransactionUsd, limits.data!.velocity.remaining);

const rates = await client.getExchangeRates({ country: 'VN', settlementCurrency: 'USDC' }); // both optional
console.log(rates.data!.rates[0]?.exchangeRate); // decimal string
```

The `*Usd` fields of `getUserLimits` are JSON numbers, as the API sends them. Exchange rates are indicative only: the rate of an order is the one locked by `quote`.

---

## Webhooks

Verify every webhook delivery before you trust it. `verifyWebhook` checks the `X-Gaian-Signature` header (`sha256=<hex>`, HMAC-SHA256 over `"{timestamp}.{raw body}"` with the endpoint's secret) in constant time, and rejects a timestamp more than 300 seconds from the local clock (change with `toleranceSeconds`). It throws a `GaianError` with code `INVALID_WEBHOOK_SIGNATURE` on failure.

Pass the body exactly as received (`string` or `Buffer`). A body that was parsed and serialized again will not verify.

```typescript
import express from 'express';
import { verifyWebhook } from '@gaian-network/sdk';

app.post('/gaian/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  try {
    verifyWebhook({
      secret: process.env.GAIAN_WEBHOOK_SECRET!,
      signature: req.header('X-Gaian-Signature') ?? '',
      timestamp: req.header('X-Gaian-Timestamp') ?? '',
      body: req.body, // Buffer
    });
  } catch {
    return res.sendStatus(401);
  }
  const event = JSON.parse(req.body.toString('utf8'));
  res.sendStatus(200);
});
```

Gaian can deliver the same event more than once. Each delivery carries an `X-Gaian-Delivery` header: store the ids you have processed, and skip a delivery whose id you have already seen.

---

## Response envelopes

Every method returns one of two generic wrappers (`response.ts`):

- **`UserResponse<T>`** — `{data, requestId}` — used by User/KYC/Wallet/Organization endpoints.
- **`PaymentResponse<T>`** — `{success, requestId, data}` — used by Payment endpoints (`parseQr`, `quote*`, `placeOrder*`, `verifyOrder`, `getOrderStatus`, `listBanks`, `verifyAccount`, `getUserLimits`, `getExchangeRates`).

`listUserOrders` is the one exception — its response has `data`/`pagination`/`requestId` as siblings at the top level, so it returns `ListUserOrdersResponse` directly instead of a wrapped envelope.

Check each feature file's doc comment if you're unsure which shape applies.

---

## Error handling

All errors thrown are instances of `GaianError`:

```typescript
import { GaianError } from '@gaian-network/sdk';

try {
  await client.getUserById({ userId: 'does-not-exist' });
} catch (err) {
  if (err instanceof GaianError) {
    console.log(err.code);       // 'NOT_FOUND' | 'UNAUTHORIZED' | 'BAD_REQUEST' | ...
    console.log(err.apiCode);    // service error code, e.g. 'IDENTITY_REQUIRED' (Payment endpoints only)
    console.log(err.statusCode); // 404
    console.log(err.message);    // API error message
    console.log(err.requestId);  // quote this to Gaian support
    // err.details: parsed response body, or the raw text when it is not JSON
    // err.body:    raw response body text
  }
}
```

Do not write `err.details` or `err.body` to your logs as a whole. An error body can repeat request data, including personal data. Log `code`, `apiCode`, `statusCode`, `message` and `requestId`.

v2 has two distinct error body shapes depending on which backing service handled the request — the SDK handles both transparently:
- User/KYC/Wallet/Organization endpoints: flat `{message}`.
- Payment endpoints: `{success:false, error:{code,message,details}}`.

| `code` | HTTP status | When |
|--------|------------|------|
| `UNAUTHORIZED` | 401 | Missing or invalid signature/API key |
| `PAYMENT_REQUIRED` | 402 | Insufficient balance or payment required |
| `FORBIDDEN` | 403 | Valid key, insufficient permissions |
| `NOT_FOUND` | 404 | Resource does not exist |
| `BAD_REQUEST` | 400 | Invalid request parameters |
| `CONFLICT` | 409 | Duplicate resource or conflicting state, e.g. an already-consumed quote |
| `UNPROCESSABLE_ENTITY` | 422 | Request understood but rejected by a business rule |
| `RATE_LIMITED` | 429 | Too many requests — retry later |
| `SERVER_ERROR` | 5xx | Gaian server error — retry with backoff |
| `NETWORK_ERROR` | — | Network timeout or connection failure |
| `INVALID_WEBHOOK_SIGNATURE` | — | `verifyWebhook` rejected a signature or timestamp |
| `UNKNOWN` | other | Any other HTTP status |

---

## Configuration

```typescript
const client = new GaianClient({
  apiKey: process.env.GAIAN_API_KEY!,
  secretKey: process.env.GAIAN_API_SECRET!,
  environment: 'sandbox',    // or 'production'
  baseUrl: 'http://localhost:4000', // override, e.g. for local proxies or tests
  fetch: myFetchImpl,        // custom fetch — how you inject timeouts/proxies/mocks
  logger: myLogger,          // optional: implement { info, error, debug }
  debug: true,               // log method, path and status via the logger (never the query string, headers or bodies)
});
```

---

## Upgrading from 2.0.0

2.1.0 fixes request signing and adds endpoints. Two changes can need edits in your code:

- Response types now match what the API returns. On `User`, every field except `id` is optional or `null`. On `UpdateKycResponse`, every KYC field can be `null`. Some order fields from `listUserOrders` are optional, and `walletAddress` on the organization balance can be `null`. TypeScript reports each place that reads these fields without a check. The values at runtime are the same as in 2.0.0.
- HTTP 402, 422 and 429 now give `err.code` `PAYMENT_REQUIRED`, `UNPROCESSABLE_ENTITY` and `RATE_LIMITED`. In 2.0.0 they were `UNKNOWN`. Update any branch that matched `UNKNOWN` for these statuses.

Empty strings in a request body are no longer sent.

---

## Requirements

- Node.js ≥ 18 (native `fetch`, `crypto.randomUUID`, `crypto.createHmac`)
- TypeScript ≥ 5.0 (for `exactOptionalPropertyTypes`)

## License

MIT
