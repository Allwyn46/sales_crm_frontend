import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import NumberFlow from '@number-flow/react'
import {
  ArrowLeft,
  Phone,
  Mail,
  Building,
  DollarSign,
  Calendar,
  Clock,
  User,
  Tag as TagIcon,
  Copy,
  Edit2,
  Trash2,
  AlertTriangle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button-variants'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import { useAuth } from '@/features/auth/useAuth'
import { leadsApi } from '../api/leadsApi'
import type { LeadFormData } from '../leadSchemas'
import { LeadNotesTimeline } from '../components/LeadNotesTimeline'
import { LeadFormDialog } from '../components/LeadFormDialog'

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>()
  const leadId = Number(id)
  const navigate = useNavigate()
  const { isAdmin, isManager } = useAuth()
  const queryClient = useQueryClient()

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)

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

  // Fetch Meta Options for Edit Dialog
  const { data: metaData } = useQuery({
    queryKey: ['meta-options'],
    queryFn: () => leadsApi.getMetaOptions(),
    staleTime: 5 * 60 * 1000,
  })

  const lead = leadData?.data

  // Mutations
  const updateLeadMutation = useMutation({
    mutationFn: (data: Partial<LeadFormData>) => leadsApi.updateLead(leadId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', leadId] })
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      toast.success('Lead updated successfully')
    },
    onError: (err: unknown) => {
      const msg = typeof err === 'object' && err !== null && 'message' in err
        ? (err as { message: string }).message
        : 'Failed to update lead'
      toast.error(msg)
    },
  })

  const addNoteMutation = useMutation({
    mutationFn: (content: string) => leadsApi.addLeadNote(leadId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', leadId] })
      toast.success('Note added to activity history')
    },
    onError: (err: unknown) => {
      const msg = typeof err === 'object' && err !== null && 'message' in err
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
      const msg = typeof err === 'object' && err !== null && 'message' in err
        ? (err as { message: string }).message
        : 'Failed to delete lead'
      toast.error(msg)
    },
  })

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
    return (
      <div className="space-y-4">
        <Link to="/leads" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'w-fit')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Leads
        </Link>
        <Alert variant="destructive">
          <AlertTitle>Lead Not Found</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : 'The requested lead does not exist or you do not have permission to access it.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const stage = lead.stage
  const sourceName = lead.source_model?.name || lead.source_label || 'Direct'
  const canDelete = isAdmin || isManager

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Link to="/leads" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'w-fit')}>
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Back to Leads
        </Link>

        <div className="flex items-center gap-2">
          {canDelete && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDelete}
              className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 gap-1.5"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditDialogOpen(true)}
            className="gap-1.5"
          >
            <Edit2 className="h-4 w-4" />
            Edit Details
          </Button>

          {/* Click to Call CTA */}
          <a
            href={`tel:${lead.phone}`}
            className={cn(
              buttonVariants({ size: 'sm' }),
              'gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm',
            )}
          >
            <Phone className="h-4 w-4" />
            Call {lead.phone}
          </a>
        </div>
      </div>

      {/* Duplicate Alert Banner */}
      {lead.is_duplicate && (
        <Alert variant="default" className="border-amber-300 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="font-semibold text-amber-800 dark:text-amber-300">
            Duplicate Lead Flagged
          </AlertTitle>
          <AlertDescription className="text-amber-700 dark:text-amber-300/90 text-sm mt-1">
            This lead shares a matching normalized phone or email with an existing record.
            {lead.duplicate_of_id && (
              <span className="ml-2 font-medium">
                Primary Lead:{' '}
                <Link
                  to={`/leads/${lead.duplicate_of_id}`}
                  className="underline hover:text-amber-900 font-semibold"
                >
                  #{lead.duplicate_of_id} {lead.duplicate_of?.name ? `(${lead.duplicate_of.name})` : ''}
                </Link>
              </span>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Header Info Banner */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                {lead.name}
              </h1>
              {stage && (
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: `${stage.color}18`,
                    color: stage.color,
                    border: `1px solid ${stage.color}40`,
                  }}
                >
                  {stage.name}
                </span>
              )}
              <Badge variant="outline" className="text-xs">
                {sourceName}
              </Badge>
              {lead.is_duplicate && (
                <Badge variant="destructive" className="gap-1 text-xs">
                  <Copy className="h-3 w-3" /> Duplicate
                </Badge>
              )}
            </div>
            {lead.company && (
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                <Building className="h-4 w-4" />
                {lead.company}
              </p>
            )}
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center gap-4 border-t md:border-t-0 md:border-l border-zinc-200 dark:border-zinc-800 pt-3 md:pt-0 md:pl-6">
            <div>
              <p className="text-xs text-zinc-400">Deal Value</p>
              <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100 font-mono">
                {lead.value !== null ? (
                  <NumberFlow
                    value={lead.value}
                    format={{ style: 'currency', currency: 'USD' }}
                  />
                ) : (
                  '—'
                )}
              </p>
            </div>
            {lead.follow_up_at && (
              <div>
                <p className="text-xs text-zinc-400">Follow-up Due</p>
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {new Date(lead.follow_up_at).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Contact & Metadata Cards */}
        <div className="space-y-6 lg:col-span-1">
          {/* Contact Details Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" /> Phone
                </span>
                <a
                  href={`tel:${lead.phone}`}
                  className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {lead.phone}
                </a>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" /> Email
                </span>
                {lead.email ? (
                  <a
                    href={`mailto:${lead.email}`}
                    className="font-medium text-blue-600 dark:text-blue-400 hover:underline truncate max-w-[170px]"
                  >
                    {lead.email}
                  </a>
                ) : (
                  <span className="text-zinc-400 text-xs">Not provided</span>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <Building className="h-3.5 w-3.5" /> Company
                </span>
                <span className="text-zinc-800 dark:text-zinc-200">
                  {lead.company || 'Not provided'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <DollarSign className="h-3.5 w-3.5" /> Value
                </span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 font-mono">
                  {lead.value !== null ? (
                    <NumberFlow
                      value={lead.value}
                      format={{ style: 'currency', currency: 'USD' }}
                    />
                  ) : (
                    '—'
                  )}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* CRM Assignment & Timeline Details */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Ownership & Timestamps</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" /> Assigned Agent
                </span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  {lead.assigned_to?.name || 'Unassigned'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" /> Created By
                </span>
                <span className="text-zinc-700 dark:text-zinc-300">
                  {lead.created_by?.name || 'System'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" /> Created On
                </span>
                <span className="text-zinc-600 dark:text-zinc-400 text-xs">
                  {new Date(lead.created_at).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" /> Last Called
                </span>
                <span className="text-zinc-600 dark:text-zinc-400 text-xs">
                  {lead.last_called_at
                    ? new Date(lead.last_called_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Never called'}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Tags */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <TagIcon className="h-4 w-4" /> Tags
              </CardTitle>
            </CardHeader>
            <CardContent>
              {lead.tags && lead.tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {lead.tags.map((tag) => (
                    <span
                      key={tag.id}
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-white shadow-xs"
                      style={{ backgroundColor: tag.color }}
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-400 italic">No tags assigned</p>
              )}
            </CardContent>
          </Card>

          {/* Initial Lead Notes / Remarks */}
          {lead.notes && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Lead Description / Remarks</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
                  {lead.notes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Activity History & Notes Timeline */}
        <div className="lg:col-span-2 space-y-6">
          <LeadNotesTimeline
            notes={lead.lead_notes || []}
            onAddNote={async (content) => {
              await addNoteMutation.mutateAsync(content)
            }}
            isLoading={addNoteMutation.isPending}
          />
        </div>
      </div>

      {/* Edit Dialog */}
      <LeadFormDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        lead={lead}
        metaOptions={metaData?.data}
        canAssign={isAdmin || isManager}
        onSubmit={async (data) => {
          await updateLeadMutation.mutateAsync(data)
        }}
      />
    </div>
  )
}
