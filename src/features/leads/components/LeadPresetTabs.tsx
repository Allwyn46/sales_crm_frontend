import { Users, UserCheck, UserX, Copy } from 'lucide-react'
import NumberFlow from '@number-flow/react'
import { cn } from '@/lib/utils'

export type LeadViewType = 'all' | 'my_leads' | 'unassigned' | 'duplicates'

interface LeadPresetTabsProps {
  currentView: LeadViewType
  onViewChange: (view: LeadViewType) => void
  isAgentOnly?: boolean
  counts?: {
    all?: number
    my_leads?: number
    unassigned?: number
    duplicates?: number
  }
}

export function LeadPresetTabs({
  currentView,
  onViewChange,
  isAgentOnly = false,
  counts,
}: LeadPresetTabsProps) {
  const tabs: { id: LeadViewType; label: string; icon: typeof Users }[] = [
    { id: 'all', label: 'All Leads', icon: Users },
    { id: 'my_leads', label: 'My Leads', icon: UserCheck },
    { id: 'unassigned', label: 'Unassigned', icon: UserX },
    { id: 'duplicates', label: 'Duplicate Leads', icon: Copy },
  ]

  const visibleTabs = tabs.filter((tab) => {
    if (isAgentOnly && tab.id === 'unassigned') return false
    return true
  })

  return (
    <div className="flex items-center px-4 border-b border-[#E5E7EB] dark:border-[#1A1A1F] overflow-x-auto select-none gap-1 py-1">
      {visibleTabs.map((tab) => {
        const isActive = currentView === tab.id
        const count = counts?.[tab.id]

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onViewChange(tab.id)}
            className={cn(
              'group inline-flex items-center gap-2 border-b-2 px-3 py-2 text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer',
              isActive
                ? 'border-[#E84606] text-[#E84606] dark:border-[#FF6838] dark:text-[#FF6838] font-semibold'
                : 'border-transparent text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:border-gray-300 dark:hover:border-zinc-700',
            )}
          >
            <tab.icon
              className={cn(
                'h-3.5 w-3.5 transition-colors',
                isActive
                  ? 'text-[#E84606] dark:text-[#FF6838]'
                  : 'text-gray-400 group-hover:text-gray-600 dark:text-zinc-500 dark:group-hover:text-zinc-300',
              )}
            />
            <span>{tab.label}</span>
            {typeof count === 'number' && (
              <span
                className={cn(
                  'ml-1 rounded-full px-2 py-0.5 text-[11px] font-mono font-medium',
                  isActive
                    ? 'bg-[#FFF5F0] text-[#E84606] border border-[#FDD5C5] dark:bg-[#1C0B05] dark:text-[#FF6838] dark:border-[#38160B]'
                    : 'bg-gray-100 text-gray-600 dark:bg-[#101114] dark:text-zinc-400 border border-transparent',
                )}
              >
                <NumberFlow value={count} />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
