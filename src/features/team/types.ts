export interface TeamItem {
  id: number
  name: string
  description: string | null
  users_count: number
  active_users_count: number
  open_leads_count: number
  created_at?: string
}

export interface MemberTarget {
  month: string
  revenue_target: number
  deals_target: number
}

export interface TeamMember {
  id: number
  name: string
  email: string
  role: 'Admin' | 'Manager' | 'Agent'
  team_id: number | null
  team: { id: number; name: string } | null
  is_active: boolean
  open_leads_count: number
  total_leads_count: number
  target: MemberTarget
}

export interface ReassignPayload {
  target_user_ids?: number[]
  leave_unassigned?: boolean
  scope?: 'open' | 'all'
}

export interface ReassignResult {
  message: string
  reassigned_count: number
  breakdown: Array<{ user_id: number | null; name: string; count: number }>
}

export interface UserFormPayload {
  name: string
  email: string
  password?: string
  role: 'Admin' | 'Manager' | 'Agent'
  team_id: number | null
}
