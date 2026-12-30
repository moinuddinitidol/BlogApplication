import { apiClient, unwrapData } from './client'

export const dashboardApi = {
  async getMyDashboard({ fromUtc, toUtc } = {}) {
    const params = {}
    if (fromUtc) params.fromUtc = fromUtc
    if (toUtc) params.toUtc = toUtc
    const res = await apiClient.get('/analytics/dashboard/me', { params })
    return unwrapData(res)
  },
}
