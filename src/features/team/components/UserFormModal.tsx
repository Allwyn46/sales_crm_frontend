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
import { Select } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { TeamItem, TeamMember, UserFormPayload } from '../types'

interface UserFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: TeamMember | null
  teams: TeamItem[]
  isSubmitting: boolean
  onSubmit: (payload: UserFormPayload) => Promise<void>
}

export function UserFormModal({
  open,
  onOpenChange,
  member,
  teams,
  isSubmitting,
  onSubmit,
}: UserFormModalProps) {
  const isEditing = Boolean(member)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'Admin' | 'Manager' | 'Agent'>('Agent')
  const [teamId, setTeamId] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    if (member) {
      setName(member.name)
      setEmail(member.email)
      setPassword('')
      setRole(member.role)
      setTeamId(member.team_id ? String(member.team_id) : '')
    } else {
      setName('')
      setEmail('')
      setPassword('')
      setRole('Agent')
      setTeamId(teams[0]?.id ? String(teams[0].id) : '')
    }
    setError(null)
  }, [member, open, teams])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!name.trim() || !email.trim()) {
      setError('Name and email are required.')
      return
    }
    if (!isEditing && password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    try {
      await onSubmit({
        name: name.trim(),
        email: email.trim(),
        ...(password ? { password } : {}),
        role,
        team_id: teamId ? Number(teamId) : null,
      })
      onOpenChange(false)
    } catch (err: unknown) {
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? (err as { message: string }).message
          : 'Failed to save member.'
      setError(msg)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)} className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? `Edit Member — ${member?.name}` : 'Add Team Member'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update member details, role assignment, or sales team.'
              : 'Create a new user account and assign their role and team.'}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="member-name">Full Name</Label>
            <Input
              id="member-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="member-email">Email Address</Label>
            <Input
              id="member-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="member-password">
              {isEditing ? 'New Password (optional)' : 'Password'}
            </Label>
            <Input
              id="member-password"
              type="password"
              placeholder={isEditing ? 'Leave blank to keep existing password' : 'Minimum 8 characters'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="member-role">Role</Label>
              <Select
                id="member-role"
                value={role}
                onChange={(e) => setRole(e.target.value as 'Admin' | 'Manager' | 'Agent')}
                disabled={isSubmitting}
              >
                <option value="Agent">Agent</option>
                <option value="Manager">Manager</option>
                <option value="Admin">Admin</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="member-team">Team</Label>
              <Select
                id="member-team"
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                disabled={isSubmitting}
              >
                <option value="">No Team</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              {isEditing ? 'Save Changes' : 'Create Member'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
