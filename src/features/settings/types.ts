import type { IndianGstState, WorkspaceBillingSettings } from '@/features/documents/types'

export type StageType = 'open' | 'won' | 'lost'

export interface SettingsStage {
  id: number
  name: string
  order: number
  color: string
  type: StageType
  is_system: boolean
  is_default: boolean
  leads_count: number
}

export interface SettingsSource {
  id: number
  name: string
  is_active: boolean
  leads_count: number
}

export interface SettingsTag {
  id: number
  name: string
  color: string | null
  leads_count: number
}

export interface SettingsPayload {
  stages: SettingsStage[]
  sources: SettingsSource[]
  tags: SettingsTag[]
  billing?: WorkspaceBillingSettings
  indian_states?: IndianGstState[]
}
