import type { DiscountType, LeadDocumentItem, TaxRegime } from './types'

const inrCurrency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const inrPlain = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatInrFromPaise(paise: number, withSymbol = true): string {
  const rupees = paise / 100
  return withSymbol ? inrCurrency.format(rupees) : inrPlain.format(rupees)
}

export function formatDocDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  const parsed = new Date(`${dateStr}T00:00:00+05:30`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(parsed)
}

export function paiseToRupeeInput(paise: number): string {
  return (paise / 100).toFixed(2)
}

export function rupeeInputToPaise(val: string): number {
  const cleaned = val.replace(/[^0-9.]/g, '')
  if (!cleaned) return 0
  const [whole, frac = ''] = cleaned.split('.')
  const normalizedFrac = (frac + '00').slice(0, 2)
  return Number(whole || '0') * 100 + Number(normalizedFrac)
}

export function milliToQtyInput(milli: number): string {
  const qty = milli / 1000
  return Number.isInteger(qty) ? String(qty) : qty.toFixed(2).replace(/0$/, '')
}

export function qtyInputToMilli(val: string): number {
  const num = Number(val)
  if (!Number.isFinite(num) || num <= 0) return 1000
  return Math.max(1, Math.round(num * 1000))
}

function roundHalfUp(numerator: number, denominator: number): number {
  if (denominator <= 0 || numerator <= 0) return 0
  return Math.floor((numerator + Math.floor(denominator / 2)) / denominator)
}

/**
 * Mirrors backend DocumentBillingCalculator for live Draft UI previews.
 * Server recalculates authoritatively on every save and issue.
 */
export function calculateDocumentPreview(
  rawItems: LeadDocumentItem[],
  taxRegime: TaxRegime,
  discountType: DiscountType,
  discountValue: number,
  sellerGstRegistered: boolean,
) {
  const effectiveRegime: TaxRegime = sellerGstRegistered ? taxRegime : 'exempt'

  const prepared = rawItems.map((item) => {
    const qtyMilli = Math.max(1, Math.round(item.quantity_milli || 1000))
    const unitPrice = Math.max(0, Math.round(item.unit_price_paise || 0))
    const subtotal = roundHalfUp(unitPrice * qtyMilli, 1000)
    const itemDiscount = Math.min(subtotal, Math.max(0, Math.round(item.discount_paise || 0)))
    const preDocTaxable = Math.max(0, subtotal - itemDiscount)
    const gstBps = effectiveRegime === 'exempt' ? 0 : Math.min(2800, Math.max(0, item.gst_rate_bps || 0))

    return {
      ...item,
      quantity_milli: qtyMilli,
      unit_price_paise: unitPrice,
      discount_paise: itemDiscount,
      gst_rate_bps: gstBps,
      line_subtotal_paise: subtotal,
      _preDocTaxable: preDocTaxable,
    }
  })

  const gross = prepared.reduce((acc, r) => acc + r._preDocTaxable, 0)
  let docDiscount = 0
  if (gross > 0) {
    if (discountType === 'percent') {
      docDiscount = roundHalfUp(gross * Math.min(10000, Math.max(0, discountValue)), 10000)
    } else if (discountType === 'fixed') {
      docDiscount = Math.min(gross, Math.max(0, discountValue))
    }
  }

  const positiveIndices = prepared
    .map((r, i) => (r._preDocTaxable > 0 ? i : -1))
    .filter((i) => i >= 0)
  const lastPositive = positiveIndices.length > 0 ? positiveIndices[positiveIndices.length - 1] : -1

  let allocated = 0
  let taxableTotal = 0
  let cgstTotal = 0
  let sgstTotal = 0
  let igstTotal = 0

  const items: LeadDocumentItem[] = prepared.map((row, idx) => {
    let share = 0
    if (docDiscount > 0 && row._preDocTaxable > 0 && gross > 0) {
      if (idx === lastPositive) {
        share = Math.min(row._preDocTaxable, docDiscount - allocated)
      } else {
        share = Math.min(row._preDocTaxable, roundHalfUp(docDiscount * row._preDocTaxable, gross))
      }
      allocated += share
    }

    const taxable = Math.max(0, row._preDocTaxable - share)
    let cgst = 0
    let sgst = 0
    let igst = 0

    if (effectiveRegime === 'intra_state' && row.gst_rate_bps > 0 && taxable > 0) {
      const tax = roundHalfUp(taxable * row.gst_rate_bps, 10000)
      cgst = roundHalfUp(taxable * row.gst_rate_bps, 20000)
      sgst = Math.max(0, tax - cgst)
    } else if (effectiveRegime === 'inter_state' && row.gst_rate_bps > 0 && taxable > 0) {
      igst = roundHalfUp(taxable * row.gst_rate_bps, 10000)
    }

    taxableTotal += taxable
    cgstTotal += cgst
    sgstTotal += sgst
    igstTotal += igst

    return {
      ...row,
      taxable_amount_paise: taxable,
      cgst_paise: cgst,
      sgst_paise: sgst,
      igst_paise: igst,
      line_total_paise: taxable + cgst + sgst + igst,
    }
  })

  const taxTotal = cgstTotal + sgstTotal + igstTotal

  return {
    items,
    totals: {
      subtotal_paise: gross,
      discount_paise: allocated,
      taxable_total_paise: taxableTotal,
      cgst_paise: cgstTotal,
      sgst_paise: sgstTotal,
      igst_paise: igstTotal,
      tax_total_paise: taxTotal,
      grand_total_paise: taxableTotal + taxTotal,
    },
  }
}
