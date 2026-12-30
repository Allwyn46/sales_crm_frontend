import { api } from '@/lib/api'
import type {
  BuyerSnapshot,
  DiscountType,
  DocumentType,
  LeadDocument,
  LeadDocumentItem,
  TaxRegime,
  TemplateSections,
} from './types'

export interface UpdateDocumentPayload {
  version: number
  title: string
  subtitle: string | null
  issue_date: string | null
  due_date: string | null
  service_period: string | null
  place_of_supply_state_code: string
  tax_regime: TaxRegime
  discount_type: DiscountType
  discount_value: number
  refresh_from_settings?: boolean
  buyer_snapshot: BuyerSnapshot
  template_sections: TemplateSections
  items: Array<
    Pick<
      LeadDocumentItem,
      'title' | 'description' | 'hsn_sac' | 'quantity_milli' | 'unit' | 'unit_price_paise' | 'discount_paise' | 'gst_rate_bps'
    >
  >
}

export const documentsApi = {
  listForLead: async (leadId: number): Promise<LeadDocument[]> => {
    const res = await api.get<{ data: LeadDocument[] }>(`/leads/${leadId}/documents`)
    return res.data.data
  },

  createForLead: async (
    leadId: number,
    payload: { doc_type: DocumentType; source_document_id?: number; title?: string; subtitle?: string },
  ): Promise<LeadDocument> => {
    const res = await api.post<{ data: LeadDocument }>(`/leads/${leadId}/documents`, payload)
    return res.data.data
  },

  getOne: async (docId: number): Promise<LeadDocument> => {
    const res = await api.get<{ data: LeadDocument }>(`/documents/${docId}`)
    return res.data.data
  },

  updateDraft: async (docId: number, payload: UpdateDocumentPayload): Promise<LeadDocument> => {
    const res = await api.put<{ data: LeadDocument }>(`/documents/${docId}`, payload)
    return res.data.data
  },

  deleteDraft: async (docId: number): Promise<void> => {
    await api.delete(`/documents/${docId}`)
  },

  transition: async (
    docId: number,
    payload: {
      target_status: 'issued' | 'signed' | 'paid' | 'void'
      void_reason?: string
      signed_by_name?: string
      payment_reference?: string
      issue_date?: string
    },
  ): Promise<LeadDocument> => {
    const res = await api.post<{ data: LeadDocument }>(`/documents/${docId}/transition`, payload)
    return res.data.data
  },
}
