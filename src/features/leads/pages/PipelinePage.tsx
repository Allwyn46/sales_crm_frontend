import { useState, useMemo, type DragEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import NumberFlow from '@number-flow/react'
import {
  Plus,
  Kanban,
  TableProperties,
  GripVertical,
} from 'lucide-react'
import { toast } from '@/components/base/toast/toast'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { leadsApi } from '../api/leadsApi'
import { followupsApi } from '../api/followupsApi'
import type { Lead, LeadStage, PaginatedResponse } from '../types'
import { LostReasonModal } from '../components/LostReasonModal'

export default function PipelinePage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [selectedRep, setSelectedRep] = useState('all')
  const [selectedSize, setSelectedSize] = useState('all')
  const [draggingLeadId, setDraggingLeadId] = useState<number | null>(null)
  const [dragOverStageId, setDragOverStageId] = useState<number | null>(null)
  const [pendingLostDrop, setPendingLostDrop] = useState<{
    lead: Lead
    targetStage: LeadStage
  } | null>(null)

  const { data: leadsData } = useQuery({
    queryKey: ['leads-pipeline'],
    queryFn: () => leadsApi.getLeads({ per_page: 100 }),
  })

  const { data: metaData } = useQuery({
    queryKey: ['meta-options'],
    queryFn: () => leadsApi.getMetaOptions(),
    staleTime: 5 * 60 * 1000,
  })

  const { data: todayFollowUps } = useQuery({
    queryKey: ['follow-ups', 'today'],
    queryFn: () => followupsApi.getFollowUps({ scope: 'today' }),
    staleTime: 60 * 1000,
  })

  const leads = useMemo(() => leadsData?.data || [], [leadsData])
  const stages = useMemo(() => metaData?.data.stages || [], [metaData])
  const agents = useMemo(() => metaData?.data.users || [], [metaData])

  const moveStageMutation = useMutation({
    mutationFn: ({
      leadId,
      stageId,
      lostReason,
    }: {
      leadId: number
      stageId: number
      lostReason?: string
    }) =>
      leadsApi.updateLead(leadId, {
        stage_id: stageId,
        ...(lostReason ? { lost_reason: lostReason } : {}),
      }),
    onMutate: async ({ leadId, stageId, lostReason }) => {
      await queryClient.cancelQueries({ queryKey: ['leads-pipeline'] })
      const previous = queryClient.getQueryData<PaginatedResponse<Lead>>(['leads-pipeline'])
      const targetStage = stages.find((s) => s.id === stageId)

      queryClient.setQueryData<PaginatedResponse<Lead>>(['leads-pipeline'], (old) => {
        if (!old) return old
        return {
          ...old,
          data: old.data.map((l) =>
            l.id === leadId
              ? {
                  ...l,
                  stage_id: stageId,
                  stage: targetStage ?? l.stage,
                  lost_reason: targetStage?.type === 'lost' ? (lostReason ?? l.lost_reason) : null,
                }
              : l,
          ),
        }
      })

      return { previous }
    },
    onError: (err: unknown, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['leads-pipeline'], context.previous)
      }
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? (err as { message: string }).message
          : 'Failed to move deal stage'
      toast.error(msg)
    },
    onSuccess: (_res, vars) => {
      const stageName = stages.find((s) => s.id === vars.stageId)?.name || 'Updated stage'
      toast.success(`Moved deal to ${stageName}`)
      queryClient.invalidateQueries({ queryKey: ['leads-pipeline'] })
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  // Filter leads based on rep and size
  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (selectedRep !== 'all' && String(lead.assigned_to?.id) !== selectedRep) {
        return false
      }
      const val = lead.value || 0
      if (selectedSize === 'high' && val < 500000) return false
      if (selectedSize === 'mid' && (val < 200000 || val >= 500000)) return false
      if (selectedSize === 'low' && val >= 200000) return false
      return true
    })
  }, [leads, selectedRep, selectedSize])

  const totalValue = useMemo(() => {
    return filteredLeads.reduce((acc, lead) => acc + (lead.value || 0), 0)
  }, [filteredLeads])

  // Group leads by stage with deterministic value DESC, id DESC sorting
  const columns = useMemo(() => {
    return stages.map((stg) => ({
      ...stg,
      leads: filteredLeads
        .filter((l) => l.stage_id === stg.id)
        .sort((a, b) => ((b.value || 0) - (a.value || 0)) || (b.id - a.id)),
    }))
  }, [stages, filteredLeads])

  const handleDragStart = (e: DragEvent<HTMLDivElement>, lead: Lead) => {
    e.dataTransfer.setData('text/plain', String(lead.id))
    e.dataTransfer.effectAllowed = 'move'
    setDraggingLeadId(lead.id)
  }

  const handleDragEnd = () => {
    setDraggingLeadId(null)
    setDragOverStageId(null)
  }

  const handleDropOnStage = (e: DragEvent<HTMLDivElement>, targetStage: LeadStage) => {
    e.preventDefault()
    setDragOverStageId(null)
    const rawId = e.dataTransfer.getData('text/plain')
    const leadId = Number(rawId) || draggingLeadId
    setDraggingLeadId(null)

    if (!leadId) return
    const lead = leads.find((l) => l.id === leadId)
    if (!lead || lead.stage_id === targetStage.id) return

    if (targetStage.type === 'lost') {
      setPendingLostDrop({ lead, targetStage })
      return
    }

    moveStageMutation.mutate({ leadId: lead.id, stageId: targetStage.id })
  }

  const scheduledTodayCount = todayFollowUps?.counts.today ?? 0
  const nextTodayTask = todayFollowUps?.data[0]

  return (
    <div className="flex flex-col gap-5 w-full max-w-[1680px] mx-auto pt-1 sm:pt-2">
      {/* Top Command Strip / Metric Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-4 md:p-5 gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="flex items-center gap-5">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h1 className="text-lg md:text-xl font-semibold tracking-tight text-gray-900 dark:text-zinc-100">
                Deals Pipeline
              </h1>
              <span className="font-mono text-xs text-[#E84606] bg-[#FFF5F0] dark:bg-[#1C0B05] px-2 py-0.5 rounded-full font-medium border border-[#FDD5C5] dark:border-[#38160B]">
                LIVE
              </span>
            </div>
            <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">
              Drag deals across columns to update stage • Ordered by deal value
            </p>
          </div>

          <div className="h-8 w-px bg-gray-200 dark:bg-[#101114] hidden sm:block" />

          <div className="hidden sm:flex items-baseline gap-2">
            <span className="font-mono text-xl md:text-2xl font-bold text-gray-900 dark:text-zinc-100">
              <NumberFlow
                value={totalValue}
                locales="en-IN"
                format={{ style: 'currency', currency: 'INR', maximumFractionDigits: 0 }}
              />
            </span>
            <span className="text-xs text-gray-400">across {filteredLeads.length} deals</span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <Select
            containerClassName="w-36"
            className="h-8 text-xs"
            value={selectedRep}
            onChange={(e) => setSelectedRep(e.target.value)}
          >
            <option value="all">All Reps</option>
            {agents.map((ag) => (
              <option key={ag.id} value={String(ag.id)}>
                {ag.name}
              </option>
            ))}
          </Select>

          <Select
            containerClassName="w-36"
            className="h-8 text-xs"
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
          >
            <option value="all">All Sizes</option>
            <option value="high">&gt; ₹5,00,000</option>
            <option value="mid">₹2,00,000 – ₹5,00,000</option>
            <option value="low">&lt; ₹2,00,000</option>
          </Select>

          <Button
            size="sm"
            onClick={() => navigate('/leads?action=new')}
            className="h-8 px-3 bg-[#E84606] hover:bg-[#D03B00] text-white text-xs font-medium rounded-lg flex items-center gap-1 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Deal</span>
          </Button>
        </div>
      </div>

      {/* Live Queue Utility Strip */}
      <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl px-4 py-2 flex items-center justify-between text-xs shadow-2xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#E84606]" />
            <span className="font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
              Active Queue
            </span>
            <Link
              to="/followups"
              className="font-mono text-gray-900 dark:text-zinc-100 bg-gray-100 dark:bg-[#101114] px-1.5 py-0.5 rounded hover:underline"
            >
              {scheduledTodayCount} Scheduled Today
            </Link>
          </div>
          {nextTodayTask && (
            <>
              <div className="h-3 w-px bg-gray-200 dark:bg-[#101114] hidden md:block" />
              <div className="hidden md:flex items-center gap-1.5 text-gray-500 dark:text-zinc-400">
                <span>Next Follow-up:</span>
                <Link
                  to={`/leads/${nextTodayTask.lead_id}`}
                  className="font-semibold text-gray-900 dark:text-zinc-100 hover:underline"
                >
                  {nextTodayTask.lead?.company || nextTodayTask.lead?.name}
                </Link>
                <span className="font-mono text-[11px]">({nextTodayTask.time_label} IST)</span>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-gray-400 hidden lg:inline">Drag cards horizontally to advance stage</span>
          <div className="flex items-center border border-gray-200 dark:border-[#1A1A1F] rounded-lg overflow-hidden">
            <button
              type="button"
              className="px-2.5 py-1 bg-gray-100 dark:bg-[#101114] text-[#E84606] dark:text-[#FF6838] font-medium flex items-center gap-1 cursor-pointer text-xs"
            >
              <Kanban className="h-3.5 w-3.5" />
              <span>Board</span>
            </button>
            <Link
              to="/leads"
              className="px-2.5 py-1 bg-white dark:bg-[#000000] text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-[#121316] flex items-center gap-1 text-xs"
            >
              <TableProperties className="h-3.5 w-3.5" />
              <span>Ledger</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Kanban Matrix */}
      <div className="w-full overflow-x-auto pb-4">
        <div className="grid grid-flow-col auto-cols-[minmax(240px,1fr)] gap-3.5 items-start">
          {columns.map((column) => {
            const isWonCol = column.type === 'won'
            const isDropTarget = dragOverStageId === column.id
            const colTotal = column.leads.reduce((acc: number, l: Lead) => acc + (l.value || 0), 0)

            return (
              <div
                key={column.id}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'move'
                  if (dragOverStageId !== column.id) setDragOverStageId(column.id)
                }}
                onDragLeave={() => {
                  if (dragOverStageId === column.id) setDragOverStageId(null)
                }}
                onDrop={(e) => handleDropOnStage(e, column)}
                className={cn(
                  'flex flex-col rounded-xl p-3 border transition-colors min-h-[260px]',
                  isDropTarget
                    ? 'border-[#E84606] dark:border-[#FF6838] bg-[#FFF5F0]/50 dark:bg-[#1C0B05]/40'
                    : isWonCol
                      ? 'bg-[#FFF5F0]/30 dark:bg-[#1C0B05]/20 border-[#FDD5C5] dark:border-[#38160B]'
                      : 'bg-white dark:bg-[#000000] border-[#E5E7EB] dark:border-[#1A1A1F]',
                )}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-gray-100 dark:border-[#1A1A1F]">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: column.color || '#6B7280' }}
                    />
                    <span className="font-semibold text-xs text-gray-900 dark:text-zinc-100">
                      {column.name}
                    </span>
                    <span className="font-mono text-[11px] text-gray-500 bg-gray-100 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] px-1.5 py-0.2 rounded">
                      {column.leads.length}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-gray-900 dark:text-zinc-100">
                    <NumberFlow
                      value={colTotal}
                      locales="en-IN"
                      format={{ style: 'currency', currency: 'INR', maximumFractionDigits: 0 }}
                    />
                  </span>
                </div>

                {/* Deal Cards */}
                <div className="flex flex-col gap-2.5">
                  {column.leads.length === 0 ? (
                    <div className="py-8 text-center text-xs text-gray-400 dark:text-zinc-600 border border-dashed border-gray-200 dark:border-[#1A1A1F] rounded-lg">
                      {isDropTarget ? 'Drop deal here' : 'No deals in this stage'}
                    </div>
                  ) : (
                    column.leads.map((lead: Lead) => {
                      const initials = lead.assigned_to
                        ? lead.assigned_to.name.slice(0, 2).toUpperCase()
                        : 'UN'
                      const isDragging = draggingLeadId === lead.id

                      return (
                        <div
                          key={lead.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, lead)}
                          onDragEnd={handleDragEnd}
                          onClick={() => navigate(`/leads/${lead.id}`)}
                          className={cn(
                            'group bg-white dark:bg-[#000000] border border-gray-200 dark:border-[#1A1A1F] hover:border-[#E84606] dark:hover:border-[#FF6838] rounded-xl p-3 shadow-2xs hover:shadow-xs transition-all cursor-grab active:cursor-grabbing select-none',
                            isDragging && 'opacity-50 border-[#E84606]',
                          )}
                        >
                          <div className="flex items-start justify-between gap-1 mb-1">
                            <span className="font-medium text-xs text-gray-900 dark:text-zinc-100 group-hover:text-[#E84606] dark:group-hover:text-[#FF6838] transition-colors line-clamp-1">
                              {lead.company || lead.name}
                            </span>
                            <GripVertical className="h-3.5 w-3.5 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                          </div>

                          <div className="font-mono text-sm font-bold text-gray-900 dark:text-zinc-100 mb-2">
                            {lead.value ? (
                              <NumberFlow
                                value={lead.value}
                                locales="en-IN"
                                format={{ style: 'currency', currency: 'INR', maximumFractionDigits: 0 }}
                              />
                            ) : (
                              '₹0'
                            )}
                          </div>

                          <div className="flex items-center gap-1 text-gray-500 dark:text-zinc-400 text-[11px] mb-2">
                            <span className="truncate">{lead.name}</span>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-[#1A1A1F] text-[11px]">
                            <span className="font-mono text-gray-500 bg-gray-50 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] px-1.5 py-0.2 rounded truncate max-w-[120px]">
                              {lead.source_model?.name || lead.source_label || 'Direct'}
                            </span>
                            <span
                              title={lead.assigned_to?.name || 'Unassigned'}
                              className="w-5 h-5 rounded-full bg-[#E84606]/10 text-[#E84606] dark:text-[#FF6838] flex items-center justify-center font-mono text-[10px] font-bold shrink-0"
                            >
                              {initials}
                            </span>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Intercept Lost Stage Drop */}
      <LostReasonModal
        open={Boolean(pendingLostDrop)}
        onOpenChange={(open) => {
          if (!open) setPendingLostDrop(null)
        }}
        leadName={pendingLostDrop?.lead.name || ''}
        stageName={pendingLostDrop?.targetStage.name || 'Lost'}
        isSubmitting={moveStageMutation.isPending}
        onConfirm={async (reason) => {
          if (!pendingLostDrop) return
          await moveStageMutation.mutateAsync({
            leadId: pendingLostDrop.lead.id,
            stageId: pendingLostDrop.targetStage.id,
            lostReason: reason,
          })
          setPendingLostDrop(null)
        }}
      />
    </div>
  )
}
