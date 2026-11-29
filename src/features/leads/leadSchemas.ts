import { z } from 'zod'

export const leadFormSchema = z.object({
  name: z.string().min(1, 'Lead name is required').max(255, 'Name is too long'),
  phone: z
    .string()
    .min(1, 'Phone number is required')
    .max(50, 'Phone number is too long'),
  email: z
    .string()
    .email('Invalid email address')
    .optional()
    .or(z.literal(''))
    .nullable(),
  company: z.string().max(255).optional().or(z.literal('')).nullable(),
  stage_id: z.coerce.number().optional().nullable(),
  source_id: z.coerce.number().optional().nullable(),
  value: z.coerce
    .number()
    .min(0, 'Value must be positive')
    .max(99999999.99, 'Value is too high')
    .optional()
    .nullable(),
  notes: z.string().optional().or(z.literal('')).nullable(),
  assigned_to_id: z.coerce.number().optional().nullable(),
  follow_up_at: z.string().optional().or(z.literal('')).nullable(),
  tags: z.array(z.number()).default([]),
})

export type LeadFormData = z.infer<typeof leadFormSchema>

export const leadNoteSchema = z.object({
  content: z
    .string()
    .min(1, 'Note content cannot be empty')
    .max(5000, 'Note is too long'),
})

export type LeadNoteFormData = z.infer<typeof leadNoteSchema>

export const bulkStageSchema = z.object({
  lead_ids: z.array(z.number()).min(1, 'Select at least one lead'),
  stage_id: z.coerce.number().min(1, 'Select a stage'),
})

export type BulkStageFormData = z.infer<typeof bulkStageSchema>

export const bulkAssignSchema = z.object({
  lead_ids: z.array(z.number()).min(1, 'Select at least one lead'),
  assigned_to_id: z.coerce.number().nullable(),
})

export type BulkAssignFormData = z.infer<typeof bulkAssignSchema>
