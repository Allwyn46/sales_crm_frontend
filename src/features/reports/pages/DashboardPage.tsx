import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import NumberFlow from '@number-flow/react'
import {
  Users,
  Trophy,
  Clock,
  CircleDollarSign,
  CheckCircle2,
  FileText,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { useAuth } from '@/features/auth/useAuth'
import { leadsApi } from '@/features/leads/api/leadsApi'
import { dashboardApi } from '../dashboardApi'
import type { BreakdownMode, BreakdownSortBy, DashboardPeriod } from '../types'
import { LeadsRevenueChart } from '../components/LeadsRevenueChart'
import { PerformanceTable } from '../components/PerformanceTable'

function istTodayDateString(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

const inrCurrency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export default function DashboardPage() {
  const { user, isAdmin, isManager } = useAuth()
  const isLeader = isAdmin || isManager

  const [period, setPeriod] = useState<DashboardPeriod>(() => (isLeader ? 'month' : 'today'))
  const [customFrom, setCustomFrom] = useState<string>(() => istTodayDateString())
  const [customTo, setCustomTo] = useState<string>(() => istTodayDateString())
  const [teamFilter, setTeamFilter] = useState<string>('')
  const [breakdownMode, setBreakdownMode] = useState<BreakdownMode>('agent')
  const [sortBy, setSortBy] = useState<BreakdownSortBy>('revenue')
  const [activityCategory, setActivityCategory] = useState<'all' | 'notes' | 'deals'>('all')

  const { data: metaData } = useQuery({
    queryKey: ['meta-options'],
    queryFn: () => leadsApi.getMetaOptions(),
    staleTime: 300000,
  })

  const { data: dashboardResp, isLoading, isError } = useQuery({
    queryKey: ['dashboard', period, customFrom, customTo, teamFilter, breakdownMode, sortBy],
    queryFn: () =>
      dashboardApi.getDashboard({
        period,
        ...(period === 'custom' ? { from: customFrom, to: customTo } : {}),
        ...(isAdmin && teamFilter ? { team_id: Number(teamFilter) } : {}),
        ...(isLeader ? { breakdown: isAdmin ? breakdownMode : 'agent', sort_by: sortBy } : {}),
      }),
    staleTime: 30 * 1000,
  })

  const d = dashboardResp?.data
  const teams = metaData?.data.teams || []

  const filteredActivities = (d?.recent_activity || []).filter((act) => {
    if (activityCategory === 'all') return true
    return act.category === activityCategory
  })

  const dateWindowLabel = d
    ? d.meta.from_date === d.meta.to_date
      ? `${d.meta.from_date} (IST)`
      : `${d.meta.from_date} → ${d.meta.to_date} (IST)`
    : 'IST (Asia/Kolkata)'

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1680px] mx-auto pt-1 sm:pt-2">
      {/* Top Summary Header / Period Filter Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white dark:bg-[#000000] p-4 md:p-5 border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col leading-tight">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg md:text-xl font-semibold tracking-tight text-gray-900 dark:text-zinc-100">
              Sales Overview
            </h1>
            <span className="font-mono text-xs text-[#E84606] dark:text-[#FF6838] px-2 py-0.5 bg-[#FFF5F0] dark:bg-[#1C0B05] border border-[#FDD5C5] dark:border-[#38160B] rounded-full leading-none font-medium">
              {user?.team?.name || (isAdmin ? 'Organization' : 'Personal')}
            </span>
          </div>
          <p className="text-xs text-gray-400 dark:text-zinc-500 mt-1">
            {dateWindowLabel}
            {d?.meta.target_month ? ` • Quota Month: ${d.meta.target_month}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && teams.length > 0 && (
            <Select
              containerClassName="w-40"
              className="h-8 text-xs"
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
            >
              <option value="">All Teams</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          )}

          {/* Period filter pills */}
          <div className="inline-flex items-center bg-gray-100 dark:bg-[#101114] p-0.5 rounded-lg border border-gray-200 dark:border-[#1A1A1F] text-xs font-medium">
            {(['today', 'week', 'month', 'custom'] as const).map((key) => {
              const label =
                key === 'today'
                  ? 'Today'
                  : key === 'week'
                    ? 'This Week'
                    : key === 'month'
                      ? 'This Month'
                      : 'Custom'
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPeriod(key)}
                  className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                    period === key
                      ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] shadow-2xs font-semibold'
                      : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>

          {period === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs font-mono">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="h-8 rounded-lg border border-border-button-default bg-background-primary-default px-2 text-text-primary"
                aria-label="Custom from date"
              />
              <span className="text-gray-400">→</span>
              <input
                type="date"
                value={customTo}
                min={customFrom}
                onChange={(e) => setCustomTo(e.target.value)}
                className="h-8 rounded-lg border border-border-button-default bg-background-primary-default px-2 text-text-primary"
                aria-label="Custom to date"
              />
            </div>
          )}
        </div>
      </div>

      {d?.meta.teamless_manager && (
        <Alert variant="warning">
          <AlertTitle>No Team Assigned</AlertTitle>
          <AlertDescription>
            Your Manager account has no `team_id` assigned yet. Ask an Admin to assign your team on the Team page.
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner size="lg" label="Loading live dashboard..." />
        </div>
      ) : isError || !d ? (
        <Alert variant="destructive">
          <AlertTitle>Failed to Load Dashboard</AlertTitle>
          <AlertDescription>Unable to retrieve live dashboard metrics. Please refresh.</AlertDescription>
        </Alert>
      ) : (
        <>
          {/* Stat Cards Grid (4 KPI Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: New Leads */}
            <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-4 md:p-5 flex flex-col justify-between shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                  New Leads
                </span>
                <Users className="h-4 w-4 text-gray-400" />
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="font-mono text-2xl md:text-3xl font-bold text-gray-900 dark:text-zinc-100">
                  <NumberFlow value={d.kpis.new_leads.count} locales="en-IN" />
                </span>
                <span
                  className={`font-mono text-[11px] px-2 py-0.5 rounded-full font-medium border ${
                    d.kpis.new_leads.delta_pct >= 0
                      ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 dark:text-emerald-300'
                      : 'text-red-700 bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 dark:text-red-300'
                  }`}
                >
                  {d.kpis.new_leads.delta_pct >= 0 ? '+' : ''}
                  {d.kpis.new_leads.delta_pct}% vs prev
                </span>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-100 dark:border-[#1A1A1F] flex items-center justify-between text-[11px] font-mono text-gray-400 dark:text-zinc-500">
                <span>
                  {d.kpis.new_leads.top_sources[0]
                    ? `${d.kpis.new_leads.top_sources[0].name}: ${d.kpis.new_leads.top_sources[0].count}`
                    : 'No source data'}
                </span>
                <span>
                  {d.kpis.new_leads.top_sources[1]
                    ? `${d.kpis.new_leads.top_sources[1].name}: ${d.kpis.new_leads.top_sources[1].count}`
                    : ''}
                </span>
              </div>
            </div>

            {/* Card 2: Deals Won */}
            <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-4 md:p-5 flex flex-col justify-between shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                  Deals Won
                </span>
                <Trophy className="h-4 w-4 text-[#E84606]" />
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <div className="flex items-baseline gap-1 font-mono">
                  <span className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-zinc-100">
                    <NumberFlow value={d.kpis.deals_won.count} locales="en-IN" />
                  </span>
                  {d.kpis.deals_won.target !== null && (
                    <span className="text-xs text-gray-400">/ {d.kpis.deals_won.target} MTD</span>
                  )}
                </div>
                {d.kpis.deals_won.attainment_pct !== null && (
                  <span className="font-mono text-xs text-[#E84606] dark:text-[#FF6838] font-semibold">
                    {d.kpis.deals_won.attainment_pct}%
                  </span>
                )}
              </div>
              <div className="mt-3 pt-2 flex flex-col gap-1.5">
                <div className="w-full h-1.5 bg-gray-100 dark:bg-[#101114] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#E84606] rounded-full transition-all"
                    style={{ width: `${Math.min(100, d.kpis.deals_won.attainment_pct ?? 0)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-gray-400 dark:text-zinc-500">
                  <span>MTD Won: {d.kpis.deals_won.mtd_count}</span>
                  <span>
                    {d.kpis.deals_won.target !== null
                      ? `Target: ${d.kpis.deals_won.target} deals`
                      : 'Multi-month window'}
                  </span>
                </div>
              </div>
            </div>

            {/* Card 3: Revenue Won */}
            <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-4 md:p-5 flex flex-col justify-between shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                  Revenue Won
                </span>
                <CircleDollarSign className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl md:text-3xl font-bold text-gray-900 dark:text-zinc-100">
                  <NumberFlow
                    value={d.kpis.revenue_won.amount}
                    locales="en-IN"
                    format={{ style: 'currency', currency: 'INR', maximumFractionDigits: 0 }}
                  />
                </span>
                {d.kpis.revenue_won.attainment_pct !== null && (
                  <span className="font-mono text-xs text-emerald-600 font-semibold">
                    {d.kpis.revenue_won.attainment_pct}%
                  </span>
                )}
              </div>
              <div className="mt-3 pt-2 border-t border-gray-100 dark:border-[#1A1A1F] flex items-center justify-between text-[11px] font-mono text-gray-400 dark:text-zinc-500">
                <span>MTD: {inrCurrency.format(d.kpis.revenue_won.mtd_amount)}</span>
                <span>
                  {d.kpis.revenue_won.target !== null
                    ? `Target: ${inrCurrency.format(d.kpis.revenue_won.target)}`
                    : 'No single-month quota'}
                </span>
              </div>
            </div>

            {/* Card 4: Follow-ups Due */}
            <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-4 md:p-5 flex flex-col justify-between shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                  Follow-ups Due
                </span>
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="font-mono text-2xl md:text-3xl font-bold text-gray-900 dark:text-zinc-100">
                  <NumberFlow value={d.kpis.follow_ups_due.total} locales="en-IN" />
                </span>
                <span className="font-mono text-[11px] text-amber-700 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-2 py-0.5 rounded-full font-medium">
                  {d.kpis.follow_ups_due.overdue} overdue
                </span>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-100 dark:border-[#1A1A1F] flex items-center justify-between text-[11px] font-mono text-gray-400 dark:text-zinc-500">
                <span>Due Today: {d.kpis.follow_ups_due.scheduled_today}</span>
                <Link to="/followups" className="text-[#E84606] dark:text-[#FF6838] font-medium hover:underline">
                  Open Queue →
                </Link>
              </div>
            </div>
          </div>

          {/* Main 2-Column Section */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column (8 cols) */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              <LeadsRevenueChart series={d.series} totalLabel={dateWindowLabel} />

              {isLeader && (
                <PerformanceTable
                  rows={d.breakdown}
                  mode={isAdmin ? breakdownMode : 'agent'}
                  isAdmin={isAdmin}
                  sortBy={sortBy}
                  onModeChange={setBreakdownMode}
                  onSortChange={setSortBy}
                />
              )}
            </div>

            {/* Right Column (4 cols) */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              {/* Today's Follow-ups */}
              <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                <div className="h-11 px-5 border-b border-[#E5E7EB] dark:border-[#1A1A1F] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-gray-900 dark:text-zinc-100">
                      Today&apos;s Follow-ups
                    </span>
                    <span className="font-mono text-[11px] text-gray-500 dark:text-zinc-400 bg-gray-100 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] px-2 py-0.5 rounded-full">
                      {d.kpis.follow_ups_due.total} pending
                    </span>
                  </div>
                  <Link
                    to="/followups"
                    className="text-xs font-medium text-[#E84606] dark:text-[#FF6838] hover:underline"
                  >
                    View Queue →
                  </Link>
                </div>

                <div className="divide-y divide-[#E5E7EB] dark:divide-[#1A1A1F]">
                  {d.todays_followups.length === 0 ? (
                    <div className="p-6 text-center text-xs text-gray-400">
                      No follow-ups due today.
                    </div>
                  ) : (
                    d.todays_followups.map((item) => (
                      <div
                        key={item.id}
                        className="px-4 py-3 flex items-center justify-between gap-2 hover:bg-gray-50/80 dark:hover:bg-[#101114] transition-colors text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-mono text-[11px] font-medium ${
                                item.is_overdue ? 'text-red-500' : 'text-gray-500 dark:text-zinc-400'
                              }`}
                            >
                              {item.time_label}
                            </span>
                            <Link
                              to={`/leads/${item.lead_id}`}
                              className="font-medium text-gray-900 dark:text-zinc-100 hover:underline truncate"
                            >
                              {item.lead_name}
                            </Link>
                          </div>
                          <p className="text-[11px] text-gray-400 truncate mt-0.5">
                            {item.objective}
                            {isLeader && item.owner_name ? ` • ${item.owner_name}` : ''}
                          </p>
                        </div>

                        <Link
                          to={`/leads/${item.lead_id}`}
                          className="shrink-0 inline-flex items-center h-6 px-2.5 bg-white dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] rounded text-[11px] font-medium text-gray-800 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-[#121316]"
                        >
                          Open
                        </Link>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Recent Activity Feed */}
              <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                <div className="h-11 px-5 border-b border-[#E5E7EB] dark:border-[#1A1A1F] flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-900 dark:text-zinc-100">
                    Recent Activity
                  </span>
                  <div className="inline-flex items-center text-[11px] bg-gray-100 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] rounded-lg p-0.5">
                    {(['all', 'notes', 'deals'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActivityCategory(cat)}
                        className={`px-2 py-0.5 rounded cursor-pointer capitalize ${
                          activityCategory === cat
                            ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold shadow-2xs'
                            : 'text-gray-500 hover:text-gray-900 dark:hover:text-zinc-100'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 flex flex-col gap-3.5 divide-y divide-[#E5E7EB] dark:divide-[#1A1A1F]">
                  {filteredActivities.length === 0 ? (
                    <div className="py-6 text-center text-xs text-gray-400">
                      No recent activity recorded yet.
                    </div>
                  ) : (
                    filteredActivities.map((act) => (
                      <div key={act.id} className="pt-3 first:pt-0">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5 font-medium text-gray-900 dark:text-zinc-100">
                            {act.category === 'deals' ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <FileText className="h-3.5 w-3.5 text-[#E84606]" />
                            )}
                            <span>{act.title}</span>
                          </div>
                          <span className="font-mono text-[11px] text-gray-400">{act.time_label}</span>
                        </div>
                        <p className="text-xs text-gray-600 dark:text-zinc-400 mt-1 leading-snug">
                          <Link to={`/leads/${act.lead_id}`} className="font-medium text-gray-800 dark:text-zinc-200 hover:underline">
                            {act.person}
                          </Link>
                          : {act.desc}
                        </p>
                        {act.amount !== null && (
                          <div className="mt-1.5 inline-flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-2 py-0.5 rounded text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                            {inrCurrency.format(act.amount)} Won
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
