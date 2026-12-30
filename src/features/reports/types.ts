export type DashboardPeriod = 'today' | 'week' | 'month' | 'custom'
export type BreakdownMode = 'agent' | 'team'
export type BreakdownSortBy = 'revenue' | 'deals'

export interface DashboardSeriesPoint {
  date: string
  label: string
  new_leads: number
  deals_won: number
  revenue_won: number
}

export interface DashboardBreakdownRow {
  id: number
  name: string
  role?: string
  team_id?: number | null
  team_name?: string
  is_active?: boolean
  member_count?: number
  leads_assigned: number
  deals_won: number
  deals_target: number
  revenue_won: number
  revenue_target: number
  attainment_pct: number | null
}

export interface DashboardFollowUpItem {
  id: number
  lead_id: number
  lead_name: string
  company: string | null
  phone: string | null
  objective: string
  owner_name: string | null
  due_at: string
  time_label: string
  is_overdue: boolean
}

export interface DashboardActivityItem {
  id: string
  category: 'notes' | 'deals'
  title: string
  person: string
  actor: string
  desc: string
  amount: number | null
  lead_id: number
  occurred_at: string
  time_label: string
}

export interface DashboardData {
  meta: {
    period: DashboardPeriod
    timezone: string
    from_date: string
    to_date: string
    target_month: string | null
    breakdown_mode: BreakdownMode | null
    teamless_manager: boolean
  }
  kpis: {
    new_leads: {
      count: number
      prev_count: number
      delta_pct: number
      top_sources: Array<{ name: string; count: number }>
    }
    deals_won: {
      count: number
      mtd_count: number
      target: number | null
      attainment_pct: number | null
    }
    revenue_won: {
      amount: number
      mtd_amount: number
      target: number | null
      attainment_pct: number | null
    }
    follow_ups_due: {
      total: number
      overdue: number
      scheduled_today: number
    }
  }
  series: DashboardSeriesPoint[]
  breakdown: DashboardBreakdownRow[]
  todays_followups: DashboardFollowUpItem[]
  recent_activity: DashboardActivityItem[]
}
