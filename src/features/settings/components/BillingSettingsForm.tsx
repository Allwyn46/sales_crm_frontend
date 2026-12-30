import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import { toast } from '@/components/base/toast/toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import type { IndianGstState, WorkspaceBillingSettings } from '@/features/documents/types'
import { settingsApi } from '../settingsApi'

interface BillingSettingsFormProps {
  initial: WorkspaceBillingSettings
  indianStates: IndianGstState[]
  onSaved: () => void
}

export function BillingSettingsForm({
  initial,
  indianStates,
  onSaved,
}: BillingSettingsFormProps) {
  const [form, setForm] = useState<WorkspaceBillingSettings>({ ...initial })

  const saveMutation = useMutation({
    mutationFn: () => settingsApi.updateBilling(form),
    onSuccess: () => {
      toast.success('Workspace billing defaults saved')
      onSaved()
    },
    onError: (err: unknown) => {
      const msg =
        err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
          ? err.message
          : 'Failed to save billing settings'
      toast.error(msg)
    },
  })

  const setField = <K extends keyof WorkspaceBillingSettings>(
    key: K,
    value: WorkspaceBillingSettings[K],
  ) => setForm((prev) => ({ ...prev, [key]: value }))

  return (
    <form
      className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl p-5 md:p-6 space-y-6"
      onSubmit={(e) => {
        e.preventDefault()
        saveMutation.mutate()
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-200 dark:border-[#1A1A1F]">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
            Workspace Billing & GST Defaults
          </h2>
          <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
            Seeds new Proposals, Contracts, and GST Invoices. Issued documents keep frozen snapshots.
          </p>
        </div>
        <Button type="submit" size="sm" isLoading={saveMutation.isPending}>
          <Save className="h-3.5 w-3.5 mr-1.5" />
          Save Billing Defaults
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="billing-legal-name">Company Legal Name *</Label>
          <Input
            id="billing-legal-name"
            value={form.company_legal_name || ''}
            onChange={(e) => setField('company_legal_name', e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="billing-trade-name">Trade / Display Name</Label>
          <Input
            id="billing-trade-name"
            value={form.trade_name || ''}
            onChange={(e) => setField('trade_name', e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="billing-state">Registered State (Place of Supply) *</Label>
          <Select
            id="billing-state"
            value={form.state_code || ''}
            onChange={(e) => setField('state_code', e.target.value)}
            required
          >
            <option value="">Select state...</option>
            {indianStates.map((st) => (
              <option key={st.code} value={st.code}>
                {st.code} — {st.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center gap-2 pt-5">
          <input
            id="billing-gst-reg"
            type="checkbox"
            checked={Boolean(form.is_gst_registered)}
            onChange={(e) => setField('is_gst_registered', e.target.checked)}
          />
          <Label htmlFor="billing-gst-reg">GST Registered Business</Label>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="billing-gstin">GSTIN {form.is_gst_registered ? '*' : '(optional)'}</Label>
          <Input
            id="billing-gstin"
            maxLength={15}
            value={form.gstin || ''}
            disabled={!form.is_gst_registered}
            onChange={(e) => setField('gstin', e.target.value.toUpperCase())}
            className="font-mono uppercase"
            required={Boolean(form.is_gst_registered)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="billing-pan">PAN</Label>
          <Input
            id="billing-pan"
            maxLength={10}
            value={form.pan || ''}
            onChange={(e) => setField('pan', e.target.value.toUpperCase())}
            className="font-mono uppercase"
          />
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <Label htmlFor="billing-addr1">Address Line 1 *</Label>
          <Input
            id="billing-addr1"
            value={form.address_line_1 || ''}
            onChange={(e) => setField('address_line_1', e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="billing-city">City *</Label>
          <Input
            id="billing-city"
            value={form.city || ''}
            onChange={(e) => setField('city', e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="billing-pincode">Pincode</Label>
          <Input
            id="billing-pincode"
            maxLength={6}
            value={form.pincode || ''}
            onChange={(e) => setField('pincode', e.target.value)}
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="billing-email">Billing Email</Label>
          <Input
            id="billing-email"
            type="email"
            value={form.email || ''}
            onChange={(e) => setField('email', e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="billing-phone">Phone</Label>
          <Input
            id="billing-phone"
            value={form.phone || ''}
            onChange={(e) => setField('phone', e.target.value)}
          />
        </div>
      </div>

      <div className="pt-4 border-t border-gray-200 dark:border-[#1A1A1F] space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
          Bank, UPI & Numbering Defaults
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="bank-holder">Account Holder</Label>
            <Input
              id="bank-holder"
              value={form.bank_account_holder || ''}
              onChange={(e) => setField('bank_account_holder', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bank-name">Bank Name</Label>
            <Input
              id="bank-name"
              value={form.bank_name || ''}
              onChange={(e) => setField('bank_name', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bank-acc">Account Number</Label>
            <Input
              id="bank-acc"
              value={form.bank_account_number || ''}
              onChange={(e) => setField('bank_account_number', e.target.value)}
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bank-ifsc">IFSC</Label>
            <Input
              id="bank-ifsc"
              maxLength={11}
              value={form.bank_ifsc || ''}
              onChange={(e) => setField('bank_ifsc', e.target.value.toUpperCase())}
              className="font-mono uppercase"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bank-upi">UPI ID</Label>
            <Input
              id="bank-upi"
              value={form.upi_id || ''}
              onChange={(e) => setField('upi_id', e.target.value)}
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="default-sac">Default HSN/SAC</Label>
            <Input
              id="default-sac"
              value={form.default_sac_hsn || ''}
              onChange={(e) => setField('default_sac_hsn', e.target.value)}
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="default-gst">Default GST Rate</Label>
            <Select
              id="default-gst"
              value={String(form.default_gst_rate_bps)}
              onChange={(e) => setField('default_gst_rate_bps', Number(e.target.value))}
            >
              <option value="0">0%</option>
              <option value="500">5%</option>
              <option value="1200">12%</option>
              <option value="1800">18%</option>
              <option value="2800">28%</option>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="pref-prop">Prop.</Label>
              <Input
                id="pref-prop"
                value={form.proposal_prefix}
                onChange={(e) => setField('proposal_prefix', e.target.value.toUpperCase())}
                className="font-mono uppercase"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref-sow">SOW</Label>
              <Input
                id="pref-sow"
                value={form.contract_prefix}
                onChange={(e) => setField('contract_prefix', e.target.value.toUpperCase())}
                className="font-mono uppercase"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref-inv">Inv.</Label>
              <Input
                id="pref-inv"
                value={form.invoice_prefix}
                onChange={(e) => setField('invoice_prefix', e.target.value.toUpperCase())}
                className="font-mono uppercase"
                required
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
