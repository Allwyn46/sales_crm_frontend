import React, { useMemo } from 'react'
import { Plus, RefreshCw, Trash2 } from 'lucide-react'
import type {
  BankSnapshot,
  BuyerSnapshot,
  ClauseBlock,
  DeliverableBlock,
  DiscountType,
  IndianGstState,
  LeadDocument,
  LeadDocumentItem,
  SellerSnapshot,
  TaxRegime,
  TemplateSections,
} from '../types'
import {
  calculateDocumentPreview,
  formatDocDate,
  formatInrFromPaise,
  milliToQtyInput,
  paiseToRupeeInput,
  qtyInputToMilli,
  rupeeInputToPaise,
} from '../gstUtils'

export interface DocumentDraftState {
  title: string
  subtitle: string
  issue_date: string
  due_date: string
  service_period: string
  place_of_supply_state_code: string
  tax_regime: TaxRegime
  discount_type: DiscountType
  discount_value: number
  buyer_snapshot: BuyerSnapshot
  template_sections: TemplateSections
  items: LeadDocumentItem[]
  refresh_from_settings?: boolean
}

interface DocumentSheetProps {
  document: LeadDocument
  isEditing?: boolean
  draft?: DocumentDraftState
  onDraftChange?: (next: DocumentDraftState) => void
  onRefreshFromSettings?: () => void
  indianStates?: IndianGstState[]
}

type SheetBlock =
  | { kind: 'row'; key: string; label: string; body: string; sub?: string; weight: number }
  | { kind: 'items_header'; key: string; weight: number }
  | { kind: 'item_row'; key: string; item: LeadDocumentItem; weight: number }
  | { kind: 'totals'; key: string; weight: number }
  | { kind: 'payment'; key: string; weight: number }
  | { kind: 'signatures'; key: string; weight: number }
  | { kind: 'terms'; key: string; label: string; body: string; email?: string | null; weight: number }

function estimateTextWeight(text?: string | null, base = 42): number {
  if (!text) return base
  const lines = Math.max(1, Math.ceil(text.length / 72) + (text.split('\n').length - 1))
  return base + lines * 16
}

function buildBlocks(
  doc: LeadDocument,
  sections: TemplateSections,
  items: LeadDocumentItem[],
  seller: SellerSnapshot | null,
): SheetBlock[] {
  const blocks: SheetBlock[] = []

  if (doc.doc_type === 'proposal') {
    if (sections.project) {
      blocks.push({
        kind: 'row',
        key: 'project',
        label: 'Project',
        body: sections.project,
        weight: estimateTextWeight(sections.project, 44),
      })
    }
    if (sections.overview) {
      blocks.push({
        kind: 'row',
        key: 'overview',
        label: 'Overview',
        body: sections.overview,
        weight: estimateTextWeight(sections.overview, 48),
      })
    }
    ;(sections.deliverables || []).forEach((d, idx) => {
      if (!d.title && !d.detail) return
      blocks.push({
        kind: 'row',
        key: `del-${idx}`,
        label: idx === 0 ? 'Deliverables' : '',
        body: d.title,
        sub: d.detail,
        weight: estimateTextWeight(d.detail, 46),
      })
    })
  } else if (doc.doc_type === 'contract') {
    if (sections.parties) {
      blocks.push({
        kind: 'row',
        key: 'parties',
        label: 'Parties',
        body: sections.parties,
        weight: estimateTextWeight(sections.parties, 48),
      })
    }
    if (sections.project) {
      blocks.push({
        kind: 'row',
        key: 'project',
        label: 'Project',
        body: sections.project,
        weight: estimateTextWeight(sections.project, 44),
      })
    }
    ;(sections.clauses || []).forEach((c, idx) => {
      if (!c.heading && !c.body) return
      blocks.push({
        kind: 'row',
        key: `clause-${idx}`,
        label: c.heading || `Clause ${idx + 1}`,
        body: c.body,
        weight: estimateTextWeight(c.body, 46),
      })
    })
  }

  if (items.length > 0) {
    blocks.push({ kind: 'items_header', key: 'items-hdr', weight: 34 })
    items.forEach((item, idx) => {
      blocks.push({
        kind: 'item_row',
        key: `item-${idx}`,
        item,
        weight: estimateTextWeight(item.description, item.description ? 50 : 34),
      })
    })
    blocks.push({ kind: 'totals', key: 'totals', weight: 120 })
  }

  if (doc.doc_type === 'invoice') {
    blocks.push({ kind: 'payment', key: 'payment', weight: 135 })
  }

  if (doc.doc_type === 'contract') {
    blocks.push({ kind: 'signatures', key: 'signatures', weight: 125 })
  }

  if (sections.terms || sections.notes) {
    const combined = [sections.terms, sections.notes].filter(Boolean).join('\n\n')
    blocks.push({
      kind: 'terms',
      key: 'terms',
      label: doc.doc_type === 'invoice' ? 'Terms' : 'Terms & Notes',
      body: combined,
      email: seller?.email,
      weight: estimateTextWeight(combined, 48),
    })
  }

  return blocks
}

