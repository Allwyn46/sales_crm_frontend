import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { DocumentSheet } from '../components/DocumentSheet'
import { documentsApi } from '../documentsApi'

export default function DocumentPrintPage() {
  const { docId } = useParams<{ docId: string }>()
  const id = Number(docId)
  const navigate = useNavigate()

  const { data: doc, isLoading, isError } = useQuery({
    queryKey: ['document', id],
    queryFn: () => documentsApi.getOne(id),
    enabled: !!id,
  })

  useEffect(() => {
    if (!doc) return
    const prevTitle = window.document.title
    window.document.title = doc.document_number || `${doc.title} - Draft`

    let cancelled = false
    const waitAndPrint = async () => {
      if ('fonts' in window.document) {
        await window.document.fonts.ready
      }
      if (!cancelled) {
        window.setTimeout(() => {
          window.print()
        }, 120)
      }
    }
    void waitAndPrint()

    return () => {
      cancelled = true
      window.document.title = prevTitle
    }
  }, [doc])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-100 flex items-center justify-center">
        <Spinner size="lg" label="Preparing A4 PDF view..." />
      </div>
    )
  }

  if (isError || !doc) {
    return (
      <div className="min-h-screen bg-zinc-100 flex flex-col items-center justify-center gap-3 p-6 text-zinc-900">
        <p className="text-sm font-medium">Unable to load printable document.</p>
        <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
          Go Back
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-100 py-8 px-4 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] items-center justify-between rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-zinc-900 shadow-xs">
        <button
          type="button"
          onClick={() => navigate(`/documents/${doc.id}`)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Editor
        </button>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-zinc-500">
            Select &ldquo;Save as PDF&rdquo; and uncheck browser Headers/Footers
          </span>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5 mr-1.5" />
            Print / Save PDF
          </Button>
        </div>
      </div>

      <DocumentSheet document={doc} />
    </div>
  )
}
