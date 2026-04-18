import { describe, it, expect, vi, beforeEach } from 'vitest'
import { DiapleoClient } from '../src/client.js'
import { NotFoundError } from '../src/errors.js'

function mockFetch(body: unknown, status = 200) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    json: () => Promise.resolve(body),
  })
}

describe('Protocols', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('list() calls /protocols with query params', async () => {
    const fetchMock = mockFetch({
      success: true,
      data: [{ id: 'aave-v3', name: 'Aave V3', category: 'lending', chains: ['ethereum'], coverage_score: 8.5, composite_score: 1.8, risk_level: 'very-low' }],
      meta: { total: 1, page: 1, per_page: 20, pages: 1 },
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123', retries: 0 })
    const result = await client.protocols.list({ page: 1, chain: 'ethereum', sort_by: 'compositeScore' })

    expect(result.data).toHaveLength(1)
    expect(result.data[0].id).toBe('aave-v3')
    expect(result.meta.total).toBe(1)

    const [url] = fetchMock.mock.calls[0]
    expect(url).toContain('/protocols')
    expect(url).toContain('chain=ethereum')
    expect(url).toContain('sort_by=compositeScore')
  })

  it('list() works with no params', async () => {
    const fetchMock = mockFetch({
      success: true,
      data: [],
      meta: { total: 0, page: 1, per_page: 20, pages: 0 },
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123', retries: 0 })
    const result = await client.protocols.list()

    expect(result.data).toEqual([])
    const [url] = fetchMock.mock.calls[0]
    expect(url).toBe('https://diapleo.com/api/v1/protocols')
  })

  it('get() calls /protocols/{id}', async () => {
    const fetchMock = mockFetch({
      success: true,
      data: {
        id: 'aave-v3',
        name: 'Aave V3',
        slug: 'aave-v3',
        category: 'lending',
        chains: ['ethereum'],
        coverage_score: 8.5,
        tvl_usd: 12_400_000_000,
        scores: {
          composite_score: 1.8,
          risk_level: 'very-low',
          scored_at: '2026-04-18T00:00:00Z',
          credit_risk: 1.5,
          counterparty_risk: 1.2,
          liquidity_risk: 2.0,
          oracle_risk: 2.1,
          smart_contract_risk: 1.2,
          liquidity_trap_risk: 1.5,
          score_metadata: null,
        },
        audit_history: [
          { auditor: 'Trail of Bits', audit_date: '2023-06-15', findings_summary: null, report_url: null },
        ],
      },
    })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123', retries: 0 })
    const result = await client.protocols.get('aave-v3')

    expect(result.data.id).toBe('aave-v3')
    expect(result.data.scores?.credit_risk).toBe(1.5)
    expect(result.data.audit_history).toHaveLength(1)

    const [url] = fetchMock.mock.calls[0]
    expect(url).toContain('/protocols/aave-v3')
  })

  it('get() throws NotFoundError on 404', async () => {
    const fetchMock = mockFetch(
      { success: false, data: null, error: { code: 'PROTOCOL_NOT_FOUND', message: 'Protocol not found', status: 404 } },
      404,
    )
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123', retries: 0 })
    await expect(client.protocols.get('nonexistent')).rejects.toBeInstanceOf(NotFoundError)
  })

  it('get() encodes special characters in ID', async () => {
    const fetchMock = mockFetch({ success: true, data: {} })
    vi.stubGlobal('fetch', fetchMock)

    const client = new DiapleoClient({ apiKey: 'dpk_test_abc123', retries: 0 })
    await client.protocols.get('some/protocol')

    const [url] = fetchMock.mock.calls[0]
    expect(url).toContain('/protocols/some%2Fprotocol')
  })
})
