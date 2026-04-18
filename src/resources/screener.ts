import type { DiapleoClient, PaginatedApiResponse } from '../client.js'
import type { ScreenerListParams, ScreenerProtocol } from '../types.js'

export class Screener {
  constructor(private readonly client: DiapleoClient) {}

  async list(params?: ScreenerListParams): Promise<PaginatedApiResponse<ScreenerProtocol>> {
    return this.client.requestPaginated<ScreenerProtocol>('/screener', {
      params: params as Record<string, string | number | undefined>,
    })
  }
}