function paginateBlocks(blocks: SheetBlock[]): SheetBlock[][] {
  const FIRST_PAGE_BUDGET = 540
  const NEXT_PAGE_BUDGET = 770
  const pages: SheetBlock[][] = []
  let current: SheetBlock[] = []
  let used = 0

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i]
    const budget = pages.length === 0 ? FIRST_PAGE_BUDGET : NEXT_PAGE_BUDGET

    // Keep items header attached to at least the first item row
    const effectiveWeight =
      block.kind === 'items_header' && blocks[i + 1]
        ? block.weight + blocks[i + 1].weight
        : block.weight

    if (current.length > 0 && used + effectiveWeight > budget) {
      pages.push(current)
      current = [block]
      used = block.weight
    } else {
      current.push(block)
      used += block.weight
    }
  }

  if (current.length > 0 || pages.length === 0) {
    pages.push(current)
  }

  return pages
}

const cellInputClass =
  'w-full rounded border border-zinc-300 bg-zinc-50/70 px-2 py-1 text-[11px] text-zinc-950 focus:border-zinc-950 focus:bg-white focus:outline-none'

export const DocumentSheet: React.FC<DocumentSheetProps> = ({
  document: doc,
  isEditing = false,
  draft,
  onDraftChange,
  onRefreshFromSettings,
  indianStates = [],
}) => {
  const seller: SellerSnapshot = doc.seller_snapshot ?? {
    company_legal_name: 'Company Name',
    is_gst_registered: false,
    state_code: '',
    state_name: '',
    address_line_1: '',
    city: '',
  }
  const bank: BankSnapshot = doc.bank_snapshot ?? {}

  const activeBuyer = isEditing && draft ? draft.buyer_snapshot : doc.buyer_snapshot
  const activeSections = isEditing && draft ? draft.template_sections : doc.template_sections
  const activeRegime = isEditing && draft ? draft.tax_regime : doc.tax_regime
  const activeDiscountType = isEditing && draft ? draft.discount_type : doc.discount_type
  const activeDiscountVal = isEditing && draft ? draft.discount_value : doc.discount_value
  const activeTitle = isEditing && draft ? draft.title : doc.title
  const activeSubtitle = isEditing && draft ? draft.subtitle : doc.subtitle || ''
  const activeIssueDate = isEditing && draft ? draft.issue_date : doc.issue_date || ''
  const activeDueDate = isEditing && draft ? draft.due_date : doc.due_date || ''
  const activeServicePeriod = isEditing && draft ? draft.service_period : doc.service_period || ''
  const activePosCode =
    isEditing && draft ? draft.place_of_supply_state_code : doc.place_of_supply_state_code

  const preview = useMemo(() => {
    if (isEditing && draft) {
      return calculateDocumentPreview(
        draft.items,
        draft.tax_regime,
        draft.discount_type,
        draft.discount_value,
        Boolean(seller.is_gst_registered),
      )
    }
    return {
      items: doc.items || [],
      totals: {
        subtotal_paise: doc.subtotal_paise,
        discount_paise: doc.discount_paise,
        taxable_total_paise: doc.taxable_total_paise,
        cgst_paise: doc.cgst_paise,
        sgst_paise: doc.sgst_paise,
        igst_paise: doc.igst_paise,
        tax_total_paise: doc.tax_total_paise,
        grand_total_paise: doc.grand_total_paise,
      },
    }
  }, [doc, draft, isEditing, seller.is_gst_registered])

  const blocks = useMemo(
    () => buildBlocks(doc, activeSections, preview.items, seller),
    [doc, activeSections, preview.items, seller],
  )
  const pages = useMemo(() => paginateBlocks(blocks), [blocks])

  const updateDraft = (patch: Partial<DocumentDraftState>) => {
    if (!draft || !onDraftChange) return
    onDraftChange({ ...draft, ...patch })
  }

  const updateBuyer = (patch: Partial<BuyerSnapshot>) => {
    if (!draft || !onDraftChange) return
    const nextBuyer = { ...draft.buyer_snapshot, ...patch }
    let nextPos = draft.place_of_supply_state_code
    let nextRegime = draft.tax_regime

    if (patch.state_code) {
      const matched = indianStates.find((s) => s.code === patch.state_code)
      nextBuyer.state_name = matched?.name || ''
      nextPos = patch.state_code
    }
    if (patch.gstin && patch.gstin.length >= 2) {
      const gstState = patch.gstin.slice(0, 2)
      if (indianStates.some((s) => s.code === gstState)) {
        nextPos = gstState
        nextBuyer.state_code = gstState
        nextBuyer.state_name = indianStates.find((s) => s.code === gstState)?.name || ''
      }
    }
    if (seller.is_gst_registered && seller.state_code && nextPos && draft.tax_regime !== 'exempt') {
      nextRegime = seller.state_code === nextPos ? 'intra_state' : 'inter_state'
    }

    onDraftChange({
      ...draft,
      buyer_snapshot: nextBuyer,
      place_of_supply_state_code: nextPos,
      tax_regime: nextRegime,
    })
  }

  const updateSections = (patch: Partial<TemplateSections>) => {
    if (!draft || !onDraftChange) return
    onDraftChange({
      ...draft,
      template_sections: { ...draft.template_sections, ...patch },
    })
  }

  const updateItem = (idx: number, patch: Partial<LeadDocumentItem>) => {
    if (!draft || !onDraftChange) return
    const nextItems = draft.items.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    onDraftChange({ ...draft, items: nextItems })
  }

  const addItem = () => {
    if (!draft || !onDraftChange) return
    onDraftChange({
      ...draft,
      items: [
        ...draft.items,
        {
          title: 'New Line Item',
          description: '',
          hsn_sac: '998314',
          quantity_milli: 1000,
          unit: 'unit',
          unit_price_paise: 0,
          discount_paise: 0,
          gst_rate_bps: seller.is_gst_registered ? 1800 : 0,
          line_subtotal_paise: 0,
          taxable_amount_paise: 0,
          cgst_paise: 0,
          sgst_paise: 0,
          igst_paise: 0,
          line_total_paise: 0,
        },
      ],
    })
  }

  const removeItem = (idx: number) => {
    if (!draft || !onDraftChange || draft.items.length <= 1) return
    onDraftChange({ ...draft, items: draft.items.filter((_, i) => i !== idx) })
  }

  const metaLabels =
    doc.doc_type === 'proposal'
      ? { from: 'Prepared by', to: 'For', date1: 'Date', date2: 'Valid until' }
      : doc.doc_type === 'contract'
        ? { from: 'Provider', to: 'Counterparty', date1: 'Date', date2: 'Effective until' }
        : { from: 'From', to: 'Billed to', date1: 'Billing date', date2: 'Due date' }

  const issuerLocation = [seller.trade_name || seller.company_legal_name, seller.city]
    .filter(Boolean)
    .join(', ')
  const docCodeLabel = doc.document_number || 'DRAFT'
  const posStateName =
    indianStates.find((s) => s.code === activePosCode)?.name || activeBuyer.state_name || ''

  const renderTotals = () => (
    <div className="print-avoid-break pt-4 pb-5 border-b border-zinc-200 flex justify-end">
      <div className="w-full max-w-[300px] space-y-1.5 text-[11px]">
        <div className="flex justify-between text-zinc-600">
          <span>Subtotal</span>
          <span className="font-medium text-zinc-900">
            {formatInrFromPaise(preview.totals.subtotal_paise, false)}
          </span>
        </div>

        {preview.totals.discount_paise > 0 && (
          <>
            <div className="flex justify-between text-zinc-600">
              <span>Discount</span>
              <span className="text-zinc-900">
                −{formatInrFromPaise(preview.totals.discount_paise, false)}
              </span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>Taxable Value</span>
              <span className="text-zinc-900">
                {formatInrFromPaise(preview.totals.taxable_total_paise, false)}
              </span>
            </div>
          </>
        )}

        {activeRegime === 'intra_state' && preview.totals.tax_total_paise > 0 && (
          <>
            <div className="flex justify-between text-zinc-600">
              <span>CGST</span>
              <span className="text-zinc-900">
                {formatInrFromPaise(preview.totals.cgst_paise, false)}
              </span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>SGST</span>
              <span className="text-zinc-900">
                {formatInrFromPaise(preview.totals.sgst_paise, false)}
              </span>
            </div>
          </>
        )}

        {activeRegime === 'inter_state' && preview.totals.igst_paise > 0 && (
          <div className="flex justify-between text-zinc-600">
            <span>IGST</span>
            <span className="text-zinc-900">
              {formatInrFromPaise(preview.totals.igst_paise, false)}
            </span>
          </div>
        )}

        {activeRegime === 'exempt' && (
          <div className="flex justify-between text-zinc-500">
            <span>GST</span>
            <span>Exempt / 0.00</span>
          </div>
        )}

        <div className="flex justify-between items-baseline pt-2 border-t border-zinc-200 text-[13px] font-semibold text-zinc-950">
          <span>Total INR</span>
          <span className="doc-geist-mono">{formatInrFromPaise(preview.totals.grand_total_paise)}</span>
        </div>
      </div>
    </div>
  )

  const renderPaymentBlock = () => (
    <div className="print-avoid-break py-5 border-b border-zinc-200 space-y-2.5 text-[11px]">
      <div className="font-medium text-zinc-950">Payment details</div>
      <div className="grid grid-cols-[120px_1fr] gap-y-1.5 max-w-[440px]">
        <span className="text-zinc-400">Account holder</span>
        <span className="text-zinc-900">{bank.bank_account_holder || seller.company_legal_name || '—'}</span>

        <span className="text-zinc-400">Bank name</span>
        <span className="text-zinc-900">{bank.bank_name || '—'}</span>

        <span className="text-zinc-400">Account number</span>
        <span className="doc-geist-mono text-zinc-900">{bank.bank_account_number || '—'}</span>

        <span className="text-zinc-400">IFSC</span>
        <span className="doc-geist-mono text-zinc-900">{bank.bank_ifsc || '—'}</span>

        {bank.upi_id && (
          <>
            <span className="text-zinc-400">UPI ID</span>
            <span className="doc-geist-mono text-zinc-900">{bank.upi_id}</span>
          </>
        )}
      </div>
    </div>
  )

  const renderSignatureBlock = () => (
    <div className="print-avoid-break py-5 border-b border-zinc-200 grid grid-cols-1 sm:grid-cols-2 gap-8 text-[11px]">
      <div>
        <div className="text-zinc-400 mb-6">Provider Signatory</div>
        <div className="border-t border-zinc-300 pt-2">
          <div className="font-medium text-zinc-950">
            {activeSections.provider_signatory || seller.company_legal_name}
          </div>
          <div className="text-zinc-500 text-[10px]">
            {seller.company_legal_name}
          </div>
        </div>
      </div>

      <div>
        <div className="text-zinc-400 mb-6">Counterparty Acceptance</div>
        <div className="border-t border-zinc-300 pt-2">
          <div className="font-medium text-zinc-950">
            {doc.signed_by_name || activeSections.counterparty_signatory || activeBuyer.name}
          </div>
          <div className="text-zinc-500 text-[10px]">
            {doc.status === 'signed' && doc.signed_at
              ? `Signed on ${new Intl.DateTimeFormat('en-IN', {
                  dateStyle: 'medium',
                  timeZone: 'Asia/Kolkata',
                }).format(new Date(doc.signed_at))} (IST)`
              : activeBuyer.company || 'Client Authorized Signatory'}
          </div>
        </div>
      </div>
    </div>
  )

  const renderHeaderBlock = () => (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
        <div className="sm:col-span-6 space-y-1">
          <div className="text-[12.5px] font-medium text-zinc-950 leading-tight">
            {seller.trade_name || seller.company_legal_name || 'Configure Workspace Billing'}
          </div>
          {isEditing ? (
            <input
              type="text"
              value={activeSubtitle}
              onChange={(e) => updateDraft({ subtitle: e.target.value })}
              placeholder="Document subtitle"
              className={`${cellInputClass} max-w-[280px]`}
            />
          ) : (
            <div className="text-[12px] text-zinc-500">
              {doc.doc_type === 'invoice'
                ? `Invoice ${docCodeLabel}${activeSubtitle ? ` — ${activeSubtitle}` : ''}`
                : activeSubtitle || docCodeLabel}
            </div>
          )}
          <div className="pt-1 flex items-center gap-2 text-[10px] doc-geist-mono text-zinc-400">
            <span>{docCodeLabel}</span>
            <span>•</span>
            <span className="uppercase">{doc.status}</span>
          </div>
        </div>

        <div className="sm:col-span-6 grid grid-cols-[96px_1fr] gap-y-3 text-[10.5px] leading-[1.45]">
          <span className="text-zinc-400">{metaLabels.from}</span>
          <div className="text-zinc-900 space-y-0.5">
            <div className="font-medium">{seller.company_legal_name || '—'}</div>
            {seller.email && <div>{seller.email}</div>}
            {seller.address_line_1 && (
              <div>
                {[seller.address_line_1, seller.address_line_2, seller.city, seller.pincode]
                  .filter(Boolean)
                  .join(', ')}
              </div>
            )}
            {seller.state_code && (
              <div>
                {seller.state_name} ({seller.state_code})
              </div>
            )}
            {seller.gstin && <div className="doc-geist-mono">GSTIN {seller.gstin}</div>}
          </div>

          <span className="text-zinc-400">{metaLabels.to}</span>
          {isEditing ? (
            <div className="space-y-1.5">
              <input
                type="text"
                value={activeBuyer.company || ''}
                onChange={(e) => updateBuyer({ company: e.target.value })}
                placeholder="Client Company"
                className={cellInputClass}
              />
              <input
                type="text"
                value={activeBuyer.name}
                onChange={(e) => updateBuyer({ name: e.target.value })}
                placeholder="Contact Name"
                className={cellInputClass}
              />
              <input
                type="email"
                value={activeBuyer.email || ''}
                onChange={(e) => updateBuyer({ email: e.target.value })}
                placeholder="Client Email"
                className={cellInputClass}
              />
              <input
                type="text"
                value={activeBuyer.address_line_1 || ''}
                onChange={(e) => updateBuyer({ address_line_1: e.target.value })}
                placeholder="Billing Address"
                className={cellInputClass}
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={activeBuyer.city || ''}
                  onChange={(e) => updateBuyer({ city: e.target.value })}
                  placeholder="City"
                  className={cellInputClass}
                />
                <input
                  type="text"
                  value={activeBuyer.gstin || ''}
                  maxLength={15}
                  onChange={(e) => updateBuyer({ gstin: e.target.value.toUpperCase() })}
                  placeholder="Client GSTIN (optional)"
                  className={`${cellInputClass} doc-geist-mono uppercase`}
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={activePosCode}
                  onChange={(e) => updateBuyer({ state_code: e.target.value })}
                  className={cellInputClass}
                  aria-label="Place of Supply State"
                >
                  {indianStates.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.code} — {st.name}
                    </option>
                  ))}
                </select>
                <select
                  value={activeRegime}
                  disabled={!seller.is_gst_registered}
                  onChange={(e) => updateDraft({ tax_regime: e.target.value as TaxRegime })}
                  className={cellInputClass}
                  aria-label="GST Regime"
                >
                  <option value="intra_state">CGST + SGST</option>
                  <option value="inter_state">IGST</option>
                  <option value="exempt">No Tax / Exempt</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="text-zinc-900 space-y-0.5">
              <div className="font-medium">
                {activeBuyer.company || activeBuyer.name}
              </div>
              {activeBuyer.company && activeBuyer.name && <div>Attn: {activeBuyer.name}</div>}
              {activeBuyer.email && <div>{activeBuyer.email}</div>}
              {(activeBuyer.address_line_1 || activeBuyer.city) && (
                <div>
                  {[activeBuyer.address_line_1, activeBuyer.city, activeBuyer.pincode]
                    .filter(Boolean)
                    .join(', ')}
                </div>
              )}
              {posStateName && (
                <div>
                  Place of Supply: {posStateName} ({activePosCode})
                </div>
              )}
              {activeBuyer.gstin && (
                <div className="doc-geist-mono">GSTIN {activeBuyer.gstin}</div>
              )}
            </div>
          )}

          <span className="text-zinc-400">{metaLabels.date1}</span>
          {isEditing ? (
            <div className="space-y-1.5">
              <input
                type="date"
                value={activeIssueDate}
                onChange={(e) => updateDraft({ issue_date: e.target.value })}
                className={cellInputClass}
                aria-label={metaLabels.date1}
              />
              <div className="grid grid-cols-[75px_1fr] items-center gap-1.5">
                <span className="text-zinc-400 text-[10px]">{metaLabels.date2}</span>
                <input
                  type="date"
                  value={activeDueDate}
                  onChange={(e) => updateDraft({ due_date: e.target.value })}
                  className={cellInputClass}
                  aria-label={metaLabels.date2}
                />
              </div>
              {doc.doc_type === 'invoice' && (
                <input
                  type="text"
                  value={activeServicePeriod}
                  onChange={(e) => updateDraft({ service_period: e.target.value })}
                  placeholder="Service period (e.g. 01 Dec to 31 Dec 2026)"
                  className={cellInputClass}
                />
              )}
            </div>
          ) : (
            <div className="text-zinc-900 space-y-0.5">
              <div>{formatDocDate(activeIssueDate)}</div>
              {activeDueDate && (
                <div className="text-zinc-600">
                  {metaLabels.date2}: {formatDocDate(activeDueDate)}
                </div>
              )}
              {doc.doc_type === 'invoice' && activeServicePeriod && (
                <div className="text-zinc-600">Period: {activeServicePeriod}</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Giant Title Row */}
      <div className="mt-10 pb-5 border-b border-zinc-200 flex items-end justify-between gap-4">
        {isEditing ? (
          <input
            type="text"
            value={activeTitle}
            onChange={(e) => updateDraft({ title: e.target.value })}
            className="w-full max-w-[420px] border-b border-zinc-300 bg-transparent text-[44px] sm:text-[52px] font-semibold tracking-[-0.035em] leading-[1.05] text-zinc-950 focus:border-zinc-950 focus:outline-none"
            aria-label="Document Title"
          />
        ) : (
          <h1 className="text-[46px] sm:text-[54px] font-semibold tracking-[-0.035em] leading-[1.02] text-zinc-950">
            {activeTitle}
          </h1>
        )}

        {isEditing && onRefreshFromSettings && (
          <button
            type="button"
            onClick={onRefreshFromSettings}
            className="inline-flex items-center gap-1.5 rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer shrink-0"
          >
            <RefreshCw className="h-3 w-3" />
            Refresh Billing Defaults
          </button>
        )}
      </div>
    </div>
  )

  const renderEditBody = () => (
    <div className="divide-y divide-zinc-200 text-[11.5px]">
      {doc.doc_type === 'proposal' && (
        <>
          <div className="py-4 grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-4">
            <span className="text-zinc-400">Project</span>
            <input
              type="text"
              value={activeSections.project || ''}
              onChange={(e) => updateSections({ project: e.target.value })}
              className={cellInputClass}
            />
          </div>

          <div className="py-4 grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-4">
            <span className="text-zinc-400">Overview</span>
            <textarea
              rows={4}
              value={activeSections.overview || ''}
              onChange={(e) => updateSections({ overview: e.target.value })}
              className={cellInputClass}
            />
          </div>

          <div className="py-4 grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-4">
            <div className="space-y-2">
              <span className="text-zinc-400 block">Deliverables</span>
              <button
                type="button"
                onClick={() =>
                  updateSections({
                    deliverables: [
                      ...(activeSections.deliverables || []),
                      { title: 'New Deliverable', detail: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded border border-zinc-300 px-2 py-1 text-[10px] font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
              >
                <Plus className="h-3 w-3" /> Add Deliverable
              </button>
            </div>
            <div className="space-y-3">
              {(activeSections.deliverables || []).map((del: DeliverableBlock, idx: number) => (
                <div key={idx} className="space-y-1.5 rounded border border-zinc-200 p-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={del.title}
                      placeholder="Deliverable title"
                      onChange={(e) => {
                        const next = [...(activeSections.deliverables || [])]
                        next[idx] = { ...del, title: e.target.value }
                        updateSections({ deliverables: next })
                      }}
                      className={`${cellInputClass} font-medium`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = (activeSections.deliverables || []).filter((_, i) => i !== idx)
                        updateSections({ deliverables: next })
                      }}
                      className="text-zinc-400 hover:text-red-600 p-1 cursor-pointer"
                      aria-label="Remove deliverable"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={del.detail}
                    placeholder="Scope details"
                    onChange={(e) => {
                      const next = [...(activeSections.deliverables || [])]
                      next[idx] = { ...del, detail: e.target.value }
                      updateSections({ deliverables: next })
                    }}
                    className={cellInputClass}
                  />
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {doc.doc_type === 'contract' && (
        <>
          <div className="py-4 grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-4">
            <span className="text-zinc-400">Parties</span>
            <textarea
              rows={3}
              value={activeSections.parties || ''}
              onChange={(e) => updateSections({ parties: e.target.value })}
              className={cellInputClass}
            />
          </div>

          <div className="py-4 grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-4">
            <span className="text-zinc-400">Project</span>
            <textarea
              rows={2}
              value={activeSections.project || ''}
              onChange={(e) => updateSections({ project: e.target.value })}
              className={cellInputClass}
            />
          </div>

          <div className="py-4 grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-4">
            <div className="space-y-2">
              <span className="text-zinc-400 block">Clauses & Milestones</span>
              <button
                type="button"
                onClick={() =>
                  updateSections({
                    clauses: [
                      ...(activeSections.clauses || []),
                      { heading: 'Additional Clause', body: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded border border-zinc-300 px-2 py-1 text-[10px] font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
              >
                <Plus className="h-3 w-3" /> Add Clause
              </button>
            </div>
            <div className="space-y-3">
              {(activeSections.clauses || []).map((cl: ClauseBlock, idx: number) => (
                <div key={idx} className="space-y-1.5 rounded border border-zinc-200 p-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={cl.heading}
                      placeholder="Clause heading"
                      onChange={(e) => {
                        const next = [...(activeSections.clauses || [])]
                        next[idx] = { ...cl, heading: e.target.value }
                        updateSections({ clauses: next })
                      }}
                      className={`${cellInputClass} font-medium`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = (activeSections.clauses || []).filter((_, i) => i !== idx)
                        updateSections({ clauses: next })
                      }}
                      className="text-zinc-400 hover:text-red-600 p-1 cursor-pointer"
                      aria-label="Remove clause"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={cl.body}
                    placeholder="Clause terms"
                    onChange={(e) => {
                      const next = [...(activeSections.clauses || [])]
                      next[idx] = { ...cl, body: e.target.value }
                      updateSections({ clauses: next })
                    }}
                    className={cellInputClass}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="py-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="text-zinc-400 text-[10.5px] block mb-1">Provider Signatory</span>
              <input
                type="text"
                value={activeSections.provider_signatory || ''}
                onChange={(e) => updateSections({ provider_signatory: e.target.value })}
                className={cellInputClass}
              />
            </div>
            <div>
              <span className="text-zinc-400 text-[10.5px] block mb-1">Counterparty Signatory</span>
              <input
                type="text"
                value={activeSections.counterparty_signatory || ''}
                onChange={(e) => updateSections({ counterparty_signatory: e.target.value })}
                className={cellInputClass}
              />
            </div>
          </div>
        </>
      )}

      {/* Line Items Editor */}
      <div className="py-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-zinc-500 font-medium">Line Items & GST</span>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1 rounded border border-zinc-300 px-2.5 py-1 text-[10.5px] font-medium text-zinc-800 hover:bg-zinc-100 cursor-pointer"
          >
            <Plus className="h-3 w-3" /> Add Item
          </button>
        </div>

        <div className="space-y-2">
          {preview.items.map((item, idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 gap-2 items-start rounded border border-zinc-200 p-2.5"
            >
              <div className="col-span-12 sm:col-span-5 space-y-1">
                <input
                  type="text"
                  value={item.title}
                  placeholder="Service / Item title"
                  onChange={(e) => updateItem(idx, { title: e.target.value })}
                  className={`${cellInputClass} font-medium`}
                />
                <input
                  type="text"
                  value={item.description || ''}
                  placeholder="Description (optional)"
                  onChange={(e) => updateItem(idx, { description: e.target.value })}
                  className={cellInputClass}
                />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <span className="block text-[9.5px] text-zinc-400 mb-0.5">HSN/SAC</span>
                <input
                  type="text"
                  value={item.hsn_sac || ''}
                  onChange={(e) => updateItem(idx, { hsn_sac: e.target.value })}
                  className={`${cellInputClass} doc-geist-mono`}
                />
              </div>
              <div className="col-span-4 sm:col-span-1">
                <span className="block text-[9.5px] text-zinc-400 mb-0.5">Qty</span>
                <input
                  type="number"
                  step="0.5"
                  min="0.1"
                  defaultValue={milliToQtyInput(item.quantity_milli)}
                  onBlur={(e) => updateItem(idx, { quantity_milli: qtyInputToMilli(e.target.value) })}
                  className={`${cellInputClass} doc-geist-mono`}
                />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <span className="block text-[9.5px] text-zinc-400 mb-0.5">Rate (₹)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={paiseToRupeeInput(item.unit_price_paise)}
                  onBlur={(e) =>
                    updateItem(idx, { unit_price_paise: rupeeInputToPaise(e.target.value) })
                  }
                  className={`${cellInputClass} doc-geist-mono text-right`}
                />
              </div>
              <div className="col-span-10 sm:col-span-1">
                <span className="block text-[9.5px] text-zinc-400 mb-0.5">GST</span>
                <select
                  value={item.gst_rate_bps}
                  disabled={activeRegime === 'exempt' || !seller.is_gst_registered}
                  onChange={(e) => updateItem(idx, { gst_rate_bps: Number(e.target.value) })}
                  className={`${cellInputClass} doc-geist-mono`}
                >
                  <option value={0}>0%</option>
                  <option value={500}>5%</option>
                  <option value={1200}>12%</option>
                  <option value={1800}>18%</option>
                  <option value={2800}>28%</option>
                </select>
              </div>
              <div className="col-span-2 sm:col-span-1 flex justify-end pt-4">
                <button
                  type="button"
                  disabled={preview.items.length <= 1}
                  onClick={() => removeItem(idx)}
                  className="text-zinc-400 hover:text-red-600 disabled:opacity-30 p-1 cursor-pointer"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Document Discount */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <span className="text-[10.5px] text-zinc-500">Document Discount:</span>
          <select
            value={activeDiscountType}
            onChange={(e) =>
              updateDraft({ discount_type: e.target.value as DiscountType, discount_value: 0 })
            }
            className={`${cellInputClass} w-28`}
          >
            <option value="none">None</option>
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed (₹)</option>
          </select>
          {activeDiscountType !== 'none' && (
            <input
              type="number"
              min="0"
              step={activeDiscountType === 'percent' ? '0.5' : '1'}
              defaultValue={
                activeDiscountType === 'percent'
                  ? (activeDiscountVal / 100).toString()
                  : paiseToRupeeInput(activeDiscountVal)
              }
              onBlur={(e) =>
                updateDraft({
                  discount_value:
                    activeDiscountType === 'percent'
                      ? Math.min(10000, Math.round(Number(e.target.value || 0) * 100))
                      : rupeeInputToPaise(e.target.value),
                })
              }
              className={`${cellInputClass} w-28 doc-geist-mono text-right`}
              aria-label="Discount amount"
            />
          )}
        </div>
      </div>

      {renderTotals()}
      {doc.doc_type === 'invoice' && renderPaymentBlock()}

      <div className="py-4 grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-4">
        <span className="text-zinc-400">Terms & Notes</span>
        <div className="space-y-2">
          <textarea
            rows={3}
            value={activeSections.terms || ''}
            onChange={(e) => updateSections({ terms: e.target.value })}
            placeholder="Terms & payment conditions"
            className={cellInputClass}
          />
          <textarea
            rows={2}
            value={activeSections.notes || ''}
            onChange={(e) => updateSections({ notes: e.target.value })}
            placeholder="Additional notes (optional)"
            className={cellInputClass}
          />
        </div>
      </div>
    </div>
  )

  const renderBlock = (block: SheetBlock) => {
    switch (block.kind) {
      case 'row':
        return (
          <div
            key={block.key}
            className="print-avoid-break py-4 border-b border-zinc-200 grid grid-cols-[1fr_2fr] gap-6 text-[11px] leading-[1.55]"
          >
            <div className="text-zinc-400 font-normal">{block.label}</div>
            <div className="text-zinc-900 space-y-1 whitespace-pre-wrap">
              <div className={block.sub ? 'font-medium text-zinc-950' : ''}>{block.body}</div>
              {block.sub && <div className="text-zinc-600">{block.sub}</div>}
            </div>
          </div>
        )
      case 'items_header':
        return (
          <div
            key={block.key}
            className="pt-4 pb-2 border-b border-zinc-200 grid grid-cols-[5fr_2fr_3fr_2fr] gap-3 text-[10.5px] font-medium text-zinc-950"
          >
            <div>Service</div>
            <div className="text-right">HSN / SAC</div>
            <div className="text-right">Quantity × rate</div>
            <div className="text-right">Amount INR</div>
          </div>
        )
      case 'item_row': {
        const it = block.item
        return (
          <div
            key={block.key}
            className="print-avoid-break py-2.5 border-b border-zinc-100 grid grid-cols-[5fr_2fr_3fr_2fr] gap-3 text-[11px] leading-[1.45]"
          >
            <div>
              <div className="text-zinc-950 font-medium">{it.title}</div>
              {it.description && <div className="text-[10px] text-zinc-500 mt-0.5">{it.description}</div>}
            </div>
            <div className="text-right doc-geist-mono text-[10.5px] text-zinc-500">
              {it.hsn_sac || '—'}
            </div>
            <div className="text-right doc-geist-mono text-zinc-700">
              {milliToQtyInput(it.quantity_milli)} × {formatInrFromPaise(it.unit_price_paise, false)}
            </div>
            <div className="text-right doc-geist-mono font-medium text-zinc-950">
              {formatInrFromPaise(it.line_subtotal_paise, false)}
            </div>
          </div>
        )
      }
      case 'totals':
        return <React.Fragment key={block.key}>{renderTotals()}</React.Fragment>
      case 'payment':
        return <React.Fragment key={block.key}>{renderPaymentBlock()}</React.Fragment>
      case 'signatures':
        return <React.Fragment key={block.key}>{renderSignatureBlock()}</React.Fragment>
      case 'terms':
        return (
          <div
            key={block.key}
            className="print-avoid-break py-4 text-[10px] leading-[1.55] text-zinc-500 space-y-2"
          >
            <div className="whitespace-pre-wrap">
              <span className="font-medium text-zinc-700">{block.label}. </span>
              {block.body}
            </div>
            {block.email && <div className="text-zinc-600">{block.email}</div>}
          </div>
        )
      default:
        return null
    }
  }

  if (isEditing) {
    return (
      <div className="doc-geist-sheet relative mx-auto w-full max-w-[210mm] min-h-[297mm] rounded-sm border border-zinc-200 bg-white px-8 py-9 sm:px-[14mm] sm:py-[14mm] shadow-xl">
        {renderHeaderBlock()}
        {renderEditBody()}
        <div className="mt-8 pt-3 border-t border-zinc-200 flex items-center justify-between text-[10px] text-zinc-400">
          <span>{issuerLocation}</span>
          <span>Editing Draft (auto-paginated on Save / Print)</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-6">
      {pages.map((pageBlocks, pageIndex) => (
        <div
          key={pageIndex}
          className="doc-geist-sheet a4-sheet relative w-full max-w-[210mm] min-h-[297mm] rounded-sm border border-zinc-200 bg-white px-8 py-9 sm:px-[15mm] sm:py-[14mm] shadow-xl flex flex-col justify-between"
        >
          {doc.status === 'void' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
              <span className="-rotate-30 text-[96px] font-bold tracking-[0.18em] text-red-500/10 select-none">
                VOID
              </span>
            </div>
          )}

          <div>
            {pageIndex === 0 ? (
              renderHeaderBlock()
            ) : (
              <div className="pb-4 mb-2 border-b border-zinc-200 flex items-center justify-between text-[11px]">
                <span className="font-medium text-zinc-900">{seller.company_legal_name}</span>
                <span className="doc-geist-mono text-zinc-500">
                  {activeTitle} — {docCodeLabel}
                </span>
              </div>
            )}

            <div>{pageBlocks.map((block) => renderBlock(block))}</div>
          </div>

          <footer className="pt-4 border-t border-zinc-200 flex items-center justify-between text-[10px] text-zinc-400">
            <span>{issuerLocation}</span>
            <span>
              Page {pageIndex + 1} of {pages.length}
            </span>
          </footer>
        </div>
      ))}
    </div>
  )
}
