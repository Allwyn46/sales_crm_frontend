import { api } from '@/lib/api'
import type {
  ReassignPayload,
  ReassignResult,
  TeamItem,
  TeamMember,
  UserFormPayload,
} from './types'

export const teamApi = {
  getTeams: async (): Promise<{ data: TeamItem[] }> => {
    const res = await api.get('/teams')
    return res.data
  },

  createTeam: async (payload: { name: string; description?: string | null }): Promise<{ data: TeamItem }> => {
    const res = await api.post('/teams', payload)
    return res.data
  },

  updateTeam: async (id: number, payload: { name: string; description?: string | null }): Promise<{ data: TeamItem }> => {
    const res = await api.put(`/teams/${id}`, payload)
    return res.data
  },

  deleteTeam: async (id: number): Promise<void> => {
    await api.delete(`/teams/${id}`)
  },

  getMembers: async (params?: {
    month?: string
    team_id?: number
    status?: 'active' | 'inactive' | ''
  }): Promise<{ data: TeamMember[] }> => {
    const res = await api.get('/team/users', { params })
    return res.data
  },

  createMember: async (payload: UserFormPayload): Promise<{ data: TeamMember }> => {
    const res = await api.post('/team/users', payload)
    return res.data
  },

  updateMember: async (id: number, payload: Partial<UserFormPayload>): Promise<{ data: TeamMember }> => {
    const res = await api.put(`/team/users/${id}`, payload)
    return res.data
  },

  deactivateMember: async (id: number, payload: ReassignPayload): Promise<ReassignResult> => {
    const res = await api.patch(`/team/users/${id}/deactivate`, payload)
    return res.data
  },

  reactivateMember: async (id: number): Promise<void> => {
    await api.patch(`/team/users/${id}/reactivate`)
  },

  reassignLeads: async (id: number, payload: ReassignPayload): Promise<ReassignResult> => {
    const res = await api.post(`/team/users/${id}/reassign-leads`, payload)
    return res.data
  },

  saveTargetsBulk: async (payload: {
    month: string
    targets: Array<{ user_id: number; revenue_target: number; deals_target: number }>
  }): Promise<{ message: string }> => {
    const res = await api.put('/targets/bulk', payload)
    return res.data
  },

  copyPreviousTargets: async (month: string): Promise<{ message: string; copied: number }> => {
    const res = await api.post('/targets/copy-previous', { month })
    return res.data
  },
}
