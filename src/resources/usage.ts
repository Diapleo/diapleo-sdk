import type { DiapleoClient, ApiResponse } from '../client.js'
import type { UsageData } from '../types.js'

export class Usage {
  constructor(private readonly client: DiapleoClient) {}

  async get(): Promise<ApiResponse<UsageData>> {
    return this.client.request<UsageData>('/usage')
  }
}
