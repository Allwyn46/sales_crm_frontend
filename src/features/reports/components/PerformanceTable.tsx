import type { BreakdownMode, BreakdownSortBy, DashboardBreakdownRow } from '../types'

interface PerformanceTableProps {
  rows: DashboardBreakdownRow[]
  mode: BreakdownMode
  isAdmin: boolean
  sortBy: BreakdownSortBy
  onModeChange: (mode: BreakdownMode) => void
  onSortChange: (sortBy: BreakdownSortBy) => void
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function PerformanceTable({
  rows,
  mode,
  isAdmin,
  sortBy,
  onModeChange,
  onSortChange,
}: PerformanceTableProps) {
  return (
    <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
      <div className="min-h-11 px-5 py-2.5 border-b border-[#E5E7EB] dark:border-[#1A1A1F] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-900 dark:text-zinc-100">
            {mode === 'team' ? 'Team Performance Breakdown' : 'Agent Performance Breakdown'}
          </span>
          <span className="font-mono text-[11px] text-gray-500 dark:text-zinc-400 bg-gray-100 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] px-2 py-0.5 rounded-full">
            {rows.length} {mode === 'team' ? 'teams' : 'members'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sort by Deals vs Revenue */}
          <div className="inline-flex items-center text-[11px] bg-gray-100 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => onSortChange('revenue')}
              className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                sortBy === 'revenue'
                  ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
                  : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
              }`}
            >
              Sort: Revenue
            </button>
            <button
              type="button"
              onClick={() => onSortChange('deals')}
              className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                sortBy === 'deals'
                  ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
                  : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
              }`}
            >
              Sort: Deals Won
            </button>
          </div>

          {/* Admin-only By Team / By Agent toggle */}
          {isAdmin && (
            <div className="inline-flex items-center text-[11px] bg-gray-100 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => onModeChange('agent')}
                className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                  mode === 'agent'
                    ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
                    : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
                }`}
              >
                By Agent
              </button>
              <button
                type="button"
                onClick={() => onModeChange('team')}
                className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                  mode === 'team'
                    ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
                    : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
                }`}
              >
                By Team
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="h-8 bg-gray-50/70 dark:bg-[#000000] border-b border-[#E5E7EB] dark:border-[#1A1A1F] text-gray-400 font-semibold uppercase tracking-wider text-[11px]">
              <th className="px-4">{mode === 'team' ? 'Team' : 'Member'}</th>
              <th className="px-3 text-right">Leads</th>
              <th className="px-3 text-right">Deals Won</th>
              <th className="px-3 text-right">Revenue Won</th>
              <th className="px-4 text-right w-40">Target Attainment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1A1A1F]">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-400">
                  No performance data available.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="h-11 hover:bg-gray-50/80 dark:hover:bg-[#101114] transition-colors">
                  <td className="px-4">
                    <div className="flex flex-col">
                      <span className="font-medium text-gray-900 dark:text-zinc-100">
                        {row.name}
                        {row.is_active === false && (
                          <span className="ml-1.5 text-[10px] text-red-500 font-normal">(Inactive)</span>
                        )}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        {mode === 'team'
                          ? `${row.member_count ?? 0} active member(s)`
                          : `${row.role || 'Agent'} • ${row.team_name || 'No Team'}`}
                      </span>
                    </div>
                  </td>

                  <td className="px-3 text-right font-mono text-gray-600 dark:text-zinc-300">
                    {row.leads_assigned}
                  </td>

                  <td className="px-3 text-right font-mono text-gray-900 dark:text-zinc-100">
                    <span className="font-semibold">{row.deals_won}</span>
                    {row.deals_target > 0 && (
                      <span className="text-gray-400"> / {row.deals_target}</span>
                    )}
                  </td>

                  <td className="px-3 text-right font-mono font-semibold text-gray-900 dark:text-zinc-100">
                    {inrFormatter.format(row.revenue_won)}
                    {row.revenue_target > 0 && (
                      <div className="text-[10px] font-normal text-gray-400">
                        Target: {inrFormatter.format(row.revenue_target)}
                      </div>
                    )}
                  </td>

                  <td className="px-4 text-right">
                    {row.attainment_pct !== null ? (
                      <div className="flex flex-col items-end gap-1">
                        <span className="font-mono text-[11px] font-semibold text-[#E84606] dark:text-[#FF6838]">
                          {row.attainment_pct}%
                        </span>
                        <div className="w-24 h-1.5 rounded-full bg-gray-100 dark:bg-[#101114] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#E84606] dark:bg-[#FF6838]"
                            style={{ width: `${Math.min(100, row.attainment_pct)}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <span className="font-mono text-[11px] text-gray-400">No quota</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
