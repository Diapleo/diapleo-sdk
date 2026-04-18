export { DiapleoClient } from './client.js'
export type { ApiResponse, PaginatedApiResponse } from './client.js'

// Error classes
export {
  DiapleoError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  RateLimitError,
  ServerError,
} from './errors.js'

// Types
export type {
  RiskLevel,
  PlanTier,
  ScreenerSort,
  ProtocolSort,
  SortDirection,
  SingleResponse,
  PaginatedResponse,
  PaginationMeta,
  ErrorResponse,
  RateLimitInfo,
  HealthStatus,
  ProtocolSummary,
  ProtocolDetail,
  ProtocolScores,
  AuditRecord,
  ScreenerProtocol,
  WalletPosition,
  WalletRiskData,
  UsageData,
  DiapleoClientConfig,
  ProtocolListParams,
  ScreenerListParams,
} from './types.js'
