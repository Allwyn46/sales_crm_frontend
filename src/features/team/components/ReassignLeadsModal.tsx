import { useMemo, useState } from 'react'
import { Users, ArrowRightLeft } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { ReassignPayload, TeamMember } from '../types'

interface ReassignLeadsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: TeamMember | null
  candidates: TeamMember[]
  mode: 'reassign' | 'deactivate'
  isSubmitting: boolean
  onConfirm: (payload: ReassignPayload) => Promise<void>
}

export function ReassignLeadsModal({
  open,
  onOpenChange,
  member,
  candidates,
  mode,
  isSubmitting,
  onConfirm,
}: ReassignLeadsModalProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [scope, setScope] = useState<'all' | 'open'>('all')
  const [leaveUnassigned, setLeaveUnassigned] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSelectedIds([])
      setScope('all')
      setLeaveUnassigned(false)
      setError(null)
    }
    onOpenChange(nextOpen)
  }

  const eligibleCandidates = useMemo(() => {
    if (!member) return []
    return candidates.filter((c) => c.id !== member.id && c.is_active && c.team_id === member.team_id)
  }, [candidates, member])

  const leadsToMove = member
    ? scope === 'open'
      ? member.open_leads_count
      : member.total_leads_count
    : 0

  const toggleCandidate = (id: number) => {
    setError(null)
    setLeaveUnassigned(false)
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const distributionPreview = useMemo(() => {
    if (leaveUnassigned || selectedIds.length === 0 || leadsToMove === 0) {
      return new Map<number, number>()
    }
    const base = Math.floor(leadsToMove / selectedIds.length)
    const remainder = leadsToMove % selectedIds.length
    const map = new Map<number, number>()
    selectedIds.forEach((id, idx) => {
      map.set(id, base + (idx < remainder ? 1 : 0))
    })
    return map
  }, [leaveUnassigned, selectedIds, leadsToMove])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (leadsToMove > 0 && !leaveUnassigned && selectedIds.length === 0) {
      setError('Select at least one team member or choose "Leave Unassigned".')
      return
    }

    try {
      await onConfirm({
        target_user_ids: leaveUnassigned ? [] : selectedIds,
        leave_unassigned: leaveUnassigned,
        scope,
      })
      handleOpenChange(false)
    } catch (err: unknown) {
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? (err as { message: string }).message
          : 'Failed to complete lead reassignment.'
      setError(msg)
    }
  }

  if (!member) return null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent onClose={() => handleOpenChange(false)} className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === 'deactivate' ? `Deactivate & Reassign: ${member.name}` : `Reassign Leads: ${member.name}`}
          </DialogTitle>
          <DialogDescription>
            {mode === 'deactivate'
              ? 'Transfer owned leads to selected teammates before revoking account access.'
              : 'Select one or more active teammates to distribute leads round-robin by deal value.'}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-secondary-default p-3 text-body-2-regular">
            <span className="text-text-secondary">
              Leads to transfer:{' '}
              <strong className="font-mono text-text-primary">{leadsToMove}</strong>
            </span>
            <div className="inline-flex rounded-lg border border-border-button-default bg-background-primary-default p-0.5 text-caption-1-medium">
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`rounded-md px-2.5 py-1 cursor-pointer transition-colors ${
                  scope === 'all'
                    ? 'bg-accent-500 text-white'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                All ({member.total_leads_count})
              </button>
              <button
                type="button"
                onClick={() => setScope('open')}
                className={`rounded-md px-2.5 py-1 cursor-pointer transition-colors ${
                  scope === 'open'
                    ? 'bg-accent-500 text-white'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Open Only ({member.open_leads_count})
              </button>
            </div>
          </div>

          {leadsToMove > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-caption-1-semibold text-text-secondary uppercase tracking-wider">
                <span>Select Receiving Team Members</span>
                {eligibleCandidates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setLeaveUnassigned(false)
                      setSelectedIds(
                        selectedIds.length === eligibleCandidates.length
                          ? []
                          : eligibleCandidates.map((c) => c.id),
                      )
                    }}
                    className="text-accent-500 hover:underline normal-case font-medium cursor-pointer"
                  >
                    {selectedIds.length === eligibleCandidates.length ? 'Clear all' : 'Select all'}
                  </button>
                )}
              </div>

              {eligibleCandidates.length === 0 ? (
                <div className="rounded-xl border border-dashed border-separator-border p-4 text-center text-body-2-regular text-text-tertiary">
                  No other active members in {member.team?.name || 'this team'}.
                </div>
              ) : (
                <div className="max-h-56 overflow-y-auto space-y-1.5 rounded-xl border border-separator-border p-2 bg-background-secondary-default">
                  {eligibleCandidates.map((candidate) => {
                    const checked = selectedIds.includes(candidate.id)
                    const assignedPreview = distributionPreview.get(candidate.id) ?? 0
                    return (
                      <label
                        key={candidate.id}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 cursor-pointer transition-colors ${
                          checked
                            ? 'border-accent-500 bg-accent-500/10'
                            : 'border-transparent bg-background-primary-default hover:border-border-button-hover'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCandidate(candidate.id)}
                            className="h-4 w-4 rounded accent-[#E84606] cursor-pointer"
                          />
                          <div>
                            <div className="text-body-medium text-text-primary">{candidate.name}</div>
                            <div className="text-caption-1-regular text-text-tertiary">
                              {candidate.role} • {candidate.open_leads_count} active leads
                            </div>
                          </div>
                        </div>
                        {checked && (
                          <span className="font-mono text-caption-1-semibold text-accent-500">
                            +{assignedPreview}
                          </span>
                        )}
                      </label>
                    )
                  })}
                </div>
              )}

              <label className="flex items-center gap-2 pt-1 text-body-2-regular text-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={leaveUnassigned}
                  onChange={(e) => {
                    setLeaveUnassigned(e.target.checked)
                    if (e.target.checked) setSelectedIds([])
                    setError(null)
                  }}
                  className="h-4 w-4 rounded accent-[#E84606] cursor-pointer"
                />
                <span>Leave leads unassigned in {member.team?.name || 'team'} queue instead</span>
              </label>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-separator-border bg-background-secondary-default p-3 text-body-2-regular text-text-secondary">
              <Users className="h-4 w-4 text-text-tertiary" />
              <span>This member currently has 0 leads to transfer.</span>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={mode === 'deactivate' ? 'destructive' : 'default'}
              isLoading={isSubmitting}
            >
              <ArrowRightLeft className="h-3.5 w-3.5 mr-1.5" />
              {mode === 'deactivate' ? 'Confirm Deactivate' : 'Reassign Leads'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
