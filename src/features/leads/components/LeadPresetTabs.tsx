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
  const tabs: { id: LeadViewType; label: string; icon: typeof Users; managerOnly?: boolean }[] = [
    { id: 'all', label: 'All Leads', icon: Users },
    { id: 'my_leads', label: 'My Leads', icon: UserCheck },
    { id: 'unassigned', label: 'Unassigned', icon: UserX },
    { id: 'duplicates', label: 'Duplicate Leads', icon: Copy },
  ]

  // Filter tabs: Agents already only see their own leads, but can switch to duplicates
  const visibleTabs = tabs.filter((tab) => {
    if (isAgentOnly && tab.id === 'unassigned') return false
    return true
  })

  return (
    <div className="flex border-b border-zinc-200 dark:border-zinc-800 space-x-1 overflow-x-auto scrollbar-none">
      {visibleTabs.map((tab) => {
        const isActive = currentView === tab.id
        const count = counts?.[tab.id]

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onViewChange(tab.id)}
            className={cn(
              'group inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-all whitespace-nowrap',
              isActive
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200',
            )}
          >
            <tab.icon
              className={cn(
                'h-4 w-4 transition-colors',
                isActive
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-300',
              )}
            />
            <span>{tab.label}</span>
            {typeof count === 'number' && (
              <span
                className={cn(
                  'ml-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                  isActive
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200'
                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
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
