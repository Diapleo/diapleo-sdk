import { describe, it, expect, vi, beforeEach } from 'vitest'
import { DiapleoClient } from '../src/client.js'
import { UnauthorizedError, ServerError, RateLimitError } from '../src/errors.js'

function mockFetch(response: {
  status?: number
  body?: unknown
  headers?: Record<string, string>
}) {
  const headers = new Headers(response.headers ?? {})
  return vi.fn().mockResolvedValue({
    ok: (response.status ?? 200) >= 200 && (response.status ?? 200) < 300,
    status: response.status ?? 200,
    headers,
    json: () => Promise.resolve(response.body),
  })
}

function successBody<T>(data: T) {
  return { success: true, data }
}

function errorBody(code: string, message: string, status: number) {
  return { success: false, data: null, error: { code, message, status } }
}

describe('DiapleoClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('requires apiKey', () => {
    expect(() => new DiapleoClient({ apiKey: '' })).toThrow('apiKey is required')
  })

  it('sends X-API-Key header', async () => {
    const fetchMock = mockFetch({
      body: successBody({ status: 'ok', version: '1.0.0' }),
      headers: { 'X-RateLimit-Limit': '100' },
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123' })
    await client.health()

    expect(fetchMock).toHaveBeenCalledOnce()
    const [url, init] = fetchMock.mock.calls[0]
    expect(init.headers['X-API-Key']).toBe('dpk_test_abc123')
  })

  it('uses default base URL', async () => {
    const fetchMock = mockFetch({
      body: successBody({ status: 'ok', version: '1.0.0' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123' })
    await client.health()

    const [url] = fetchMock.mock.calls[0]
    expect(url).toBe('https://diapleo.com/api/v1/health')
  })

  it('allows custom base URL', async () => {
    const fetchMock = mockFetch({
      body: successBody({ status: 'ok', version: '1.0.0' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({
      apiKey: 'dpk_test_abc123',
      baseUrl: 'http://localhost:3000/api/v1',
    })
    await client.health()

    const [url] = fetchMock.mock.calls[0]
    expect(url).toBe('http://localhost:3000/api/v1/health')
  })

  it('strips trailing slashes from baseUrl', async () => {
    const fetchMock = mockFetch({
      body: successBody({ status: 'ok', version: '1.0.0' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({
      apiKey: 'dpk_test_abc123',
      baseUrl: 'http://localhost:3000/api/v1/',
    })
    await client.health()

    const [url] = fetchMock.mock.calls[0]
    expect(url).toBe('http://localhost:3000/api/v1/health')
  })

  it('extracts rate limit headers', async () => {
    const fetchMock = mockFetch({
      body: successBody({ status: 'ok', version: '1.0.0' }),
      headers: {
        'X-RateLimit-Limit': '100',
        'X-RateLimit-Remaining': '97',
        'X-RateLimit-Reset': '1713484800',
        'X-RateLimit-Burst-Limit': '10',
        'X-RateLimit-Burst-Remaining': '8',
      },
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123' })
    const result = await client.health()

    expect(result._rateLimit).toEqual({
      limit: 100,
      remaining: 97,
      reset: 1713484800,
      burstLimit: 10,
      burstRemaining: 8,
    })
  })

  it('throws UnauthorizedError on 401', async () => {
    const fetchMock = mockFetch({
      status: 401,
      body: errorBody('UNAUTHORIZED', 'Invalid API key', 401),
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'bad_key', retries: 0 })
    await expect(client.health()).rejects.toBeInstanceOf(UnauthorizedError)
  })

  it('retries on 500 then succeeds', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        headers: new Headers(),
        json: () => Promise.resolve(errorBody('INTERNAL_ERROR', 'Server error', 500)),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: () => Promise.resolve(successBody({ status: 'ok', version: '1.0.0' })),
      })
    vi.stubGlobal('fetch', fetchFn)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123', retries: 2 })
    const result = await client.health()

    expect(result.data.status).toBe('ok')
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  it('throws after exhausting retries on 500', async () => {
    const fetchMock = mockFetch({
      status: 500,
      body: errorBody('INTERNAL_ERROR', 'Server error', 500),
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123', retries: 1 })
    await expect(client.health()).rejects.toBeInstanceOf(ServerError)
    expect(fetchMock).toHaveBeenCalledTimes(2) // 1 initial + 1 retry
  })

  it('does not retry on 401', async () => {
    const fetchMock = mockFetch({
      status: 401,
      body: errorBody('UNAUTHORIZED', 'Invalid key', 401),
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'bad_key', retries: 2 })
    await expect(client.health()).rejects.toBeInstanceOf(UnauthorizedError)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('throws RateLimitError on 429 with throw mode', async () => {
    const fetchMock = mockFetch({
      status: 429,
      body: errorBody('RATE_LIMIT_EXCEEDED', 'Too many', 429),
      headers: { 'Retry-After': '30' },
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123', onRateLimit: 'throw', retries: 0 })
    const err = await client.health().catch((e) => e)
    expect(err).toBeInstanceOf(RateLimitError)
    expect(err.retryAfter).toBe(30)
  })
})
