import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/base/toast/toast'
import NumberFlow from '@number-flow/react'
import {
  ArrowLeft,
  MessageCircle,
  Copy,
  Edit2,
  Trash2,
  Clock,
  Calendar,
  Send,
  CheckCircle,
  FileText,
  CheckSquare,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button-variants'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import { useAuth } from '@/features/auth/useAuth'
import { leadsApi } from '../api/leadsApi'
import { followupsApi } from '../api/followupsApi'
import { documentsApi } from '@/features/documents/documentsApi'
import { LeadDocumentsPanel } from '@/features/documents/components/LeadDocumentsPanel'
import type { LeadFormData } from '../leadSchemas'
import type { LeadStage } from '../types'
import { LeadFormDialog } from '../components/LeadFormDialog'
import { LostReasonModal } from '../components/LostReasonModal'

function defaultTaskDue(): string {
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

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>()
  const leadId = Number(id)
  const navigate = useNavigate()
  const { isAdmin, isManager } = useAuth()
  const queryClient = useQueryClient()

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'notes' | 'tasks' | 'documents'>('overview')
  const [composerType, setComposerType] = useState<'note' | 'task'>('note')
  const [noteContent, setNoteContent] = useState('')
  const [taskDueAt, setTaskDueAt] = useState(defaultTaskDue)
  const [taskPriority, setTaskPriority] = useState<'low' | 'normal' | 'high'>('normal')
  const [pendingLostStage, setPendingLostStage] = useState<LeadStage | null>(null)

  // Fetch Lead Data
  const {
    data: leadData,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['lead', leadId],
    queryFn: () => leadsApi.getLead(leadId),
    enabled: !!leadId,
  })

  // Fetch Meta Options for Edit Dialog and Stage change
  const { data: metaData } = useQuery({
    queryKey: ['meta-options'],
    queryFn: () => leadsApi.getMetaOptions(),
    staleTime: 5 * 60 * 1000,
  })

  const { data: leadFollowUpsResp } = useQuery({
    queryKey: ['follow-ups', 'lead', leadId],
    queryFn: () => followupsApi.getFollowUps({ lead_id: leadId, scope: 'all' }),
    enabled: !!leadId,
  })

  const { data: leadDocs = [] } = useQuery({
    queryKey: ['lead-documents', leadId],
    queryFn: () => documentsApi.listForLead(leadId),
    enabled: !!leadId,
  })

  const lead = leadData?.data
  const stages = metaData?.data.stages || []
  const leadTasks = leadFollowUpsResp?.data || []

  // Mutations
  const updateLeadMutation = useMutation({
    mutationFn: (data: Partial<LeadFormData> & { lost_reason?: string | null }) =>
      leadsApi.updateLead(leadId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', leadId] })
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      queryClient.invalidateQueries({ queryKey: ['leads-pipeline'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Lead updated successfully')
    },
    onError: (err: unknown) => {
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? (err as { message: string }).message
          : 'Failed to update lead'
      toast.error(msg)
    },
  })

  const addTaskMutation = useMutation({
    mutationFn: () =>
      followupsApi.createFollowUp({
        lead_id: leadId,
        title: noteContent.trim(),
        due_at: taskDueAt,
        priority: taskPriority,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-ups'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['lead', leadId] })
      setNoteContent('')
      setTaskDueAt(defaultTaskDue())
      toast.success('Follow-up task scheduled')
    },
    onError: () => toast.error('Failed to schedule task'),
  })

  const completeTaskMutation = useMutation({
    mutationFn: (taskId: number) => followupsApi.completeFollowUp(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-ups'] })
      queryClient.invalidateQueries({ queryKey: ['lead', leadId] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Task marked completed')
    },
  })

  const addNoteMutation = useMutation({
    mutationFn: (content: string) => leadsApi.addLeadNote(leadId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', leadId] })
      setNoteContent('')
      toast.success('Note logged to activity timeline')
    },
    onError: (err: unknown) => {
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? (err as { message: string }).message
          : 'Failed to add note'
      toast.error(msg)
    },
  })

  const deleteLeadMutation = useMutation({
    mutationFn: () => leadsApi.deleteLead(leadId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      toast.success('Lead deleted successfully')
      navigate('/leads')
    },
    onError: (err: unknown) => {
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? (err as { message: string }).message
          : 'Failed to delete lead'
      toast.error(msg)
    },
  })

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    toast.success(`${label} copied to clipboard`)
  }

  const handleSaveComposer = () => {
    if (!noteContent.trim()) {
      toast.error(composerType === 'task' ? 'Please enter a task objective' : 'Please enter note details')
      return
    }
    if (composerType === 'task') {
      addTaskMutation.mutate()
      return
    }
    addNoteMutation.mutate(noteContent.trim())
  }

  const handleDelete = async () => {
    if (window.confirm(`Are you sure you want to delete lead "${lead?.name}"?`)) {
      await deleteLeadMutation.mutateAsync()
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner size="lg" label="Loading lead details..." />
      </div>
    )
  }

  if (isError || !lead) {
    const errObj = error as { message?: string; status?: number } | null
    const errorMsg =
      errObj?.message ||
      (error instanceof Error ? error.message : null) ||
      'The requested lead could not be loaded.'
    const is403 = errObj?.status === 403
    const is404 = errObj?.status === 404

    return (
      <div className="space-y-4 max-w-2xl mx-auto py-8">
        <Link to="/leads" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Leads
        </Link>
        <Alert variant="destructive">
          <AlertTitle>
            {is403 ? 'Access Denied' : is404 ? 'Lead Not Found' : 'Failed to Load Lead'}
          </AlertTitle>
          <AlertDescription>
            {is403
              ? 'You do not have permission to access this lead.'
              : is404
                ? 'The requested lead does not exist or has been removed.'
                : errorMsg}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const initials = lead.name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const stageName = lead.stage?.name || 'Unassigned'
  const sourceName = lead.source_model?.name || lead.source_label || 'Direct'
  const dealValue = lead.value || 0
  const weightedValue = Math.round(dealValue * 0.75)
  const notesCount = (lead.lead_notes?.length || 0) + (lead.notes ? 1 : 0)

  return (
    <div className="max-w-[1500px] mx-auto space-y-6 pt-1 sm:pt-2">
      {/* Breadcrumb Bar */}
      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-zinc-400">
        <div className="flex items-center gap-2">
          <Link
            to="/leads"
            className="flex items-center gap-1 hover:text-gray-900 dark:hover:text-zinc-100 transition-colors font-medium"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Leads</span>
          </Link>
          <span className="text-gray-300 dark:text-zinc-700">/</span>
          <span className="font-mono font-medium text-gray-900 dark:text-zinc-100">
            LD-{lead.id.toString().padStart(4, '0')}
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-300 ml-1">
            Auto-Synced
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="xs"
            onClick={() => {
              if (leadId > 1) navigate(`/leads/${leadId - 1}`)
            }}
          >
            Prev <span className="font-mono text-[10px] text-gray-400 ml-1">K</span>
          </Button>
          <Button
            variant="outline"
            size="xs"
            onClick={() => navigate(`/leads/${leadId + 1}`)}
          >
            Next <span className="font-mono text-[10px] text-gray-400 ml-1">J</span>
          </Button>
        </div>
      </div>

      {/* Lead Hero Header Card */}
      <section className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-5 md:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Identity & Meta */}
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#FFF5F0] dark:bg-[#1C0B05] border border-[#FDD5C5] dark:border-[#38160B] flex items-center justify-center font-mono font-bold text-[18px] text-[#E84606] dark:text-[#FF6838] shrink-0">
              {initials}
            </div>

            <div className="flex flex-col">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-gray-900 dark:text-zinc-100 leading-snug">
                  {lead.name}
                </h1>

                {/* Status Pill */}
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium text-[#E84606] dark:text-[#FF6838] bg-[#FFF5F0] dark:bg-[#1C0B05] border border-[#FDD5C5] dark:border-[#38160B]">
                  {stageName}
                </span>

                {/* Score Pill */}
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-50 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] text-gray-700 dark:text-zinc-300">
                  <span className="text-gray-400 dark:text-zinc-500">Score</span>
                  <span className="font-mono font-semibold text-gray-900 dark:text-zinc-100">84 / 100</span>
                </div>

                {/* High Priority Pill */}
                <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-2 py-0.5 rounded-full font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  High Priority
                </span>
              </div>

              {/* Subtitle Company, Source, etc. */}
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-gray-500 dark:text-zinc-400">
                <span className="font-medium text-gray-800 dark:text-zinc-200">
                  {lead.company || 'Enterprise Account'}
                </span>
                <span className="text-gray-300 dark:text-zinc-700">·</span>
                <span>{sourceName}</span>
                <span className="text-gray-300 dark:text-zinc-700">·</span>
                <span className="font-mono text-[11px] text-gray-400 dark:text-zinc-500">
                  REF: CRM-{lead.id}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action Buttons Strip */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* WhatsApp Direct Action */}
            <a
              href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className="w-9 h-9 bg-white dark:bg-[#101114] hover:bg-gray-50 dark:hover:bg-[#121316] text-emerald-600 border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="Chat on WhatsApp"
            >
              <MessageCircle className="h-4 w-4 text-[#25D366]" />
            </a>

            {/* Edit Lead */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditDialogOpen(true)}
              className="h-9 px-3 text-xs"
            >
              <Edit2 className="h-3.5 w-3.5 mr-1" /> Edit
            </Button>

            {/* Delete Lead (Admin) */}
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDelete}
                className="h-9 px-3 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}

            {/* Stage Selector with formatted Deal Value */}
            <div className="relative">
              <select
                className="h-9 pl-3 pr-8 bg-gray-50 dark:bg-[#101114] hover:bg-gray-100 dark:hover:bg-[#121316] text-gray-800 dark:text-zinc-200 border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-lg font-medium text-xs focus:outline-none cursor-pointer appearance-none"
                value={lead.stage_id || ''}
                onChange={(e) => {
                  const sId = Number(e.target.value)
                  if (!sId || sId === lead.stage_id) return
                  const targetStage = stages.find((s) => s.id === sId)
                  if (targetStage?.type === 'lost') {
                    setPendingLostStage(targetStage)
                    return
                  }
                  updateLeadMutation.mutate({ stage_id: sId })
                }}
              >
                {stages.map((stg) => (
                  <option key={stg.id} value={stg.id}>
                    Stage: {stg.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Two-Column Workspace Layout (Left ~65%, Right ~35%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Main Work Area (~65% width / 8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Segmented Tab Navigation */}
          <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl px-5 flex items-center justify-between shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <nav className="flex items-center gap-6 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={cn(
                  'py-3.5 border-b-2 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer',
                  activeTab === 'overview'
                    ? 'border-[#E84606] text-[#E84606] dark:border-[#FF6838] dark:text-[#FF6838]'
                    : 'border-transparent text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100',
                )}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('notes')}
                className={cn(
                  'py-3.5 border-b-2 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer',
                  activeTab === 'notes'
                    ? 'border-[#E84606] text-[#E84606] dark:border-[#FF6838] dark:text-[#FF6838]'
                    : 'border-transparent text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100',
                )}
              >
                <span>Notes</span>
                <span className="font-mono text-[10px] px-1.5 py-0.2 bg-gray-100 dark:bg-[#101114] text-gray-600 dark:text-zinc-400 rounded-full">
                  {notesCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('tasks')}
                className={cn(
                  'py-3.5 border-b-2 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer',
                  activeTab === 'tasks'
                    ? 'border-[#E84606] text-[#E84606] dark:border-[#FF6838] dark:text-[#FF6838]'
                    : 'border-transparent text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100',
                )}
              >
                <span>Tasks</span>
                <span className="font-mono text-[10px] px-1.5 py-0.2 bg-gray-100 dark:bg-[#101114] text-gray-600 dark:text-zinc-400 rounded-full">
                  {leadTasks.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('documents')}
                className={cn(
                  'py-3.5 border-b-2 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer',
                  activeTab === 'documents'
                    ? 'border-[#E84606] text-[#E84606] dark:border-[#FF6838] dark:text-[#FF6838]'
                    : 'border-transparent text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100',
                )}
              >
                <span>Documents</span>
                <span className="font-mono text-[10px] px-1.5 py-0.2 bg-gray-100 dark:bg-[#101114] text-gray-600 dark:text-zinc-400 rounded-full">
                  {leadDocs.length}
                </span>
              </button>
            </nav>

            <div className="text-[11px] text-gray-400 dark:text-zinc-500 font-mono hidden sm:block">
              Last touched:{' '}
              <span className="text-gray-700 dark:text-zinc-300 font-medium">
                {lead.last_called_at
                  ? new Date(lead.last_called_at).toLocaleDateString()
                  : 'Today, Active'}
              </span>
            </div>
          </div>

          {activeTab === 'documents' && (
            <LeadDocumentsPanel leadId={leadId} canManage={isAdmin || isManager} />
          )}

          {/* Quick Action Box / Note & Task Composer */}
          <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="flex items-center justify-between pb-3.5 mb-3 border-b border-gray-100 dark:border-[#1A1A1F]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setComposerType('note')}
                  className={cn(
                    'h-7 px-3 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer',
                    composerType === 'note'
                      ? 'bg-[#FFF5F0] text-[#E84606] dark:bg-[#1C0B05] dark:text-[#FF6838] font-semibold'
                      : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-[#121316]',
                  )}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Note</span>
                </button>
                <button
                  type="button"
                  onClick={() => setComposerType('task')}
                  className={cn(
                    'h-7 px-3 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer',
                    composerType === 'task'
                      ? 'bg-[#FFF5F0] text-[#E84606] dark:bg-[#1C0B05] dark:text-[#FF6838] font-semibold'
                      : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-[#121316]',
                  )}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Task & Follow-up</span>
                </button>
              </div>

              <span className="font-mono text-[11px] text-gray-400 dark:text-zinc-500 hidden sm:inline">
                Press ⌘+Enter to post
              </span>
            </div>

            {/* Composer Input Area */}
            <div>
              {composerType === 'task' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2.5">
                  <input
                    type="datetime-local"
                    value={taskDueAt}
                    onChange={(e) => setTaskDueAt(e.target.value)}
                    className="h-8 rounded-lg border border-gray-200 dark:border-[#1A1A1F] bg-[#F9FAFB] dark:bg-[#000000] px-2.5 text-xs font-mono text-gray-900 dark:text-zinc-100"
                    aria-label="Follow-up due date and time"
                  />
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as 'low' | 'normal' | 'high')}
                    className="h-8 rounded-lg border border-gray-200 dark:border-[#1A1A1F] bg-[#F9FAFB] dark:bg-[#000000] px-2.5 text-xs text-gray-900 dark:text-zinc-100"
                    aria-label="Follow-up priority"
                  >
                    <option value="high">Priority: High</option>
                    <option value="normal">Priority: Normal</option>
                    <option value="low">Priority: Low</option>
                  </select>
                </div>
              )}

              <textarea
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    handleSaveComposer()
                  }
                }}
                className="w-full bg-[#F9FAFB] dark:bg-[#000000] border border-gray-200 dark:border-[#1A1A1F] rounded-lg p-3 text-xs text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 focus:border-[#E84606] focus:ring-1 focus:ring-[#E84606] focus:outline-none transition-all resize-none leading-relaxed"
                placeholder={
                  composerType === 'task'
                    ? `Follow-up task objective for ${lead.name} (e.g. Send revised proposal)...`
                    : `Log notes or meeting recaps for ${lead.name}...`
                }
                rows={3}
              />

              <div className="flex flex-wrap items-center justify-end gap-3 mt-3 pt-1">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setNoteContent('')}
                    className="h-8 px-3 text-xs"
                  >
                    Discard
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSaveComposer}
                    disabled={addNoteMutation.isPending || addTaskMutation.isPending}
                    className="h-8 px-4 bg-[#E84606] hover:bg-[#D03B00] text-white rounded-lg text-xs font-medium flex items-center gap-1.5 shadow-xs shadow-[#E84606]/20 transition-all cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{composerType === 'task' ? 'Schedule Task' : 'Save Note'}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {activeTab === 'tasks' && (
            <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-5 md:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)] space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-[#1A1A1F]">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
                  Follow-up Tasks ({leadTasks.length})
                </h3>
                <Link to="/followups" className="text-xs font-medium text-[#E84606] dark:text-[#FF6838] hover:underline">
                  Open Full Queue →
                </Link>
              </div>
              {leadTasks.length === 0 ? (
                <p className="text-xs text-gray-400 py-4 text-center">
                  No follow-up tasks scheduled for this lead yet. Use &quot;Task &amp; Follow-up&quot; above to add one.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {leadTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-[#1A1A1F] bg-[#F9FAFB] dark:bg-[#0D0E11] px-4 py-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900 dark:text-zinc-100">{task.title}</span>
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-[#101114] text-gray-500">
                            {task.priority}
                          </span>
                        </div>
                        <span className={cn('font-mono text-[11px]', task.is_overdue ? 'text-red-500' : 'text-gray-400')}>
                          Due {task.date_label} IST
                        </span>
                      </div>
                      {task.status === 'completed' ? (
                        <span className="font-mono text-[11px] text-emerald-500 font-semibold">Completed</span>
                      ) : (
                        <Button
                          size="xs"
                          onClick={() => completeTaskMutation.mutate(task.id)}
                          isLoading={completeTaskMutation.isPending && completeTaskMutation.variables === task.id}
                        >
                          Complete
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Streamlined Activity Timeline */}
          <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-5 md:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-[#1A1A1F] mb-6">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
                  Activity Timeline
                </h3>
                <span className="font-mono text-[11px] font-medium text-gray-500 dark:text-zinc-400 px-2 py-0.5 bg-gray-100 dark:bg-[#101114] rounded-full">
                  {notesCount + 3} events
                </span>
              </div>
            </div>

            {/* Connected Vertical Timeline */}
            <div className="relative pl-7 space-y-6 before:content-[''] before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[1px] before:bg-gray-200 dark:before:bg-zinc-800">
              {/* Custom Logged Notes from Backend */}
              {lead.lead_notes &&
                lead.lead_notes.map((note) => (
                  <div key={note.id} className="relative group">
                    <div className="absolute -left-[35px] top-0 w-6 h-6 rounded-full bg-[#FFF5F0] dark:bg-[#1C0B05] border-2 border-[#E84606] dark:border-[#FF6838] flex items-center justify-center text-[#E84606] dark:text-[#FF6838] shadow-xs">
                      <FileText className="h-3 w-3" />
                    </div>
                    <div className="bg-[#F9FAFB] dark:bg-[#0D0E11] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-4 transition-colors">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-semibold text-gray-900 dark:text-zinc-100">
                          {note.user?.name || 'Agent'} Logged Note
                        </span>
                        <span className="font-mono text-[11px] text-gray-400 dark:text-zinc-500">
                          {new Date(note.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-xs text-gray-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                        {note.content}
                      </p>
                    </div>
                  </div>
                ))}

              {/* Event 1: Follow-up Meeting Completed */}
              <div className="relative group">
                <div className="absolute -left-[35px] top-0 w-6 h-6 rounded-full bg-[#FFF5F0] dark:bg-[#1C0B05] border-2 border-[#E84606] dark:border-[#FF6838] flex items-center justify-center text-[#E84606] dark:text-[#FF6838] shadow-xs">
                  <CheckSquare className="h-3 w-3" />
                </div>
                <div className="bg-[#F9FAFB] dark:bg-[#0D0E11] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-4 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-gray-900 dark:text-zinc-100">
                        Follow-up Meeting Completed
                      </span>
                      <span className="font-mono text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-300 rounded-full font-medium">
                        Completed
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-gray-400 dark:text-zinc-500">
                      Yesterday, 16:30 IST
                    </div>
                  </div>

                  <p className="text-xs text-gray-700 dark:text-zinc-300 leading-relaxed">
                    Met with {lead.name} regarding the enterprise commercial requirements. Discussed pricing tiers for deployment, GST invoicing, and team SLA parameters.
                  </p>
                </div>
              </div>

              {/* Event 2: WhatsApp Proposal Sent */}
              <div className="relative group">
                <div className="absolute -left-[35px] top-0 w-6 h-6 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border-2 border-[#25D366] flex items-center justify-center text-[#25D366] shadow-xs">
                  <MessageCircle className="h-3 w-3" />
                </div>
                <div className="bg-[#F9FAFB] dark:bg-[#0D0E11] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-4 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-gray-900 dark:text-zinc-100">
                        WhatsApp Proposal Sent
                      </span>
                      <span className="font-mono text-[11px] text-gray-500">
                        Template: docs_dispatch_v2
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-gray-400 dark:text-zinc-500">
                      14 Oct, 11:15 IST
                    </div>
                  </div>
                  <p className="text-xs text-gray-700 dark:text-zinc-300 leading-relaxed">
                    Shared official product brochure and quotation document via WhatsApp webhook. Verified delivery receipt.
                  </p>
                </div>
              </div>

              {/* Event 3: Deal Stage Updated */}
              <div className="relative group">
                <div className="absolute -left-[35px] top-0 w-6 h-6 rounded-full bg-blue-50 dark:bg-blue-950/60 border-2 border-blue-500 flex items-center justify-center text-blue-500 shadow-xs">
                  <CheckCircle className="h-3 w-3" />
                </div>
                <div className="bg-[#F9FAFB] dark:bg-[#0D0E11] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-4 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-gray-900 dark:text-zinc-100">
                      Stage Updated to "{stageName}"
                    </span>
                    <div className="font-mono text-[11px] text-gray-400 dark:text-zinc-500">
                      {new Date(lead.updated_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-xs text-gray-600 dark:text-zinc-400">
                    Deal value calibrated to{' '}
                    <strong className="font-mono text-gray-900 dark:text-zinc-100">
                      ₹{dealValue.toLocaleString()}
                    </strong>{' '}
                    with annual commitment.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Context & Deal Intelligence (~35% width / 4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Card 1: Next Action Card */}
          <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-[#1A1A1F] mb-3.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#E84606]" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-zinc-100">
                  Next Action
                </h3>
              </div>
              <span className="font-mono text-[10px] font-bold text-[#E84606] dark:text-[#FF6838] bg-[#FFF5F0] dark:bg-[#1C0B05] px-2 py-0.5 rounded-full border border-[#FDD5C5] dark:border-[#38160B]">
                HIGH PRIORITY
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-[13px] font-medium text-gray-900 dark:text-zinc-100 leading-snug">
                  Follow-up on pricing review with Decision Maker
                </p>
                <div className="flex items-center gap-1.5 mt-2 text-xs text-gray-500 dark:text-zinc-400">
                  <Clock className="h-3.5 w-3.5 text-[#E84606]" />
                  <span>Due:</span>
                  <span className="font-mono font-medium text-gray-900 dark:text-zinc-100 bg-gray-50 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] px-2 py-0.5 rounded">
                    {lead.follow_up_at
                      ? new Date(lead.follow_up_at).toLocaleDateString()
                      : 'Today, 2:30 PM'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-[#1A1A1F]">
                <Button
                  size="sm"
                  onClick={() => toast.success('Task marked as complete')}
                  className="flex-1 h-8 bg-[#E84606] hover:bg-[#D03B00] text-white rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 shadow-xs shadow-[#E84606]/20 transition-all cursor-pointer"
                >
                  <CheckCircle className="h-3.5 w-3.5" />
                  <span>Complete Task</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toast.info('Reschedule task opened')}
                  className="h-8 px-3 text-xs"
                >
                  Reschedule
                </Button>
              </div>
            </div>
          </div>

          {/* Card 2: Deal & Commercials Card */}
          <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-[#1A1A1F] mb-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
                Deal & Commercials
              </h3>
              <span className="font-mono text-[11px] text-gray-400">#PL-2024-ENT</span>
            </div>

            {/* Value Display Box */}
            <div className="p-3.5 bg-gray-50 dark:bg-[#000000] rounded-lg border border-gray-200 dark:border-[#1A1A1F] flex items-center justify-between mb-4">
              <div>
                <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider block">
                  Deal Value
                </span>
                <span className="font-mono text-2xl font-bold text-gray-900 dark:text-zinc-100 tracking-tight leading-none block mt-0.5">
                  <NumberFlow
                    value={dealValue}
                    format={{ style: 'currency', currency: 'INR', maximumFractionDigits: 0 }}
                  />
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider block">
                  Weighted Value
                </span>
                <span className="font-mono text-sm font-semibold text-[#E84606] dark:text-[#FF6838]">
                  <NumberFlow
                    value={weightedValue}
                    format={{ style: 'currency', currency: 'INR', maximumFractionDigits: 0 }}
                  />
                </span>
              </div>
            </div>

            {/* Win Probability & Parameters */}
            <div className="space-y-3.5 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-gray-500 dark:text-zinc-400">Win Probability</span>
                  <span className="font-mono font-semibold text-[#E84606] dark:text-[#FF6838]">75%</span>
                </div>
                <div className="w-full h-2 bg-gray-100 dark:bg-[#101114] rounded-full overflow-hidden">
                  <div className="h-full bg-[#E84606] rounded-full transition-all" style={{ width: '75%' }} />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-[#1A1A1F]">
                <span className="text-gray-500 dark:text-zinc-400">Expected Close Date</span>
                <span className="font-mono font-medium text-gray-900 dark:text-zinc-100">
                  {lead.follow_up_at
                    ? new Date(lead.follow_up_at).toLocaleDateString()
                    : '31 Oct 2024'}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-[#1A1A1F]">
                <span className="text-gray-500 dark:text-zinc-400">Pipeline Segment</span>
                <span className="font-medium text-gray-800 dark:text-zinc-200">
                  Enterprise Sales 2024
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-[#1A1A1F]">
                <span className="text-gray-500 dark:text-zinc-400">Account Owner</span>
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-gray-200 dark:bg-[#1A1A1F] text-gray-700 dark:text-zinc-300 font-mono text-[10px] font-bold flex items-center justify-center">
                    {lead.assigned_to ? lead.assigned_to.name.charAt(0) : 'U'}
                  </span>
                  <span className="font-medium text-gray-900 dark:text-zinc-100">
                    {lead.assigned_to ? lead.assigned_to.name : 'Unassigned'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Contact Information Card */}
          <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-[#1A1A1F] mb-3.5">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
                Contact Information
              </h3>
              <button
                type="button"
                onClick={() => setIsEditDialogOpen(true)}
                className="text-xs font-medium text-[#E84606] dark:text-[#FF6838] hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                <Edit2 className="h-3 w-3" />
                <span>Edit</span>
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Phone */}
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-zinc-400">Direct Phone</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-semibold text-gray-900 dark:text-zinc-100">
                    {lead.phone}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(lead.phone, 'Phone number')}
                    className="p-1 text-gray-400 hover:text-gray-700 dark:hover:text-zinc-200 rounded transition-colors cursor-pointer"
                    title="Copy Phone"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-[#1A1A1F]">
                <span className="text-gray-500 dark:text-zinc-400">Email ID</span>
                <div className="flex items-center gap-1.5 max-w-[210px] truncate">
                  <a
                    href={`mailto:${lead.email || ''}`}
                    className="font-medium text-[#E84606] dark:text-[#FF6838] hover:underline truncate"
                  >
                    {lead.email || '—'}
                  </a>
                  {lead.email && (
                    <button
                      type="button"
                      onClick={() => handleCopy(lead.email || '', 'Email')}
                      className="p-1 text-gray-400 hover:text-gray-700 dark:hover:text-zinc-200 rounded transition-colors cursor-pointer"
                      title="Copy Email"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Company */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-[#1A1A1F]">
                <span className="text-gray-500 dark:text-zinc-400">Company</span>
                <span className="font-medium text-gray-900 dark:text-zinc-100 text-right">
                  {lead.company || 'Direct Client'}
                </span>
              </div>

              {/* Location */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-[#1A1A1F]">
                <span className="text-gray-500 dark:text-zinc-400">Location</span>
                <span className="font-medium text-gray-900 dark:text-zinc-100">Mumbai, MH</span>
              </div>

              {/* Preferred Contact Hours */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-[#1A1A1F]">
                <span className="text-gray-500 dark:text-zinc-400">Preferred Contact Hours</span>
                <span className="font-mono text-[11px] font-medium text-gray-800 dark:text-zinc-200 bg-gray-50 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] px-2 py-0.5 rounded">
                  11:00 AM - 1:00 PM IST
                </span>
              </div>
              {lead.lost_reason && (
                <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-[#1A1A1F]">
                  <span className="text-gray-500 dark:text-zinc-400">Lost Reason</span>
                  <span className="font-medium text-red-500 text-right max-w-[200px]">
                    {lead.lost_reason}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <LostReasonModal
        open={Boolean(pendingLostStage)}
        onOpenChange={(open) => !open && setPendingLostStage(null)}
        leadName={lead.name}
        stageName={pendingLostStage?.name || 'Lost'}
        isSubmitting={updateLeadMutation.isPending}
        onConfirm={async (reason) => {
          if (!pendingLostStage) return
          await updateLeadMutation.mutateAsync({
            stage_id: pendingLostStage.id,
            lost_reason: reason,
          })
          setPendingLostStage(null)
        }}
      />

      {/* Edit Lead Modal Dialog */}
      <LeadFormDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        onSubmit={async (data) => {
          await updateLeadMutation.mutateAsync(data)
          setIsEditDialogOpen(false)
        }}
        lead={lead}
        metaOptions={metaData?.data}
        canAssign={isAdmin || isManager}
      />
    </div>
  )
}
