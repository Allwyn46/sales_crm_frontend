import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import { leadFormSchema, type LeadFormData } from '../leadSchemas'
import type { Lead, MetaOptions } from '../types'

interface LeadFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  lead?: Lead | null
  metaOptions?: MetaOptions
  canAssign?: boolean
  onSubmit: (data: LeadFormData) => Promise<void>
}

export function LeadFormDialog({
  open,
  onOpenChange,
  lead,
  metaOptions,
  canAssign = false,
  onSubmit,
}: LeadFormDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null)
  const isEditing = !!lead

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormData>({
    // Type casting here resolves subtle type mismatches in zod v4 + react-hook-form
    resolver: zodResolver(leadFormSchema) as any, // eslint-disable-line @typescript-eslint/no-explicit-any
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      company: '',
      stage_id: metaOptions?.stages?.[0]?.id ?? null,
      source_id: metaOptions?.sources?.[0]?.id ?? null,
      value: undefined,
      notes: '',
      assigned_to_id: null,
      follow_up_at: '',
      tags: [],
    },
  })

  const selectedTags = watch('tags') || []

  useEffect(() => {
    if (open) {
      setServerError(null)
      if (lead) {
        reset({
          name: lead.name,
          phone: lead.phone,
          email: lead.email ?? '',
          company: lead.company ?? '',
          stage_id: lead.stage_id,
          source_id: lead.source_id,
          value: lead.value ?? undefined,
          notes: lead.notes ?? '',
          assigned_to_id: lead.assigned_to?.id ?? null,
          follow_up_at: lead.follow_up_at ? lead.follow_up_at.slice(0, 16) : '',
          tags: lead.tags?.map((t) => t.id) || [],
        })
      } else {
        reset({
          name: '',
          phone: '',
          email: '',
          company: '',
          stage_id: metaOptions?.stages?.find((s) => s.is_default)?.id ?? metaOptions?.stages?.[0]?.id ?? null,
          source_id: metaOptions?.sources?.[0]?.id ?? null,
          value: undefined,
          notes: '',
          assigned_to_id: null,
          follow_up_at: '',
          tags: [],
        })
      }
    }
  }, [open, lead, reset, metaOptions])

  const handleFormSubmit = async (data: LeadFormData) => {
    try {
      setServerError(null)
      await onSubmit(data)
      onOpenChange(false)
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && 'message' in err) {
        setServerError((err as { message: string }).message)
      } else {
        setServerError('Failed to save lead. Please check the values provided.')
      }
    }
  }

  const toggleTag = (tagId: number) => {
    if (selectedTags.includes(tagId)) {
      setValue(
        'tags',
        selectedTags.filter((id) => id !== tagId),
      )
    } else {
      setValue('tags', [...selectedTags, tagId])
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)} className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Lead' : 'Create New Lead'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update the contact details, stage, and metadata for this lead.'
              : 'Add a new sales prospect to your CRM pipeline.'}
          </DialogDescription>
        </DialogHeader>

        {serverError && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="lead-name">
                Full Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="lead-name"
                placeholder="e.g. John Doe"
                {...register('name')}
                disabled={isSubmitting}
                autoFocus
              />
              {errors.name && (
                <p className="text-xs text-red-500">{errors.name.message}</p>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <Label htmlFor="lead-phone">
                Phone Number <span className="text-red-500">*</span>
              </Label>
              <Input
                id="lead-phone"
                placeholder="e.g. +1 555-0199"
                {...register('phone')}
                disabled={isSubmitting}
              />
              {errors.phone && (
                <p className="text-xs text-red-500">{errors.phone.message}</p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="lead-email">Email Address</Label>
              <Input
                id="lead-email"
                type="email"
                placeholder="john@example.com"
                {...register('email')}
                disabled={isSubmitting}
              />
              {errors.email && (
                <p className="text-xs text-red-500">{errors.email.message}</p>
              )}
            </div>

            {/* Company */}
            <div className="space-y-1.5">
              <Label htmlFor="lead-company">Company</Label>
              <Input
                id="lead-company"
                placeholder="Acme Corp"
                {...register('company')}
                disabled={isSubmitting}
              />
              {errors.company && (
                <p className="text-xs text-red-500">{errors.company.message}</p>
              )}
            </div>

            {/* Stage */}
            <div className="space-y-1.5">
              <Label htmlFor="lead-stage">Pipeline Stage</Label>
              <Select id="lead-stage" {...register('stage_id')} disabled={isSubmitting}>
                {metaOptions?.stages?.map((stage) => (
                  <option key={stage.id} value={stage.id}>
                    {stage.name} ({stage.type})
                  </option>
                ))}
              </Select>
              {errors.stage_id && (
                <p className="text-xs text-red-500">{errors.stage_id.message}</p>
              )}
            </div>

            {/* Source */}
            <div className="space-y-1.5">
              <Label htmlFor="lead-source">Lead Source</Label>
              <Select id="lead-source" {...register('source_id')} disabled={isSubmitting}>
                <option value="">None / Unspecified</option>
                {metaOptions?.sources?.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.name}
                  </option>
                ))}
              </Select>
              {errors.source_id && (
                <p className="text-xs text-red-500">{errors.source_id.message}</p>
              )}
            </div>

            {/* Deal Value */}
            <div className="space-y-1.5">
              <Label htmlFor="lead-value">Deal Value ($)</Label>
              <Input
                id="lead-value"
                type="number"
                step="0.01"
                placeholder="5000.00"
                {...register('value')}
                disabled={isSubmitting}
              />
              {errors.value && (
                <p className="text-xs text-red-500">{errors.value.message}</p>
              )}
            </div>

            {/* Follow-up Reminder */}
            <div className="space-y-1.5">
              <Label htmlFor="lead-follow-up">Follow-up Reminder</Label>
              <Input
                id="lead-follow-up"
                type="datetime-local"
                {...register('follow_up_at')}
                disabled={isSubmitting}
              />
              {errors.follow_up_at && (
                <p className="text-xs text-red-500">{errors.follow_up_at.message}</p>
              )}
            </div>
          </div>

          {/* Assigned Agent (Only for Managers & Admins) */}
          {canAssign && (
            <div className="space-y-1.5">
              <Label htmlFor="lead-assignee">Assigned Agent</Label>
              <Select id="lead-assignee" {...register('assigned_to_id')} disabled={isSubmitting}>
                <option value="">Unassigned</option>
                {metaOptions?.users?.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </Select>
            </div>
          )}

          {/* Tags */}
          {metaOptions?.tags && metaOptions.tags.length > 0 && (
            <div className="space-y-1.5">
              <Label>Tags</Label>
              <div className="flex flex-wrap gap-2 pt-1">
                {metaOptions.tags.map((tag) => {
                  const isSelected = selectedTags.includes(tag.id)
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                        isSelected
                          ? 'border-transparent text-white shadow-xs'
                          : 'border-[#E5E7EB] dark:border-[#1A1A1F] bg-white dark:bg-[#101114] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#121316]'
                      }`}
                      style={{
                        backgroundColor: isSelected ? tag.color : undefined,
                      }}
                    >
                      {tag.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Notes / Remarks */}
          <div className="space-y-1.5">
            <Label htmlFor="lead-notes">Notes & Requirements</Label>
            <Textarea
              id="lead-notes"
              placeholder="Add qualification notes, prospect budget, requirements..."
              rows={3}
              {...register('notes')}
              disabled={isSubmitting}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner size="sm" className="mr-2" />
                  Saving...
                </>
              ) : isEditing ? (
                'Save Changes'
              ) : (
                'Create Lead'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
