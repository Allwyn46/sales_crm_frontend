export interface LeadStage {
  id: number
  name: string
  order: number
  color: string
  type: 'open' | 'won' | 'lost'
  is_system?: boolean
  is_default?: boolean
}

export interface LeadSource {
  id: number
  name: string
  is_active: boolean
}

export interface Tag {
  id: number
  name: string
  color: string
}

export interface UserSummary {
  id: number
  name: string
  email: string
  team_id?: number | null
}

export interface LeadNote {
  id: number
  content: string
  created_at: string
  user?: {
    id: number
    name: string
  }
}

export interface Lead {
  id: number
  name: string
  phone: string
  phone_normalized?: string | null
  email: string | null
  company: string | null
  status: string
  status_label?: string
  source?: string | null
  source_label?: string | null
  stage_id: number | null
  stage?: LeadStage | null
  source_id: number | null
  source_model?: LeadSource | null
  value: number | null
  notes: string | null
  lost_reason?: string | null
  is_duplicate: boolean
  duplicate_of_id: number | null
  duplicate_of?: {
    id: number
    name: string
    phone: string
  } | null
  last_called_at: string | null
  follow_up_at: string | null
  won_at?: string | null
  team_id?: number | null
  assigned_to?: UserSummary | null
  created_by?: UserSummary | null
  tags?: Tag[]
  lead_notes?: LeadNote[]
  created_at: string
  updated_at: string
}

export interface MetaOptions {
  stages: LeadStage[]
  sources: LeadSource[]
  tags: Tag[]
  users: UserSummary[]
  teams?: Array<{ id: number; name: string }>
  indian_states?: Array<{ code: string; name: string }>
  billing_defaults?: {
    is_configured: boolean
    is_gst_registered: boolean
    default_sac_hsn?: string | null
    default_gst_rate_bps: number
  }
}

export interface CsvImportError {
  row: number
  name?: string
  phone?: string
  reason: string
}

export interface CsvImport {
  id: number
  filename: string
  total_rows: number
  imported_rows: number
  duplicate_rows: number
  failed_rows: number
  status: 'pending' | 'processing' | 'completed' | 'failed'
  errors: CsvImportError[]
  created_at: string
  user: {
    id: number
    name: string
  }
}

export interface LeadFilters {
  search?: string
  stage_id?: number
  source_id?: number
  tag?: number
  unassigned?: boolean
  is_duplicate?: boolean
  assigned_to_id?: number
  sort?: string
  page?: number
  per_page?: number
  view?: 'all' | 'my_leads' | 'unassigned' | 'duplicates'
}

export interface FollowUpItem {
  id: number
  lead_id: number
  assigned_to_id: number | null
  title: string
  notes: string | null
  priority: 'low' | 'normal' | 'high'
  status: 'pending' | 'completed' | 'rescheduled' | 'cancelled'
  due_at: string
  completed_at: string | null
  is_overdue: boolean
  time_label: string
  date_label: string
  lead: {
    id: number
    name: string
    company: string | null
    phone: string | null
    value: number | null
    stage: { id: number; name: string; color: string } | null
  } | null
  assigned_to: { id: number; name: string } | null
}

export interface FollowUpCounts {
  overdue: number
  today: number
  upcoming: number
  completed: number
}

export interface PaginationMeta {
  current_page: number
  from: number | null
  last_page: number
  per_page: number
  to: number | null
  total: number
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: PaginationMeta
  links?: {
    first: string
    last: string
    prev: string | null
    next: string | null
  }
}
