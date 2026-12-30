import { api } from '@/lib/api'
import type { BreakdownMode, BreakdownSortBy, DashboardData, DashboardPeriod } from './types'

export const dashboardApi = {
  getDashboard: async (params: {
    period?: DashboardPeriod
    from?: string
    to?: string
    team_id?: number
    breakdown?: BreakdownMode
    sort_by?: BreakdownSortBy
  }): Promise<{ data: DashboardData }> => {
    const res = await api.get('/dashboard', { params })
    return res.data
  },
}
