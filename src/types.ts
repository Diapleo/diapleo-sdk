// --- Enums & Literals ---

export type RiskLevel = 'very-low' | 'low' | 'moderate' | 'elevated' | 'high'

export type PlanTier = 'free' | 'pro' | 'institutional' | 'enterprise'

export type ScreenerSort =
  | 'compositeScore'
  | 'creditRisk'
  | 'counterpartyRisk'
  | 'liquidityRisk'
  | 'oracleRisk'
  | 'smartContractRisk'
  | 'liquidityTrapRisk'

export type ProtocolSort = 'compositeScore' | 'name'

export type SortDirection = 'asc' | 'desc'

// --- Response Envelopes ---

export interface SingleResponse<T> {
  success: true
  data: T
}

export interface PaginatedResponse<T> {
  success: true
  data: T[]
  meta: PaginationMeta
}

export interface PaginationMeta {
  total: number
  page: number
  per_page: number
  pages: number
}

export interface ErrorResponse {
  success: false
  data: null
  error: {
    code: string
    message: string
    status: number
    details?: Record<string, string[]>
  }
}

// --- Rate Limit ---

export interface RateLimitInfo {
  limit: number
  remaining: number
  reset: number
  burstLimit: number
  burstRemaining: number
}

// --- Health ---

export interface HealthStatus {
  status: string
  version: string
}

// --- Protocols ---

export interface ProtocolSummary {
  id: string
  name: string
  category: string | null
  chains: string[]
  coverage_score: number | null
  composite_score: number | null
  risk_level: RiskLevel | null
}

export interface ProtocolDetail {
  id: string
  name: string
  slug: string | null
  category: string | null
  chains: string[]
  coverage_score: number | null
  tvl_usd: number | null
  scores: ProtocolScores | null
  audit_history: AuditRecord[]
}

export interface ProtocolScores {
  composite_score: number | null
  risk_level: RiskLevel | null
  scored_at: string | null
  // Pro+ only
  credit_risk?: number | null
  counterparty_risk?: number | null
  liquidity_risk?: number | null
  oracle_risk?: number | null
  smart_contract_risk?: number | null
  liquidity_trap_risk?: number | null
  score_metadata?: Record<string, unknown> | null
}

export interface AuditRecord {
  auditor: string | null
  audit_date: string | null
  findings_summary: unknown
  report_url: string | null
}

// --- Screener ---

export interface ScreenerProtocol {
  id: string
  name: string
  category: string | null
  chains: string[]
  coverage_score: number | null
  composite_score: number | null
  credit_risk: number | null
  counterparty_risk: number | null
  liquidity_risk: number | null
  oracle_risk: number | null
  smart_contract_risk: number | null
  liquidity_trap_risk: number | null
  risk_level: RiskLevel | null
  scored_at: string | null
}

// --- Wallet ---

export interface WalletPosition {
  protocolId: string
  protocolName: string
  usdValue: number
  weight: number
  compositeScore: number | null
  riskLevel: RiskLevel | null
  creditRisk: number | null
  counterpartyRisk: number | null
  liquidityRisk: number | null
  oracleRisk: number | null
  smartContractRisk: number | null
  liquidityTrapRisk: number | null
}

export interface WalletRiskData {
  address: string
  chain: 'evm' | 'solana'
  resolvedFrom?: string
  sanctionMatch: { entity: string; source: string } | null
  portfolioScore: number | null
  riskLevel: RiskLevel | null
  positions: WalletPosition[]
  positionsAvailable: boolean
  positionSource: 'zerion' | 'ethplorer' | 'helius' | 'none'
  totalUsdValue: number
  positionCount: number
  scannedAt: string
}

// --- Usage ---

export interface UsageData {
  key_id: string
  plan: PlanTier
  period_start: string
  period_end: string
  total_requests: number
  quota: number
  quota_utilization_pct: number
  breakdown: {
    protocols: number
    wallet: number
    screener: number
    other: number
  }
}

// --- Client Config ---

export interface DiapleoClientConfig {
  apiKey: string
  baseUrl?: string
  timeout?: number
  retries?: number
  onRateLimit?: 'wait' | 'throw'
}

// --- Query Parameter Types ---

export interface ProtocolListParams {
  page?: number
  per_page?: number
  chain?: string
  category?: string
  min_credit_score?: number
  sort_by?: ProtocolSort
  sort_dir?: SortDirection
}

export interface ScreenerListParams {
  page?: number
  per_page?: number
  sort?: ScreenerSort
  order?: SortDirection
  chain?: string
  category?: string
  maxCompositeScore?: number
  maxCreditRisk?: number
  maxCounterpartyRisk?: number
  maxLiquidityRisk?: number
  maxOracleRisk?: number
  maxSmartContractRisk?: number
  maxLiquidityTrapRisk?: number
}
