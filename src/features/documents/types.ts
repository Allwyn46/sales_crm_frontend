export type DocumentType = 'proposal' | 'contract' | 'invoice'
export type DocumentStatus = 'draft' | 'issued' | 'signed' | 'paid' | 'void'
export type TaxRegime = 'intra_state' | 'inter_state' | 'exempt'
export type DiscountType = 'none' | 'percent' | 'fixed'

export interface IndianGstState {
  code: string
  name: string
}

export interface SellerSnapshot {
  company_legal_name: string
  trade_name?: string | null
  gstin?: string | null
  pan?: string | null
  is_gst_registered: boolean
  state_code: string
  state_name: string
  address_line_1: string
  address_line_2?: string | null
  city: string
  pincode?: string | null
  email?: string | null
  phone?: string | null
}

export interface BuyerSnapshot {
  name: string
  company?: string | null
  email?: string | null
  phone?: string | null
  gstin?: string | null
  address_line_1?: string | null
  city?: string | null
  pincode?: string | null
  state_code?: string | null
  state_name?: string | null
}

export interface BankSnapshot {
  bank_account_holder?: string | null
  bank_name?: string | null
  bank_account_number?: string | null
  bank_ifsc?: string | null
  upi_id?: string | null
}

export interface DeliverableBlock {
  title: string
  detail: string
}

export interface ClauseBlock {
  heading: string
  body: string
}

export interface TemplateSections {
  project?: string
  overview?: string
  deliverables?: DeliverableBlock[]
  parties?: string
  clauses?: ClauseBlock[]
  provider_signatory?: string
  counterparty_signatory?: string
  terms?: string
  notes?: string
}

export interface LeadDocumentItem {
  id?: number
  sort_order?: number
  title: string
  description?: string | null
  hsn_sac?: string | null
  quantity_milli: number
  unit: string
  unit_price_paise: number
  discount_paise: number
  gst_rate_bps: number
  line_subtotal_paise: number
  taxable_amount_paise: number
  cgst_paise: number
  sgst_paise: number
  igst_paise: number
  line_total_paise: number
}

export interface LeadDocumentEvent {
  id: number
  event_type: string
  from_status: string | null
  to_status: string | null
  metadata: Record<string, unknown> | null
  created_at: string
  actor?: { id: number; name: string } | null
}

export interface LeadDocument {
  id: number
  lead_id: number
  doc_type: DocumentType
  status: DocumentStatus
  version: number
  financial_year: string | null
  sequence_number: number | null
  document_number: string | null
  title: string
  subtitle: string | null
  currency: 'INR'
  issue_date: string | null
  due_date: string | null
  service_period: string | null
  place_of_supply_state_code: string
  tax_regime: TaxRegime
  discount_type: DiscountType
  discount_value: number
  discount_paise: number
  subtotal_paise: number
  taxable_total_paise: number
  cgst_paise: number
  sgst_paise: number
  igst_paise: number
  tax_total_paise: number
  grand_total_paise: number
  seller_snapshot: SellerSnapshot | null
  buyer_snapshot: BuyerSnapshot
  bank_snapshot: BankSnapshot | null
  template_sections: TemplateSections
  items: LeadDocumentItem[]
  events?: LeadDocumentEvent[]
  issued_at: string | null
  signed_at: string | null
  signed_by_name: string | null
  paid_at: string | null
  payment_reference: string | null
  voided_at: string | null
  void_reason: string | null
  created_by?: { id: number; name: string } | null
  issued_by?: { id: number; name: string } | null
  voided_by?: { id: number; name: string } | null
  lead?: {
    id: number
    name: string
    company?: string | null
    phone?: string | null
    email?: string | null
  } | null
  created_at: string
  updated_at: string
}

export interface WorkspaceBillingSettings {
  id?: number
  company_legal_name: string
  trade_name?: string | null
  gstin?: string | null
  pan?: string | null
  is_gst_registered: boolean
  state_code: string
  state_name: string
  address_line_1: string
  address_line_2?: string | null
  city: string
  pincode?: string | null
  email?: string | null
  phone?: string | null
  bank_account_holder?: string | null
  bank_name?: string | null
  bank_account_number?: string | null
  bank_ifsc?: string | null
  upi_id?: string | null
  default_sac_hsn?: string | null
  default_gst_rate_bps: number
  proposal_prefix: string
  contract_prefix: string
  invoice_prefix: string
  default_proposal_terms?: string | null
  default_contract_terms?: string | null
  default_invoice_terms?: string | null
  is_configured: boolean
}
