import type { DiapleoClient, ApiResponse, PaginatedApiResponse } from '../client.js'
import type { ProtocolDetail, ProtocolListParams, ProtocolSummary } from '../types.js'

export class Protocols {
  constructor(private readonly client: DiapleoClient) {}

  async list(params?: ProtocolListParams): Promise<PaginatedApiResponse<ProtocolSummary>> {
    return this.client.requestPaginated<ProtocolSummary>('/protocols', {
      params: params as Record<string, string | number | undefined>,
    })
  }

  async get(id: string): Promise<ApiResponse<ProtocolDetail>> {
    return this.client.request<ProtocolDetail>(`/protocols/${encodeURIComponent(id)}`)
  }
}
