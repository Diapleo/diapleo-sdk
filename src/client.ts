import type {
  DiapleoClientConfig,
  ErrorResponse,
  HealthStatus,
  RateLimitInfo,
  SingleResponse,
} from './types.js'
import { DiapleoError, mapError } from './errors.js'
import { Protocols } from './resources/protocols.js'
import { Screener } from './resources/screener.js'
import { Wallet } from './resources/wallet.js'
import { Usage } from './resources/usage.js'

const DEFAULT_BASE_URL = 'https://diapleo.com/api/v1'
const DEFAULT_TIMEOUT = 30_000
const DEFAULT_RETRIES = 2
const RETRY_STATUS_CODES = new Set([500, 502, 503, 504])

export interface RequestOptions {
  method?: string
  params?: Record<string, string | number | undefined>
  signal?: AbortSignal
}

export interface ApiResponse<T> {
  data: T
  _rateLimit?: RateLimitInfo
}

export interface PaginatedApiResponse<T> {
  data: T[]
  meta: { total: number; page: number; per_page: number; pages: number }
  _rateLimit?: RateLimitInfo
}

export class DiapleoClient {
  readonly protocols: Protocols
  readonly screener: Screener
  readonly wallet: Wallet
  readonly usage: Usage

  private readonly apiKey: string
  private readonly baseUrl: string
  private readonly timeout: number
  private readonly retries: number
  private readonly onRateLimit: 'wait' | 'throw'

  constructor(config: DiapleoClientConfig) {
    if (!config.apiKey) {
      throw new Error('apiKey is required')
    }

    this.apiKey = config.apiKey
    this.baseUrl = (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '')
    this.timeout = config.timeout ?? DEFAULT_TIMEOUT
    this.retries = config.retries ?? DEFAULT_RETRIES
    this.onRateLimit = config.onRateLimit ?? 'throw'

    this.protocols = new Protocols(this)
    this.screener = new Screener(this)
    this.wallet = new Wallet(this)
    this.usage = new Usage(this)
  }

  async health(): Promise<ApiResponse<HealthStatus>> {
    return this.request<HealthStatus>('/health')
  }

  /** @internal — used by resource classes */
  async request<T>(path: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
    const url = this.buildUrl(path, options.params)
    const headers: Record<string, string> = {
      'X-API-Key': this.apiKey,
      'Accept': 'application/json',
    }

    let lastError: Error | undefined

    for (let attempt = 0; attempt <= this.retries; attempt++) {
      if (attempt > 0) {
        const delay = 200 * Math.pow(2, attempt - 1)
        await sleep(delay)
      }

      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), this.timeout)

      try {
        const response = await fetch(url, {
          method: options.method ?? 'GET',
          headers,
          signal: options.signal ?? controller.signal,
        })

        clearTimeout(timeoutId)

        const rateLimit = extractRateLimit(response.headers)

        if (response.ok) {
          const body = (await response.json()) as SingleResponse<T>
          const result: ApiResponse<T> = { data: body.data }
          if (rateLimit) {
            Object.defineProperty(result, '_rateLimit', { value: rateLimit, enumerable: false })
          }
          return result
        }

        // Rate limit — wait or throw
        if (response.status === 429) {
          const retryAfter = parseInt(response.headers.get('Retry-After') ?? '60', 10)
          const body = (await response.json()) as ErrorResponse

          if (this.onRateLimit === 'wait' && attempt < this.retries) {
            await sleep(retryAfter * 1000)
            continue
          }

          throw mapError(body, retryAfter)
        }

        // Retryable server errors
        if (RETRY_STATUS_CODES.has(response.status) && attempt < this.retries) {
          lastError = mapError((await response.json()) as ErrorResponse)
          continue
        }

        // Non-retryable errors
        const body = (await response.json()) as ErrorResponse
        throw mapError(body)
      } catch (err) {
        clearTimeout(timeoutId)

        if (err instanceof DiapleoError) {
          throw err
        }

        // Network errors — retry
        if (attempt < this.retries) {
          lastError = err as Error
          continue
        }

        throw err
      }
    }

    throw lastError ?? new Error('Request failed after retries')
  }

  /** @internal — used by resource classes for paginated endpoints */
  async requestPaginated<T>(
    path: string,
    options: RequestOptions = {},
  ): Promise<PaginatedApiResponse<T>> {
    const url = this.buildUrl(path, options.params)
    const headers: Record<string, string> = {
      'X-API-Key': this.apiKey,
      'Accept': 'application/json',
    }

    let lastError: Error | undefined

    for (let attempt = 0; attempt <= this.retries; attempt++) {
      if (attempt > 0) {
        const delay = 200 * Math.pow(2, attempt - 1)
        await sleep(delay)
      }

      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), this.timeout)

      try {
        const response = await fetch(url, {
          method: options.method ?? 'GET',
          headers,
          signal: options.signal ?? controller.signal,
        })

        clearTimeout(timeoutId)

        const rateLimit = extractRateLimit(response.headers)

        if (response.ok) {
          const body = (await response.json()) as {
            success: true
            data: T[]
            meta: { total: number; page: number; per_page: number; pages: number }
          }
          const result: PaginatedApiResponse<T> = { data: body.data, meta: body.meta }
          if (rateLimit) {
            Object.defineProperty(result, '_rateLimit', { value: rateLimit, enumerable: false })
          }
          return result
        }

        if (response.status === 429) {
          const retryAfter = parseInt(response.headers.get('Retry-After') ?? '60', 10)
          const body = (await response.json()) as ErrorResponse

          if (this.onRateLimit === 'wait' && attempt < this.retries) {
            await sleep(retryAfter * 1000)
            continue
          }

          throw mapError(body, retryAfter)
        }

        if (RETRY_STATUS_CODES.has(response.status) && attempt < this.retries) {
          lastError = mapError((await response.json()) as ErrorResponse)
          continue
        }

        const body = (await response.json()) as ErrorResponse
        throw mapError(body)
      } catch (err) {
        clearTimeout(timeoutId)

        if (err instanceof DiapleoError) {
          throw err
        }

        if (attempt < this.retries) {
          lastError = err as Error
          continue
        }

        throw err
      }
    }

    throw lastError ?? new Error('Request failed after retries')
  }

  private buildUrl(path: string, params?: Record<string, string | number | undefined>): string {
    const url = new URL(`${this.baseUrl}${path}`)

    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value))
        }
      }
    }

    return url.toString()
  }
}

function extractRateLimit(headers: Headers): RateLimitInfo | undefined {
  const limit = headers.get('X-RateLimit-Limit')
  if (!limit) return undefined

  return {
    limit: parseInt(limit, 10),
    remaining: parseInt(headers.get('X-RateLimit-Remaining') ?? '0', 10),
    reset: parseInt(headers.get('X-RateLimit-Reset') ?? '0', 10),
    burstLimit: parseInt(headers.get('X-RateLimit-Burst-Limit') ?? '0', 10),
    burstRemaining: parseInt(headers.get('X-RateLimit-Burst-Remaining') ?? '0', 10),
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
