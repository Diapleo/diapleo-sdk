import { describe, it, expect, vi, beforeEach } from 'vitest'
import { DiapleoClient } from '../src/client.js'

function mockFetch(body: unknown, status = 200) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    json: () => Promise.resolve(body),
  })
}

describe('Screener', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('list() calls /screener with dimension filters', async () => {
    const fetchMock = mockFetch({
      success: true,
      data: [{
        id: 'aave-v3',
        name: 'Aave V3',
        category: 'lending',
        chains: ['ethereum'],
        coverage_score: 8.5,
        composite_score: 1.8,
        credit_risk: 1.5,
        counterparty_risk: 1.2,
        liquidity_risk: 2.0,
        oracle_risk: 2.1,
        smart_contract_risk: 1.2,
        liquidity_trap_risk: 1.5,
        risk_level: 'very-low',
        scored_at: '2026-04-18T00:00:00Z',
      }],
      meta: { total: 1, page: 1, per_page: 20, pages: 1 },
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123', retries: 0 })
    const result = await client.screener.list({
      sort: 'compositeScore',
      order: 'desc',
      maxCompositeScore: 5.0,
      maxSmartContractRisk: 3.0,
    })

    expect(result.data[0].smart_contract_risk).toBe(1.2)

    const [url] = fetchMock.mock.calls[0]
    expect(url).toContain('sort=compositeScore')
    expect(url).toContain('maxCompositeScore=5')
    expect(url).toContain('maxSmartContractRisk=3')
  })
})
