import type { DiapleoClient, ApiResponse } from '../client.js'
import type { WalletRiskData } from '../types.js'

export class Wallet {
  constructor(private readonly client: DiapleoClient) {}

  async scan(address: string): Promise<ApiResponse<WalletRiskData>> {
    return this.client.request<WalletRiskData>(`/wallet/${encodeURIComponent(address)}`)
  }
}
