import { api } from '@/lib/api'
import type { FollowUpCounts, FollowUpItem } from '../types'

export type FollowUpScope = 'all' | 'overdue' | 'today' | 'upcoming' | 'completed'

export interface FollowUpsResponse {
  data: FollowUpItem[]
  counts: FollowUpCounts
  meta: {
    scope: FollowUpScope
    timezone: string
  }
}

export const followupsApi = {
  async getFollowUps(params?: {
    scope?: FollowUpScope
    lead_id?: number
    priority?: 'low' | 'normal' | 'high'
  }): Promise<FollowUpsResponse> {
    const res = await api.get<FollowUpsResponse>('/follow-ups', { params })
    return res.data
  },

  async createFollowUp(payload: {
    lead_id: number
    title: string
    notes?: string | null
    due_at: string
    priority?: 'low' | 'normal' | 'high'
  }): Promise<{ data: FollowUpItem }> {
    const res = await api.post<{ data: FollowUpItem }>('/follow-ups', payload)
    return res.data
  },

  async completeFollowUp(
    id: number,
    completionNote?: string,
  ): Promise<{ message: string; data: FollowUpItem }> {
    const res = await api.patch<{ message: string; data: FollowUpItem }>(
      `/follow-ups/${id}/complete`,
      completionNote ? { completion_note: completionNote } : {},
    )
    return res.data
  },

  async rescheduleFollowUp(
    id: number,
    dueAt: string,
    reason?: string,
  ): Promise<{ message: string; data: FollowUpItem }> {
    const res = await api.patch<{ message: string; data: FollowUpItem }>(
      `/follow-ups/${id}/reschedule`,
      { due_at: dueAt, ...(reason ? { reason } : {}) },
    )
    return res.data
  },

  async batchReschedule(ids: number[], dueAt: string): Promise<{ message: string; count: number }> {
    const res = await api.patch<{ message: string; count: number }>(
      '/follow-ups/batch-reschedule',
      { ids, due_at: dueAt },
    )
    return res.data
  },
}
