import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ExternalLink, FileText, Plus, Printer } from 'lucide-react'
import { toast } from '@/components/base/toast/toast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { documentsApi } from '../documentsApi'
import { formatDocDate, formatInrFromPaise } from '../gstUtils'
import type { DocumentType } from '../types'

interface LeadDocumentsPanelProps {
  leadId: number
  canManage: boolean
}

export function LeadDocumentsPanel({ leadId, canManage }: LeadDocumentsPanelProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['lead-documents', leadId],
    queryFn: () => documentsApi.listForLead(leadId),
    enabled: !!leadId,
  })

  const createMutation = useMutation({
    mutationFn: (docType: DocumentType) => documentsApi.createForLead(leadId, { doc_type: docType }),
    onSuccess: (created) => {
      toast.success(`Created ${created.doc_type} draft`)
      void queryClient.invalidateQueries({ queryKey: ['lead-documents', leadId] })
      navigate(`/documents/${created.id}`)
    },
    onError: (err: unknown) => {
      const msg =
        err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
          ? err.message
          : 'Failed to create document'
      toast.error(msg)
    },
  })

  return (
    <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-5 md:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-[#1A1A1F]">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#E84606] dark:text-[#FF6838]" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
            Client Documents ({docs.length})
          </h3>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="xs"
              variant="outline"
              isLoading={createMutation.isPending && createMutation.variables === 'proposal'}
              onClick={() => createMutation.mutate('proposal')}
            >
              <Plus className="h-3 w-3 mr-1" />
              Proposal
            </Button>
            <Button
              size="xs"
              variant="outline"
              isLoading={createMutation.isPending && createMutation.variables === 'contract'}
              onClick={() => createMutation.mutate('contract')}
            >
              <Plus className="h-3 w-3 mr-1" />
              Contract
            </Button>
            <Button
              size="xs"
              isLoading={createMutation.isPending && createMutation.variables === 'invoice'}
              onClick={() => createMutation.mutate('invoice')}
            >
              <Plus className="h-3 w-3 mr-1" />
              Invoice
            </Button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="flex h-32 items-center justify-center">
          <Spinner size="md" label="Loading documents..." />
        </div>
      ) : docs.length === 0 ? (
        <p className="text-xs text-gray-400 dark:text-zinc-500 py-6 text-center">
          {canManage
            ? 'No proposals, contracts, or invoices created for this lead yet.'
            : 'No issued documents are available for this lead yet.'}
        </p>
      ) : (
        <div className="space-y-2.5">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-[#1A1A1F] bg-[#F9FAFB] dark:bg-[#0D0E11] px-4 py-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-gray-900 dark:text-zinc-100">
                    {doc.document_number || `DRAFT #${doc.id}`}
                  </span>
                  <Badge variant="secondary" className="capitalize">
                    {doc.doc_type}
                  </Badge>
                  <Badge
                    variant={
                      doc.status === 'paid' || doc.status === 'signed'
                        ? 'success'
                        : doc.status === 'void'
                          ? 'destructive'
                          : doc.status === 'issued'
                            ? 'default'
                            : 'outline'
                    }
                    className="uppercase"
                  >
                    {doc.status}
                  </Badge>
                </div>
                <div className="text-gray-500 dark:text-zinc-400">
                  {doc.subtitle || doc.title} • Issue date: {formatDocDate(doc.issue_date)}
                </div>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-center">
                <span className="font-mono font-semibold text-gray-900 dark:text-zinc-100 tabular-nums">
                  {formatInrFromPaise(doc.grand_total_paise)}
                </span>

                <Link
                  to={`/documents/${doc.id}/print`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-border-button-default px-2.5 py-1 text-[11px] font-medium text-text-secondary hover:text-text-primary hover:bg-background-primary-hover"
                >
                  <Printer className="h-3 w-3" />
                  PDF
                </Link>

                <Button size="xs" onClick={() => navigate(`/documents/${doc.id}`)}>
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Open
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
