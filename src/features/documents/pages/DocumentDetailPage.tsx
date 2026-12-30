import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Copy,
  Edit3,
  FileCheck2,
  Printer,
  Save,
  Send,
  Trash2,
  X,
} from 'lucide-react'
import { toast } from '@/components/base/toast/toast'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { useAuth } from '@/features/auth/useAuth'
import { leadsApi } from '@/features/leads/api/leadsApi'
import { DocumentSheet, type DocumentDraftState } from '../components/DocumentSheet'
import { documentsApi } from '../documentsApi'
import type { DocumentType, LeadDocument } from '../types'

function toDraftState(doc: LeadDocument): DocumentDraftState {
  return {
    title: doc.title,
    subtitle: doc.subtitle || '',
    issue_date: doc.issue_date || '',
    due_date: doc.due_date || '',
    service_period: doc.service_period || '',
    place_of_supply_state_code: doc.place_of_supply_state_code || '29',
    tax_regime: doc.tax_regime,
    discount_type: doc.discount_type,
    discount_value: doc.discount_value,
    buyer_snapshot: { ...doc.buyer_snapshot },
    template_sections: JSON.parse(JSON.stringify(doc.template_sections || {})),
    items: (doc.items || []).map((it) => ({ ...it })),
    refresh_from_settings: false,
  }
}

function getErrMsg(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
    return err.message
  }
  return fallback
}

