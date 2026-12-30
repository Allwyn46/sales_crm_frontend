import { api } from '@/lib/api'
import type { WorkspaceBillingSettings } from '@/features/documents/types'
import type {
  SettingsPayload,
  SettingsSource,
  SettingsStage,
  SettingsTag,
  StageType,
} from './types'

export const settingsApi = {
  getAll: async (): Promise<SettingsPayload> => {
    const res = await api.get<{ data: SettingsPayload }>('/settings')
    return res.data.data
  },

  createStage: async (payload: {
    name: string
    color: string
    type: StageType
    is_default?: boolean
  }): Promise<SettingsStage> => {
    const res = await api.post<{ data: SettingsStage }>('/settings/stages', payload)
    return res.data.data
  },

  updateStage: async (
    id: number,
    payload: {
      name?: string
      color?: string
      type?: StageType
      is_default?: boolean
    },
  ): Promise<SettingsStage> => {
    const res = await api.put<{ data: SettingsStage }>(`/settings/stages/${id}`, payload)
    return res.data.data
  },

  reorderStages: async (stageIds: number[]): Promise<SettingsStage[]> => {
    const res = await api.patch<{ data: SettingsStage[] }>('/settings/stages/reorder', {
      stage_ids: stageIds,
    })
    return res.data.data
  },

  deleteStage: async (id: number, migrateToStageId?: number): Promise<void> => {
    await api.delete(`/settings/stages/${id}`, {
      data: migrateToStageId ? { migrate_to_stage_id: migrateToStageId } : {},
    })
  },

  createSource: async (payload: { name: string; is_active?: boolean }): Promise<SettingsSource> => {
    const res = await api.post<{ data: SettingsSource }>('/settings/sources', payload)
    return res.data.data
  },

  updateSource: async (
    id: number,
    payload: { name?: string; is_active?: boolean },
  ): Promise<SettingsSource> => {
    const res = await api.put<{ data: SettingsSource }>(`/settings/sources/${id}`, payload)
    return res.data.data
  },

  deleteSource: async (id: number): Promise<void> => {
    await api.delete(`/settings/sources/${id}`)
  },

  createTag: async (payload: { name: string; color: string }): Promise<SettingsTag> => {
    const res = await api.post<{ data: SettingsTag }>('/settings/tags', payload)
    return res.data.data
  },

  updateTag: async (
    id: number,
    payload: { name?: string; color?: string },
  ): Promise<SettingsTag> => {
    const res = await api.put<{ data: SettingsTag }>(`/settings/tags/${id}`, payload)
    return res.data.data
  },

  deleteTag: async (id: number): Promise<void> => {
    await api.delete(`/settings/tags/${id}`)
  },

  updateBilling: async (
    payload: Partial<WorkspaceBillingSettings>,
  ): Promise<WorkspaceBillingSettings> => {
    const res = await api.put<{ data: WorkspaceBillingSettings }>('/settings/billing', payload)
    return res.data.data
  },
}
