import { describe, it, expect, vi, beforeEach } from 'vitest'
import { DiapleoClient } from '../src/client.js'
import { ForbiddenError } from '../src/errors.js'

function mockFetch(body: unknown, status = 200) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    json: () => Promise.resolve(body),
  })
}

describe('Wallet', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('scan() calls /wallet/{address}', async () => {
    const fetchMock = mockFetch({
      success: true,
      data: {
        address: '0x1234',
        chain: 'evm',
        sanctionMatch: null,
        portfolioScore: 2.5,
        riskLevel: 'low',
        positions: [],
        positionsAvailable: true,
        positionSource: 'zerion',
        totalUsdValue: 50000,
        positionCount: 0,
        scannedAt: '2026-04-18T00:00:00Z',
      },
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123', retries: 0 })
    const result = await client.wallet.scan('0x1234')

    expect(result.data.address).toBe('0x1234')
    expect(result.data.chain).toBe('evm')

    const [url] = fetchMock.mock.calls[0]
    expect(url).toContain('/wallet/0x1234')
  })

  it('scan() supports ENS names', async () => {
    const fetchMock = mockFetch({
      success: true,
      data: {
        address: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
        chain: 'evm',
        resolvedFrom: 'vitalik.eth',
        sanctionMatch: null,
        portfolioScore: 3.0,
        riskLevel: 'low',
        positions: [],
        positionsAvailable: true,
        positionSource: 'zerion',
        totalUsdValue: 100000,
        positionCount: 0,
        scannedAt: '2026-04-18T00:00:00Z',
      },
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123', retries: 0 })
    const result = await client.wallet.scan('vitalik.eth')

    expect(result.data.resolvedFrom).toBe('vitalik.eth')
  })

  it('scan() throws ForbiddenError on free tier', async () => {
    const fetchMock = mockFetch(
      { success: false, data: null, error: { code: 'FORBIDDEN', message: 'Upgrade to Pro', status: 403 } },
      403,
    )
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_free', retries: 0 })
    await expect(client.wallet.scan('0x1234')).rejects.toBeInstanceOf(ForbiddenError)
  })
})
