import { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { TeamMember } from '../types'

interface TargetEditModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: TeamMember | null
  month: string
  isSubmitting: boolean
  onSubmit: (payload: { user_id: number; revenue_target: number; deals_target: number }) => Promise<void>
}

export function TargetEditModal({
  open,
  onOpenChange,
  member,
  month,
  isSubmitting,
  onSubmit,
}: TargetEditModalProps) {
  const [revenueTarget, setRevenueTarget] = useState('')
  const [dealsTarget, setDealsTarget] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (member && open) {
      setRevenueTarget(String(member.target.revenue_target ?? 0))
      setDealsTarget(String(member.target.deals_target ?? 0))
      setError(null)
    }
  }, [member, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!member) return
    const rev = Number(revenueTarget)
    const deals = Number(dealsTarget)
    if (Number.isNaN(rev) || rev < 0 || Number.isNaN(deals) || deals < 0) {
      setError('Targets must be valid non-negative numbers.')
      return
    }
    try {
      await onSubmit({
        user_id: member.id,
        revenue_target: rev,
        deals_target: Math.floor(deals),
      })
      onOpenChange(false)
    } catch (err: unknown) {
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? (err as { message: string }).message
          : 'Failed to save target.'
      setError(msg)
    }
  }

  if (!member) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)} className="max-w-md">
        <DialogHeader>
          <DialogTitle>Monthly Target — {member.name}</DialogTitle>
          <DialogDescription>
            Configure Revenue Won (INR) and Deals Won targets for <span className="font-mono">{month}</span>.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="target-revenue">Revenue Won Target (₹)</Label>
            <Input
              id="target-revenue"
              type="number"
              min="0"
              step="100"
              value={revenueTarget}
              onChange={(e) => setRevenueTarget(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="target-deals">Deals Won Target (Count)</Label>
            <Input
              id="target-deals"
              type="number"
              min="0"
              step="1"
              value={dealsTarget}
              onChange={(e) => setDealsTarget(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Save Target
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
