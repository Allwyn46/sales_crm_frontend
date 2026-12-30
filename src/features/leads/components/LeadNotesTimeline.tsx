import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { MessageSquare, Send, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Spinner } from '@/components/ui/spinner'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { leadNoteSchema, type LeadNoteFormData } from '../leadSchemas'
import type { LeadNote } from '../types'

interface LeadNotesTimelineProps {
  notes: LeadNote[]
  onAddNote: (content: string) => Promise<void>
  isLoading?: boolean
}

export function LeadNotesTimeline({
  notes,
  onAddNote,
  isLoading = false,
}: LeadNotesTimelineProps) {
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<LeadNoteFormData>({
    resolver: zodResolver(leadNoteSchema) as any, // eslint-disable-line @typescript-eslint/no-explicit-any
    defaultValues: {
      content: '',
    },
  })

  const onSubmit = async (data: LeadNoteFormData) => {
    try {
      setError(null)
      await onAddNote(data.content)
      reset()
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && 'message' in err) {
        setError((err as { message: string }).message)
      } else {
        setError('Failed to add note. Please try again.')
      }
    }
  }

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString)
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return isoString
    }
  }

  return (
    <div className="space-y-6">
      {/* Note Composer */}
      <div className="rounded-xl border border-[#E5E7EB] dark:border-[#1A1A1F] bg-white dark:bg-[#000000] p-4 shadow-xs">
        <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#E84606] dark:text-[#FF6838]" />
          Add Activity Note
        </h3>

        {error && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <Textarea
            placeholder="Log call discussion, next steps, customer requests, or follow-up points..."
            rows={3}
            {...register('content')}
            disabled={isSubmitting}
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner size="sm" className="mr-2" />
                  Saving...
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5 mr-1.5" />
                  Post Note
                </>
              )}
            </Button>
          </div>
        </form>
      </div>

      {/* Notes List / Timeline */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Activity History ({notes.length})
        </h3>

        {isLoading ? (
          <div className="flex h-32 items-center justify-center">
            <Spinner size="md" label="Loading notes..." />
          </div>
        ) : notes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 dark:border-[#1A1A1F] p-8 text-center text-sm text-zinc-500">
            No notes logged for this lead yet. Use the composer above to log the first conversation note.
          </div>
        ) : (
          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-200 dark:before:bg-[#1A1A1F]">
            {notes.map((note) => (
              <div key={note.id} className="relative group">
                {/* Timeline node */}
                <div className="absolute -left-6 top-1 h-5 w-5 rounded-full border-2 border-white dark:border-[#000000] bg-[#E84606] dark:bg-[#FF6838] flex items-center justify-center shadow-xs">
                  <div className="h-1.5 w-1.5 rounded-full bg-white" />
                </div>

                <div className="rounded-lg border border-[#E5E7EB] dark:border-[#1A1A1F] bg-white dark:bg-[#000000] p-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs text-zinc-500 mb-2">
                    <div className="flex items-center gap-1.5 font-medium text-zinc-800 dark:text-zinc-200">
                      <User className="h-3.5 w-3.5 text-zinc-400" />
                      <span>{note.user?.name || 'CRM User'}</span>
                    </div>
                    <time dateTime={note.created_at}>{formatDate(note.created_at)}</time>
                  </div>
                  <p className="text-sm whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
                    {note.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
