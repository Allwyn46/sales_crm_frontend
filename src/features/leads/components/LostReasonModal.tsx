import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'

const PRESET_REASONS = [
  'Pricing Too High',
  'Competitor Selected',
  'Budget Cut',
  'Feature Gap',
  'Unresponsive',
  'Other',
]

interface LostReasonModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  leadName: string
  stageName: string
  isSubmitting: boolean
  onConfirm: (reason: string) => Promise<void>
}

export function LostReasonModal({
  open,
  onOpenChange,
  leadName,
  stageName,
  isSubmitting,
  onConfirm,
}: LostReasonModalProps) {
  const [selectedPreset, setSelectedPreset] = useState<string>('Pricing Too High')
  const [customDetails, setCustomDetails] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSelectedPreset('Pricing Too High')
      setCustomDetails('')
      setError(null)
    }
    onOpenChange(nextOpen)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const details = customDetails.trim()
    const reason =
      selectedPreset === 'Other'
        ? details
        : details
          ? `${selectedPreset} — ${details}`
          : selectedPreset

    if (!reason) {
      setError('Please enter a reason before marking this deal as lost.')
      return
    }

    setError(null)
    await onConfirm(reason)
    handleClose(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent onClose={() => handleClose(false)} className="max-w-md">
        <DialogHeader>
          <DialogTitle>Mark Deal as {stageName}</DialogTitle>
          <DialogDescription>
            Record why <strong>{leadName}</strong> did not convert before closing this opportunity.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Primary Reason</Label>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {PRESET_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setSelectedPreset(preset)
                    setError(null)
                  }}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    selectedPreset === preset
                      ? 'bg-[#E84606] text-white border-[#E84606]'
                      : 'border-border-button-default bg-background-secondary-default text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lost-details">
              {selectedPreset === 'Other' ? 'Reason Details (Required)' : 'Additional Notes (Optional)'}
            </Label>
            <Textarea
              id="lost-details"
              rows={3}
              placeholder="Competitor name, budget gap, or timing notes..."
              value={customDetails}
              onChange={(e) => setCustomDetails(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleClose(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" isLoading={isSubmitting}>
              Confirm {stageName}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