export default function DocumentDetailPage() {
  const { docId } = useParams<{ docId: string }>()
  const id = Number(docId)
  const navigate = useNavigate()
  const { isAdmin, isManager } = useAuth()
  const queryClient = useQueryClient()
  const canManage = isAdmin || isManager

  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState<DocumentDraftState | null>(null)
  const [transitionDialog, setTransitionDialog] = useState<
    null | 'issued' | 'signed' | 'paid' | 'void'
  >(null)
  const [signedByName, setSignedByName] = useState('')
  const [paymentRef, setPaymentRef] = useState('')
  const [voidReason, setVoidReason] = useState('')

  const { data: doc, isLoading, isError, error } = useQuery({
    queryKey: ['document', id],
    queryFn: () => documentsApi.getOne(id),
    enabled: !!id,
  })

  const { data: metaData } = useQuery({
    queryKey: ['meta-options'],
    queryFn: () => leadsApi.getMetaOptions(),
    staleTime: 5 * 60 * 1000,
  })

  const indianStates = metaData?.data.indian_states || []

  const invalidate = (leadId?: number) => {
    void queryClient.invalidateQueries({ queryKey: ['document', id] })
    if (leadId) {
      void queryClient.invalidateQueries({ queryKey: ['lead-documents', leadId] })
      void queryClient.invalidateQueries({ queryKey: ['lead', leadId] })
    }
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!doc || !draft) throw new Error('No draft loaded')
      return documentsApi.updateDraft(doc.id, {
        version: doc.version,
        title: draft.title.trim() || doc.title,
        subtitle: draft.subtitle.trim() || null,
        issue_date: draft.issue_date || null,
        due_date: draft.due_date || null,
        service_period: draft.service_period.trim() || null,
        place_of_supply_state_code: draft.place_of_supply_state_code,
        tax_regime: draft.tax_regime,
        discount_type: draft.discount_type,
        discount_value: draft.discount_value,
        refresh_from_settings: draft.refresh_from_settings,
        buyer_snapshot: draft.buyer_snapshot,
        template_sections: draft.template_sections,
        items: draft.items.map((it) => ({
          title: it.title,
          description: it.description,
          hsn_sac: it.hsn_sac,
          quantity_milli: it.quantity_milli,
          unit: it.unit || 'unit',
          unit_price_paise: it.unit_price_paise,
          discount_paise: it.discount_paise || 0,
          gst_rate_bps: it.gst_rate_bps,
        })),
      })
    },
    onSuccess: (updated) => {
      toast.success('Draft saved')
      setIsEditing(false)
      setDraft(null)
      queryClient.setQueryData(['document', id], updated)
      invalidate(updated.lead_id)
    },
    onError: (err) => toast.error(getErrMsg(err, 'Failed to save draft')),
  })

  const transitionMutation = useMutation({
    mutationFn: async (target: 'issued' | 'signed' | 'paid' | 'void') => {
      if (!doc) throw new Error('Missing document')
      return documentsApi.transition(doc.id, {
        target_status: target,
        signed_by_name: target === 'signed' ? signedByName.trim() : undefined,
        payment_reference: target === 'paid' ? paymentRef.trim() : undefined,
        void_reason: target === 'void' ? voidReason.trim() : undefined,
      })
    },
    onSuccess: (updated) => {
      toast.success(`Document marked ${updated.status}`)
      setTransitionDialog(null)
      setSignedByName('')
      setPaymentRef('')
      setVoidReason('')
      setIsEditing(false)
      setDraft(null)
      queryClient.setQueryData(['document', id], updated)
      invalidate(updated.lead_id)
    },
    onError: (err) => toast.error(getErrMsg(err, 'Failed to update status')),
  })

  const cloneMutation = useMutation({
    mutationFn: (targetType: DocumentType) => {
      if (!doc) throw new Error('Missing document')
      return documentsApi.createForLead(doc.lead_id, {
        doc_type: targetType,
        source_document_id: doc.id,
      })
    },
    onSuccess: (created) => {
      toast.success(`Created ${created.doc_type} draft`)
      invalidate(created.lead_id)
      navigate(`/documents/${created.id}`)
    },
    onError: (err) => toast.error(getErrMsg(err, 'Failed to create document copy')),
  })

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!doc) return
      await documentsApi.deleteDraft(doc.id)
    },
    onSuccess: () => {
      toast.success('Draft deleted')
      if (doc) {
        invalidate(doc.lead_id)
        navigate(`/leads/${doc.lead_id}`)
      }
    },
    onError: (err) => toast.error(getErrMsg(err, 'Failed to delete draft')),
  })

  if (isLoading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Spinner size="lg" label="Loading document..." />
      </div>
    )
  }

  if (isError || !doc) {
    return (
      <div className="max-w-2xl mx-auto pt-4 space-y-4">
        <Alert variant="destructive">
          <AlertTitle>Document Unavailable</AlertTitle>
          <AlertDescription>{getErrMsg(error, 'Document not found or access denied.')}</AlertDescription>
        </Alert>
        <Button variant="outline" size="sm" onClick={() => navigate('/leads')}>
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to Leads
        </Button>
      </div>
    )
  }

  const startEditing = () => {
    setDraft(toDraftState(doc))
    setIsEditing(true)
  }

  const cancelEditing = () => {
    setIsEditing(false)
    setDraft(null)
  }

  const statusBadgeVariant =
    doc.status === 'paid' || doc.status === 'signed'
      ? 'success'
      : doc.status === 'void'
        ? 'destructive'
        : doc.status === 'issued'
          ? 'default'
          : 'outline'

  return (
    <div className="flex flex-col gap-5 w-full max-w-[1440px] mx-auto pt-1 sm:pt-2 pb-10">
      {/* Control Toolbar */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-[#000000] p-4 border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/leads/${doc.lead_id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{doc.lead?.company || doc.lead?.name || `Lead #${doc.lead_id}`}</span>
          </Link>
          <span className="text-zinc-600">/</span>
          <span className="font-mono text-xs font-semibold text-gray-900 dark:text-zinc-100">
            {doc.document_number || `Draft #${doc.id}`}
          </span>
          <Badge variant={statusBadgeVariant} className="uppercase">
            {doc.status}
          </Badge>
          <Badge variant="secondary" className="capitalize">
            {doc.doc_type}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isEditing ? (
            <>
              <Button variant="outline" size="sm" onClick={cancelEditing}>
                <X className="h-3.5 w-3.5 mr-1.5" />
                Cancel
              </Button>
              <Button size="sm" isLoading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
                <Save className="h-3.5 w-3.5 mr-1.5" />
                Save Draft
              </Button>
            </>
          ) : (
            <>
              <Link
                to={`/documents/${doc.id}/print`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center h-8 px-3 rounded-lg border border-border-button-default bg-background-primary-default text-xs font-medium text-text-primary hover:bg-background-primary-hover transition-colors"
              >
                <Printer className="h-3.5 w-3.5 mr-1.5" />
                Print / Save PDF
              </Link>

              {canManage && doc.status === 'draft' && (
                <>
                  <Button variant="outline" size="sm" onClick={startEditing}>
                    <Edit3 className="h-3.5 w-3.5 mr-1.5" />
                    Edit
                  </Button>
                  <Button size="sm" onClick={() => setTransitionDialog('issued')}>
                    <Send className="h-3.5 w-3.5 mr-1.5" />
                    Issue
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    isLoading={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate()}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                    Delete
                  </Button>
                </>
              )}

              {canManage && doc.status === 'issued' && (doc.doc_type === 'contract' || doc.doc_type === 'proposal') && (
                <Button size="sm" onClick={() => setTransitionDialog('signed')}>
                  <FileCheck2 className="h-3.5 w-3.5 mr-1.5" />
                  {doc.doc_type === 'proposal' ? 'Mark Accepted' : 'Mark Signed'}
                </Button>
              )}

              {canManage && doc.status === 'issued' && doc.doc_type === 'invoice' && (
                <Button size="sm" onClick={() => setTransitionDialog('paid')}>
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                  Mark Paid
                </Button>
              )}

              {canManage && doc.status !== 'draft' && (
                <Button
                  variant="outline"
                  size="sm"
                  isLoading={cloneMutation.isPending}
                  onClick={() =>
                    cloneMutation.mutate(
                      doc.doc_type === 'proposal' ? 'invoice' : doc.doc_type,
                    )
                  }
                >
                  <Copy className="h-3.5 w-3.5 mr-1.5" />
                  {doc.doc_type === 'proposal' ? 'Convert to Invoice' : 'Duplicate as Draft'}
                </Button>
              )}

              {canManage &&
                (doc.status === 'issued' || (doc.status === 'signed' && doc.doc_type === 'contract')) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setTransitionDialog('void')}
                  >
                    <Ban className="h-3.5 w-3.5 mr-1.5 text-red-500" />
                    Void
                  </Button>
                )}
            </>
          )}
        </div>
      </div>

      {doc.status === 'void' && doc.void_reason && (
        <Alert variant="destructive">
          <AlertTitle>Voided Document</AlertTitle>
          <AlertDescription>Reason: {doc.void_reason}</AlertDescription>
        </Alert>
      )}

      {/* A4 Geist Grid Sheet */}
      <DocumentSheet
        document={doc}
        isEditing={isEditing}
        draft={draft ?? undefined}
        onDraftChange={setDraft}
        onRefreshFromSettings={() =>
          draft && setDraft({ ...draft, refresh_from_settings: true })
        }
        indianStates={indianStates}
      />

      {/* Transition Confirmation Dialog */}
      <Dialog open={transitionDialog !== null} onOpenChange={(o) => !o && setTransitionDialog(null)}>
        <DialogContent onClose={() => setTransitionDialog(null)}>
          <DialogHeader>
            <DialogTitle className="capitalize">
              {transitionDialog === 'issued'
                ? 'Issue Document'
                : transitionDialog === 'signed'
                  ? 'Record Signature / Acceptance'
                  : transitionDialog === 'paid'
                    ? 'Record Invoice Payment'
                    : 'Void Document'}
            </DialogTitle>
            <DialogDescription>
              {transitionDialog === 'issued'
                ? 'Issuing permanently locks all fields, snapshots workspace billing details, and assigns a sequential FY number.'
                : transitionDialog === 'void'
                  ? 'Voided documents remain archived in the sequential audit trail and cannot be reopened.'
                  : 'Enter confirmation details to update the document lifecycle.'}
            </DialogDescription>
          </DialogHeader>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (transitionDialog) transitionMutation.mutate(transitionDialog)
            }}
          >
            {transitionDialog === 'signed' && (
              <div className="space-y-1.5">
                <Label htmlFor="signed-by">Counterparty Signer Name</Label>
                <Input
                  id="signed-by"
                  value={signedByName}
                  onChange={(e) => setSignedByName(e.target.value)}
                  placeholder="e.g. Arjun Mehta"
                  required
                />
              </div>
            )}

            {transitionDialog === 'paid' && (
              <div className="space-y-1.5">
                <Label htmlFor="payment-ref">Payment Reference (UTR / NEFT / UPI)</Label>
                <Input
                  id="payment-ref"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="e.g. UTR4290817263"
                  required
                />
              </div>
            )}

            {transitionDialog === 'void' && (
              <div className="space-y-1.5">
                <Label htmlFor="void-reason">Reason for Voiding</Label>
                <Input
                  id="void-reason"
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder="e.g. Superseded by revised quotation"
                  required
                />
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTransitionDialog(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={transitionDialog === 'void' ? 'destructive' : 'default'}
                isLoading={transitionMutation.isPending}
              >
                Confirm
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
