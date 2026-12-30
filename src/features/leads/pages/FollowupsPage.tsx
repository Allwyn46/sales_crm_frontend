import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarClock, CheckCircle2, Plus } from 'lucide-react'
import { toast } from '@/components/base/toast/toast'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Spinner } from '@/components/ui/spinner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { leadsApi } from '../api/leadsApi'
import { followupsApi, type FollowUpScope } from '../api/followupsApi'
import type { FollowUpItem } from '../types'

function defaultDueInput(): string {
  const d = new Date(Date.now() + 2 * 60 * 60 * 1000)
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`
}

export default function FollowupsPage() {
  const queryClient = useQueryClient()
  const [scope, setScope] = useState<FollowUpScope>('all')
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'normal' | 'low'>('all')

  // Schedule modal state
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [formLeadId, setFormLeadId] = useState<string>('')
  const [formTitle, setFormTitle] = useState('')
  const [formDueAt, setFormDueAt] = useState(defaultDueInput)
  const [formPriority, setFormPriority] = useState<'low' | 'normal' | 'high'>('normal')
  const [formNotes, setFormNotes] = useState('')

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<FollowUpItem | null>(null)
  const [rescheduleDueAt, setRescheduleDueAt] = useState(defaultDueInput)
  const [rescheduleReason, setRescheduleReason] = useState('')

  const { data: followupsResp, isLoading } = useQuery({
    queryKey: ['follow-ups', scope, priorityFilter],
    queryFn: () =>
      followupsApi.getFollowUps({
        scope,
        ...(priorityFilter !== 'all' ? { priority: priorityFilter } : {}),
      }),
  })

  const { data: leadsListResp } = useQuery({
    queryKey: ['leads-followup-picker'],
    queryFn: () => leadsApi.getLeads({ per_page: 50 }),
    enabled: scheduleOpen,
    staleTime: 60 * 1000,
  })

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['follow-ups'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['lead'] })
  }

  const createMutation = useMutation({
    mutationFn: () =>
      followupsApi.createFollowUp({
        lead_id: Number(formLeadId),
        title: formTitle.trim(),
        due_at: formDueAt,
        priority: formPriority,
        notes: formNotes.trim() || null,
      }),
    onSuccess: () => {
      invalidateAll()
      toast.success('Follow-up scheduled')
      setScheduleOpen(false)
      setFormTitle('')
      setFormNotes('')
    },
    onError: () => toast.error('Failed to schedule follow-up'),
  })

  const completeMutation = useMutation({
    mutationFn: (id: number) => followupsApi.completeFollowUp(id),
    onSuccess: (res) => {
      invalidateAll()
      toast.success(res.message)
    },
    onError: () => toast.error('Failed to complete task'),
  })

  const rescheduleMutation = useMutation({
    mutationFn: () => {
      if (!rescheduleTarget) throw new Error('Missing task')
      return followupsApi.rescheduleFollowUp(
        rescheduleTarget.id,
        rescheduleDueAt,
        rescheduleReason.trim() || undefined,
      )
    },
    onSuccess: () => {
      invalidateAll()
      toast.success('Follow-up rescheduled')
      setRescheduleTarget(null)
      setRescheduleReason('')
    },
    onError: () => toast.error('Failed to reschedule task'),
  })

  const batchRescheduleMutation = useMutation({
    mutationFn: (ids: number[]) => followupsApi.batchReschedule(ids, defaultDueInput()),
    onSuccess: (res) => {
      invalidateAll()
      toast.success(res.message)
    },
    onError: () => toast.error('Batch reschedule failed'),
  })

  const tasks = followupsResp?.data || []
  const counts = followupsResp?.counts || { overdue: 0, today: 0, upcoming: 0, completed: 0 }
  const overdueIds = tasks.filter((t) => t.is_overdue).map((t) => t.id)

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1680px] mx-auto pt-1 sm:pt-2 pb-10">
      {/* Header & Quick Counters Strip */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-zinc-100">
              Follow-up Queue
            </h1>
            <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">
              Manage scheduled tasks, follow-up commitments, and daily IST reminders
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {overdueIds.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => batchRescheduleMutation.mutate(overdueIds)}
                isLoading={batchRescheduleMutation.isPending}
              >
                <CalendarClock className="h-3.5 w-3.5 mr-1.5" />
                Reschedule Overdue ({overdueIds.length})
              </Button>
            )}

            <Button
              size="sm"
              onClick={() => {
                setFormDueAt(defaultDueInput())
                setScheduleOpen(true)
              }}
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Schedule Follow-up
            </Button>
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => setScope('overdue')}
            className="text-left bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] hover:border-red-500/50 rounded-xl p-4 md:p-5 flex items-center justify-between shadow-[0_1px_3px_rgba(0,0,0,0.03)] cursor-pointer transition-colors"
          >
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Overdue
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono text-2xl font-bold text-gray-900 dark:text-zinc-100">
                  {counts.overdue}
                </span>
                <span className="text-xs text-gray-400">tasks pending action</span>
              </div>
            </div>
            <span className="font-mono text-xs px-2 py-0.5 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 rounded-full font-medium">
              Action Required
            </span>
          </button>

          <button
            type="button"
            onClick={() => setScope('today')}
            className="text-left bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] hover:border-[#E84606]/50 rounded-xl p-4 md:p-5 flex items-center justify-between shadow-[0_1px_3px_rgba(0,0,0,0.03)] cursor-pointer transition-colors"
          >
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Due Today
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono text-2xl font-bold text-[#E84606] dark:text-[#FF6838]">
                  {counts.today}
                </span>
                <span className="text-xs text-gray-400">tasks to close</span>
              </div>
            </div>
            <span className="font-mono text-xs px-2 py-0.5 bg-[#FFF5F0] dark:bg-[#1C0B05] text-[#E84606] dark:text-[#FF6838] border border-[#FDD5C5] dark:border-[#38160B] rounded-full font-medium">
              Today (IST)
            </span>
          </button>

          <button
            type="button"
            onClick={() => setScope('upcoming')}
            className="text-left bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] hover:border-gray-400/50 rounded-xl p-4 md:p-5 flex items-center justify-between shadow-[0_1px_3px_rgba(0,0,0,0.03)] cursor-pointer transition-colors"
          >
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Upcoming
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono text-2xl font-bold text-gray-900 dark:text-zinc-100">
                  {counts.upcoming}
                </span>
                <span className="text-xs text-gray-400">scheduled ahead</span>
              </div>
            </div>
            <span className="font-mono text-xs px-2 py-0.5 bg-gray-100 dark:bg-[#101114] text-gray-600 dark:text-zinc-400 border border-gray-200 dark:border-[#1A1A1F] rounded-full font-medium">
              Pipeline Normal
            </span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center bg-gray-100 dark:bg-[#101114] p-0.5 rounded-lg border border-gray-200 dark:border-[#1A1A1F] text-xs font-medium">
          {(
            [
              { key: 'all', label: `All Pending (${counts.overdue + counts.today + counts.upcoming})` },
              { key: 'overdue', label: `Overdue (${counts.overdue})` },
              { key: 'today', label: `Today (${counts.today})` },
              { key: 'upcoming', label: `Upcoming (${counts.upcoming})` },
              { key: 'completed', label: `Completed (${counts.completed})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setScope(tab.key)}
              className={cn(
                'px-3 py-1.5 rounded-md cursor-pointer transition-colors',
                scope === tab.key
                  ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
                  : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Select
          containerClassName="w-36"
          className="h-8 text-xs"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as 'all' | 'high' | 'normal' | 'low')}
        >
          <option value="all">All Priorities</option>
          <option value="high">High Priority</option>
          <option value="normal">Normal Priority</option>
          <option value="low">Low Priority</option>
        </Select>
      </div>

      {/* Tasks Table */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner size="lg" label="Loading follow-up queue..." />
        </div>
      ) : (
        <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="h-9 bg-gray-50/70 dark:bg-[#000000] border-b border-[#E5E7EB] dark:border-[#1A1A1F] text-gray-400 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="px-4 w-52">Lead & Company</th>
                  <th className="px-3 w-36 font-mono">Phone</th>
                  <th className="px-3">Task Objective</th>
                  <th className="px-3 w-36 font-mono">Scheduled (IST)</th>
                  <th className="px-3 w-32">Owner</th>
                  <th className="px-4 text-right w-48">Action Strip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1A1A1F]">
                {tasks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                      No follow-up tasks in this view.
                    </td>
                  </tr>
                ) : (
                  tasks.map((task) => {
                    const initials = task.assigned_to
                      ? task.assigned_to.name.slice(0, 2).toUpperCase()
                      : 'UN'

                    return (
                      <tr
                        key={task.id}
                        className="h-12 hover:bg-gray-50/80 dark:hover:bg-[#101114] transition-colors"
                      >
                        <td className="px-4">
                          {task.lead ? (
                            <Link to={`/leads/${task.lead.id}`} className="flex flex-col group">
                              <span className="font-medium text-gray-900 dark:text-zinc-100 group-hover:text-[#E84606] dark:group-hover:text-[#FF6838]">
                                {task.lead.name}
                              </span>
                              <span className="text-[11px] text-gray-400">
                                {task.lead.company || 'Direct Client'}
                              </span>
                            </Link>
                          ) : (
                            '—'
                          )}
                        </td>

                        <td className="px-3 font-mono text-gray-700 dark:text-zinc-300">
                          {task.lead?.phone || '—'}
                        </td>

                        <td className="px-3">
                          <div className="flex items-center gap-2 max-w-md">
                            <Badge
                              variant={
                                task.priority === 'high'
                                  ? 'default'
                                  : task.priority === 'low'
                                    ? 'outline'
                                    : 'secondary'
                              }
                            >
                              {task.priority}
                            </Badge>
                            <span className="truncate font-medium text-gray-800 dark:text-zinc-200">
                              {task.title}
                            </span>
                          </div>
                        </td>

                        <td
                          className={cn(
                            'px-3 font-mono font-medium',
                            task.is_overdue
                              ? 'text-red-600 dark:text-red-400'
                              : task.status === 'completed'
                                ? 'text-emerald-500'
                                : 'text-[#E84606] dark:text-[#FF6838]',
                          )}
                        >
                          {task.date_label}
                        </td>

                        <td className="px-3">
                          <div className="flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded-full bg-gray-100 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] flex items-center justify-center font-mono text-[10px] text-gray-600 dark:text-zinc-300">
                              {initials}
                            </span>
                            <span className="truncate text-gray-700 dark:text-zinc-300">
                              {task.assigned_to?.name || 'Unassigned'}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 text-right">
                          {task.status === 'completed' ? (
                            <Badge variant="success">Completed</Badge>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => {
                                  setRescheduleTarget(task)
                                  setRescheduleDueAt(defaultDueInput())
                                }}
                              >
                                Reschedule
                              </Button>
                              <Button
                                size="xs"
                                onClick={() => completeMutation.mutate(task.id)}
                                isLoading={completeMutation.isPending && completeMutation.variables === task.id}
                              >
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Complete
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Schedule Follow-up Modal */}
      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent onClose={() => setScheduleOpen(false)} className="max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Follow-up Task</DialogTitle>
            <DialogDescription>
              Assign a follow-up reminder in IST (Asia/Kolkata).
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!formLeadId || !formTitle.trim() || !formDueAt) {
                toast.error('Lead, task title, and due date/time are required.')
                return
              }
              createMutation.mutate()
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="fu-lead">Lead</Label>
              <Select
                id="fu-lead"
                value={formLeadId}
                onChange={(e) => setFormLeadId(e.target.value)}
                disabled={createMutation.isPending}
              >
                <option value="">Select a lead...</option>
                {(leadsListResp?.data || []).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} {l.company ? `(${l.company})` : ''}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fu-title">Task Objective</Label>
              <Input
                id="fu-title"
                placeholder="e.g. Send revised annual contract"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                disabled={createMutation.isPending}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fu-due">Due Date & Time (IST)</Label>
                <Input
                  id="fu-due"
                  type="datetime-local"
                  value={formDueAt}
                  onChange={(e) => setFormDueAt(e.target.value)}
                  disabled={createMutation.isPending}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fu-priority">Priority</Label>
                <Select
                  id="fu-priority"
                  value={formPriority}
                  onChange={(e) => setFormPriority(e.target.value as 'low' | 'normal' | 'high')}
                  disabled={createMutation.isPending}
                >
                  <option value="high">High</option>
                  <option value="normal">Normal</option>
                  <option value="low">Low</option>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fu-notes">Notes (Optional)</Label>
              <Textarea
                id="fu-notes"
                rows={2}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                disabled={createMutation.isPending}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setScheduleOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={createMutation.isPending}>
                Schedule Task
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reschedule Modal */}
      <Dialog open={Boolean(rescheduleTarget)} onOpenChange={(open) => !open && setRescheduleTarget(null)}>
        <DialogContent onClose={() => setRescheduleTarget(null)} className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reschedule Follow-up</DialogTitle>
            <DialogDescription>
              {rescheduleTarget?.title} — {rescheduleTarget?.lead?.name}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!rescheduleDueAt) return
              rescheduleMutation.mutate()
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="resched-due">New Due Date & Time (IST)</Label>
              <Input
                id="resched-due"
                type="datetime-local"
                value={rescheduleDueAt}
                onChange={(e) => setRescheduleDueAt(e.target.value)}
                disabled={rescheduleMutation.isPending}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="resched-reason">Reason (Optional)</Label>
              <Textarea
                id="resched-reason"
                rows={2}
                placeholder="Client asked to follow up next Tuesday..."
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                disabled={rescheduleMutation.isPending}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRescheduleTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={rescheduleMutation.isPending}>
                Update Schedule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
