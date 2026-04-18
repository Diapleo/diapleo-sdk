# @diapleo/sdk

TypeScript SDK for the [Diapleo](https://diapleo.com) DeFi risk intelligence API.

Zero dependencies. Works in Node.js 18+, browsers, and edge runtimes.

## Install

```bash
npm install @diapleo/sdk
```

## Quick Start

```typescript
import { DiapleoClient } from '@diapleo/sdk'

const client = new DiapleoClient({ apiKey: 'dpk_live_...' })

const { data } = await client.protocols.get('aave-v3')
console.log(data.scores?.composite_score) // 1.8 (0-10, higher = riskier)
```

## Methods

| Method | Description |
|--------|-------------|
| `client.health()` | API health check |
| `client.protocols.list(params?)` | List protocols (paginated, filterable) |
| `client.protocols.get(id)` | Get protocol detail with risk scores |
| `client.screener.list(params?)` | Screener with all 6 dimension scores |
| `client.wallet.scan(address)` | Wallet risk scan (Pro+ only) |
| `client.usage.get()` | API usage stats |

## Configuration

```typescript
const client = new DiapleoClient({
  apiKey: 'dpk_live_...',              // required
  baseUrl: 'https://diapleo.com/api/v1', // optional
  timeout: 30_000,                      // optional, ms
  retries: 2,                           // optional, retries on 5xx/network errors
  onRateLimit: 'throw',                 // 'throw' | 'wait'
})
```

## Error Handling

```typescript
import { DiapleoClient, NotFoundError, RateLimitError } from '@diapleo/sdk'

try {
  await client.protocols.get('nonexistent')
} catch (err) {
  if (err instanceof NotFoundError) {
    console.log('Not found:', err.message)
  } else if (err instanceof RateLimitError) {
    console.log(`Retry after ${err.retryAfter}s`)
  }
}
```

Error classes: `DiapleoError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ValidationError`, `RateLimitError`, `ServerError`.

## Rate Limiting

Rate limit info is attached to every response:

```typescript
const result = await client.protocols.list()
console.log(result._rateLimit?.remaining) // 97
```

Set `onRateLimit: 'wait'` to auto-retry on 429 instead of throwing.

## Types

All response types are exported:

```typescript
import type {
  ProtocolSummary,
  ProtocolDetail,
  ScreenerProtocol,
  WalletRiskData,
  RiskLevel,
} from '@diapleo/sdk'
```

## Docs

Full API documentation: [docs.diapleo.com](https://docs.diapleo.com)

## License

MIT
