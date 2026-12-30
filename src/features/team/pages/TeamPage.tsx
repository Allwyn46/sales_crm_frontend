import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowRightLeft,
  Building2,
  Copy,
  Edit2,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react'
import { toast } from '@/components/base/toast/toast'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from '@/components/ui/table'
import { useAuth } from '@/features/auth/useAuth'
import { teamApi } from '../teamApi'
import type { ReassignPayload, TeamItem, TeamMember, UserFormPayload } from '../types'
import { ReassignLeadsModal } from '../components/ReassignLeadsModal'
import { TargetEditModal } from '../components/TargetEditModal'
import { UserFormModal } from '../components/UserFormModal'
import { TeamFormModal } from '../components/TeamFormModal'

function currentIstMonth(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date())
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026'
  const month = parts.find((p) => p.type === 'month')?.value ?? '12'
  return `${year}-${month}`
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export default function TeamPage() {
  const { user, isAdmin, isManager } = useAuth()
  const queryClient = useQueryClient()

  const [activeTab, setActiveTab] = useState<'members' | 'teams'>('members')
  const [month, setMonth] = useState<string>(currentIstMonth)
  const [teamFilter, setTeamFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<'active' | 'inactive' | ''>('')

  const [reassignState, setReassignState] = useState<{
    open: boolean
    member: TeamMember | null
    mode: 'reassign' | 'deactivate'
  }>({ open: false, member: null, mode: 'reassign' })
  const [targetModalMember, setTargetModalMember] = useState<TeamMember | null>(null)
  const [userModalState, setUserModalState] = useState<{ open: boolean; member: TeamMember | null }>({
    open: false,
    member: null,
  })
  const [teamModalState, setTeamModalState] = useState<{ open: boolean; team: TeamItem | null }>({
    open: false,
    team: null,
  })

  const { data: teamsData } = useQuery({
    queryKey: ['teams'],
    queryFn: () => teamApi.getTeams(),
  })

  const { data: membersData, isLoading: membersLoading } = useQuery({
    queryKey: ['team-members', month, teamFilter, statusFilter],
    queryFn: () =>
      teamApi.getMembers({
        month,
        team_id: teamFilter ? Number(teamFilter) : undefined,
        status: statusFilter,
      }),
  })

  const teams = teamsData?.data || []
  const members = membersData?.data || []

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['team-members'] })
    queryClient.invalidateQueries({ queryKey: ['teams'] })
    queryClient.invalidateQueries({ queryKey: ['meta-options'] })
    queryClient.invalidateQueries({ queryKey: ['leads'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const reassignMutation = useMutation({
    mutationFn: ({ id, payload, mode }: { id: number; payload: ReassignPayload; mode: 'reassign' | 'deactivate' }) =>
      mode === 'deactivate' ? teamApi.deactivateMember(id, payload) : teamApi.reassignLeads(id, payload),
    onSuccess: (res) => {
      invalidateAll()
      toast.success(res.message)
    },
  })

  const reactivateMutation = useMutation({
    mutationFn: (id: number) => teamApi.reactivateMember(id),
    onSuccess: () => {
      invalidateAll()
      toast.success('Member account reactivated')
    },
    onError: () => toast.error('Failed to reactivate member'),
  })

  const targetMutation = useMutation({
    mutationFn: (payload: { user_id: number; revenue_target: number; deals_target: number }) =>
      teamApi.saveTargetsBulk({ month, targets: [payload] }),
    onSuccess: () => {
      invalidateAll()
      toast.success(`Monthly target saved for ${month}`)
    },
  })

  const copyPrevMutation = useMutation({
    mutationFn: () => teamApi.copyPreviousTargets(month),
    onSuccess: (res) => {
      invalidateAll()
      toast.success(res.message)
    },
    onError: () => toast.error('Failed to copy previous month targets'),
  })

  const userSaveMutation = useMutation({
    mutationFn: (payload: UserFormPayload) =>
      userModalState.member
        ? teamApi.updateMember(userModalState.member.id, payload)
        : teamApi.createMember(payload),
    onSuccess: () => {
      invalidateAll()
      toast.success(userModalState.member ? 'Member updated' : 'Member created')
    },
  })

  const teamSaveMutation = useMutation({
    mutationFn: (payload: { name: string; description?: string | null }) =>
      teamModalState.team
        ? teamApi.updateTeam(teamModalState.team.id, payload)
        : teamApi.createTeam(payload),
    onSuccess: () => {
      invalidateAll()
      toast.success(teamModalState.team ? 'Team updated' : 'Team created')
    },
  })

  const deleteTeamMutation = useMutation({
    mutationFn: (id: number) => teamApi.deleteTeam(id),
    onSuccess: () => {
      invalidateAll()
      toast.success('Team deleted')
    },
    onError: (err: unknown) => {
      const msg =
        typeof err === 'object' && err !== null && 'message' in err
          ? (err as { message: string }).message
          : 'Cannot delete team with assigned members.'
      toast.error(msg)
    },
  })

  const totals = useMemo(() => {
    const active = members.filter((m) => m.is_active).length
    const revenue = members.reduce((sum, m) => sum + (m.target.revenue_target || 0), 0)
    const deals = members.reduce((sum, m) => sum + (m.target.deals_target || 0), 0)
    return { active, revenue, deals }
  }, [members])

  const teamlessManager = isManager && !isAdmin && !user?.team_id

  return (
    <div className="flex flex-col gap-5 w-full max-w-[1680px] mx-auto pt-1 sm:pt-2">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#000000] p-4 md:p-5 border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg md:text-xl font-semibold tracking-tight text-gray-900 dark:text-zinc-100">
              Team & Targets
            </h1>
            <Badge variant="default">{user?.team?.name || (isAdmin ? 'All Teams' : 'No Team')}</Badge>
          </div>
          <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
            Manage team members, monthly revenue/deals quotas ({month}), and lead distribution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            className="h-8 rounded-lg border border-border-button-default bg-background-primary-default px-2.5 text-xs font-mono text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            aria-label="Target Month"
          />

          <Button
            variant="outline"
            size="sm"
            onClick={() => copyPrevMutation.mutate()}
            isLoading={copyPrevMutation.isPending}
          >
            <Copy className="h-3.5 w-3.5 mr-1.5" />
            Copy Prev Month
          </Button>

          {isAdmin && activeTab === 'members' && (
            <Button size="sm" onClick={() => setUserModalState({ open: true, member: null })}>
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              Add Member
            </Button>
          )}

          {isAdmin && activeTab === 'teams' && (
            <Button size="sm" onClick={() => setTeamModalState({ open: true, team: null })}>
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              New Team
            </Button>
          )}
        </div>
      </div>

      {teamlessManager && (
        <Alert variant="warning">
          <AlertTitle>No Team Assigned</AlertTitle>
          <AlertDescription>
            Your Manager account is not assigned to a sales team yet. Ask an Admin to assign your team before managing members or leads.
          </AlertDescription>
        </Alert>
      )}

      {/* Summary Strip + Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center bg-gray-100 dark:bg-[#101114] p-0.5 rounded-lg border border-gray-200 dark:border-[#1A1A1F] self-start text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
              activeTab === 'members'
                ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
                : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Members ({members.length})</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('teams')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                activeTab === 'teams'
                  ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
                  : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Teams ({teams.length})</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono px-2.5 py-1 rounded-lg border border-[#E5E7EB] dark:border-[#1A1A1F] bg-white dark:bg-[#000000] text-gray-600 dark:text-zinc-300">
            Active: <strong>{totals.active}</strong>
          </span>
          <span className="font-mono px-2.5 py-1 rounded-lg border border-[#E5E7EB] dark:border-[#1A1A1F] bg-white dark:bg-[#000000] text-gray-600 dark:text-zinc-300">
            Target Quota: <strong>{inrFormatter.format(totals.revenue)}</strong> • <strong>{totals.deals}</strong> deals
          </span>

          {activeTab === 'members' && (
            <>
              {isAdmin && (
                <Select
                  containerClassName="w-36"
                  className="h-8 text-xs"
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                >
                  <option value="">All Teams</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              )}

              <Select
                containerClassName="w-32"
                className="h-8 text-xs"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'active' | 'inactive' | '')}
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </>
          )}
        </div>
      </div>

      {/* Main Content */}
      {activeTab === 'members' ? (
        membersLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" label="Loading team members..." />
          </div>
        ) : (
          <TableWrapper label="Team Members">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead>Leads</TableHead>
                  <TableHead>Monthly Target ({month})</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-text-tertiary">
                      No team members match the current filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  members.map((m) => {
                    const canManageTargets = isAdmin || (isManager && m.role !== 'Admin')
                    const canManageStatus =
                      m.id !== user?.id && (isAdmin || (isManager && m.role === 'Agent'))

                    return (
                      <TableRow key={m.id}>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium text-gray-900 dark:text-zinc-100">{m.name}</span>
                            <span className="text-xs text-gray-500 dark:text-zinc-400">{m.email}</span>
                          </div>
                        </TableCell>

                        <TableCell>
                          <Badge variant={m.role === 'Admin' ? 'default' : m.role === 'Manager' ? 'warning' : 'secondary'}>
                            {m.role}
                          </Badge>
                        </TableCell>

                        <TableCell>
                          <span className="text-xs text-gray-700 dark:text-zinc-300">
                            {m.team?.name || '—'}
                          </span>
                        </TableCell>

                        <TableCell>
                          <div className="font-mono text-xs">
                            <span className="font-semibold text-gray-900 dark:text-zinc-100">
                              {m.open_leads_count}
                            </span>{' '}
                            <span className="text-gray-400">open / {m.total_leads_count} total</span>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="font-mono text-xs">
                            <span className="font-semibold text-gray-900 dark:text-zinc-100">
                              {inrFormatter.format(m.target.revenue_target)}
                            </span>
                            <span className="text-gray-400"> • {m.target.deals_target} deals</span>
                          </div>
                        </TableCell>

                        <TableCell>
                          <Badge variant={m.is_active ? 'success' : 'destructive'}>
                            {m.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {canManageTargets && (
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => setTargetModalMember(m)}
                                title="Set Monthly Target"
                              >
                                <Target className="h-3 w-3 mr-1" />
                                Target
                              </Button>
                            )}

                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => setReassignState({ open: true, member: m, mode: 'reassign' })}
                              disabled={m.total_leads_count === 0}
                              title="Reassign Leads to Teammates"
                            >
                              <ArrowRightLeft className="h-3 w-3 mr-1" />
                              Reassign
                            </Button>

                            {isAdmin && (
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => setUserModalState({ open: true, member: m })}
                                title="Edit User"
                              >
                                <Edit2 className="h-3 w-3" />
                              </Button>
                            )}

                            {canManageStatus &&
                              (m.is_active ? (
                                <Button
                                  variant="destructive"
                                  size="xs"
                                  onClick={() =>
                                    setReassignState({ open: true, member: m, mode: 'deactivate' })
                                  }
                                  title="Deactivate & Reassign Leads"
                                >
                                  <UserMinus className="h-3 w-3 mr-1" />
                                  Deactivate
                                </Button>
                              ) : (
                                <Button
                                  variant="secondary"
                                  size="xs"
                                  onClick={() => reactivateMutation.mutate(m.id)}
                                  isLoading={reactivateMutation.isPending}
                                >
                                  <RotateCcw className="h-3 w-3 mr-1" />
                                  Reactivate
                                </Button>
                              ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </TableWrapper>
        )
      ) : (
        <TableWrapper label="Sales Teams">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Team Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Active Members</TableHead>
                <TableHead>Open Leads</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teams.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium text-gray-900 dark:text-zinc-100">{t.name}</TableCell>
                  <TableCell className="text-xs text-gray-500 dark:text-zinc-400">
                    {t.description || '—'}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {t.active_users_count} / {t.users_count}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{t.open_leads_count}</TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => setTeamModalState({ open: true, team: t })}
                      >
                        <Edit2 className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="xs"
                        disabled={t.users_count > 0 || deleteTeamMutation.isPending}
                        onClick={() => deleteTeamMutation.mutate(t.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableWrapper>
      )}

      {/* Modals */}
      <ReassignLeadsModal
        open={reassignState.open}
        onOpenChange={(open) => setReassignState((prev) => ({ ...prev, open }))}
        member={reassignState.member}
        candidates={members}
        mode={reassignState.mode}
        isSubmitting={reassignMutation.isPending}
        onConfirm={async (payload) => {
          if (!reassignState.member) return
          await reassignMutation.mutateAsync({
            id: reassignState.member.id,
            payload,
            mode: reassignState.mode,
          })
        }}
      />

      <TargetEditModal
        open={Boolean(targetModalMember)}
        onOpenChange={(open) => !open && setTargetModalMember(null)}
        member={targetModalMember}
        month={month}
        isSubmitting={targetMutation.isPending}
        onSubmit={async (payload) => {
          await targetMutation.mutateAsync(payload)
        }}
      />

      {isAdmin && (
        <>
          <UserFormModal
            open={userModalState.open}
            onOpenChange={(open) => setUserModalState((prev) => ({ ...prev, open }))}
            member={userModalState.member}
            teams={teams}
            isSubmitting={userSaveMutation.isPending}
            onSubmit={async (payload) => {
              await userSaveMutation.mutateAsync(payload)
            }}
          />

          <TeamFormModal
            open={teamModalState.open}
            onOpenChange={(open) => setTeamModalState((prev) => ({ ...prev, open }))}
            team={teamModalState.team}
            isSubmitting={teamSaveMutation.isPending}
            onSubmit={async (payload) => {
              await teamSaveMutation.mutateAsync(payload)
            }}
          />
        </>
      )}
    </div>
  )
}
