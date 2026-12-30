import { useState } from 'react'
import { CheckSquare, ArrowRight, UserPlus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import type { LeadStage, UserSummary } from '../types'

interface LeadBulkBarProps {
  selectedCount: number
  stages: LeadStage[]
  agents: UserSummary[]
  canAssign: boolean
  onBulkStage: (stageId: number) => Promise<void>
  onBulkAssign: (agentId: number | null) => Promise<void>
  onClearSelection: () => void
  isSubmitting?: boolean
}

export function LeadBulkBar({
  selectedCount,
  stages,
  agents,
  canAssign,
  onBulkStage,
  onBulkAssign,
  onClearSelection,
  isSubmitting = false,
}: LeadBulkBarProps) {
  const [selectedStageId, setSelectedStageId] = useState<string>('')
  const [selectedAgentId, setSelectedAgentId] = useState<string>('')

  if (selectedCount === 0) return null

  const handleStageSubmit = async () => {
    if (!selectedStageId) return
    await onBulkStage(Number(selectedStageId))
    setSelectedStageId('')
  }

  const handleAssignSubmit = async () => {
    if (!selectedAgentId) return
    const agentId = selectedAgentId === 'unassigned' ? null : Number(selectedAgentId)
    await onBulkAssign(agentId)
    setSelectedAgentId('')
  }

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-2xl border border-[#E5E7EB] dark:border-[#1A1A1F] bg-white/95 dark:bg-[#000000]/95 px-5 py-3 shadow-2xl backdrop-blur-md transition-all animate-in slide-in-from-bottom-5">
      <div className="flex items-center gap-2 pr-3 border-r border-[#E5E7EB] dark:border-[#1A1A1F] text-sm font-medium">
        <CheckSquare className="h-4 w-4 text-[#E84606] dark:text-[#FF6838]" />
        <span>
          <strong className="font-semibold text-zinc-900 dark:text-zinc-100">{selectedCount}</strong>{' '}
          selected
        </span>
      </div>

      {/* Stage change */}
      <div className="flex items-center gap-2">
        <Select
          containerClassName="w-36"
          className="h-8 text-xs"
          value={selectedStageId}
          onChange={(e) => setSelectedStageId(e.target.value)}
          disabled={isSubmitting}
        >
          <option value="">Move to Stage...</option>
          {stages.map((stage) => (
            <option key={stage.id} value={stage.id}>
              {stage.name}
            </option>
          ))}
        </Select>
        <Button
          size="sm"
          variant="secondary"
          className="h-8 text-xs"
          onClick={handleStageSubmit}
          disabled={!selectedStageId || isSubmitting}
        >
          <ArrowRight className="h-3.5 w-3.5 mr-1" />
          Update Stage
        </Button>
      </div>

      {/* Agent assignment (Managers & Admins only) */}
      {canAssign && (
        <div className="flex items-center gap-2 pl-3 border-l border-[#E5E7EB] dark:border-[#1A1A1F]">
          <Select
            containerClassName="w-36"
            className="h-8 text-xs"
            value={selectedAgentId}
            onChange={(e) => setSelectedAgentId(e.target.value)}
            disabled={isSubmitting}
          >
            <option value="">Assign Agent...</option>
            <option value="unassigned">— Unassigned —</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
              </option>
            ))}
          </Select>
          <Button
            size="sm"
            variant="secondary"
            className="h-8 text-xs"
            onClick={handleAssignSubmit}
            disabled={!selectedAgentId || isSubmitting}
          >
            <UserPlus className="h-3.5 w-3.5 mr-1" />
            Assign
          </Button>
        </div>
      )}

      {/* Clear selection */}
      <Button
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 ml-1"
        onClick={onClearSelection}
        title="Deselect all"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}
