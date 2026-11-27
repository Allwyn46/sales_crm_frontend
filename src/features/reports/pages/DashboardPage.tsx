import { useAuth } from '@/features/auth/useAuth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PhoneCall, Users, Kanban, Clock, ShieldCheck } from 'lucide-react'

export default function DashboardPage() {
  const { user } = useAuth()
  const role = user?.roles?.[0] || 'Agent'

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome, {user?.name}</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Phase 1 Scaffolding and Authentication verified.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="default" className="text-xs py-1 px-3">
            <ShieldCheck className="h-3.5 w-3.5 mr-1" />
            {role} Role Active
          </Badge>
        </div>
      </div>

      {/* Quick Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-500">Pipeline Status</CardTitle>
            <Kanban className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Active</div>
            <p className="text-xs text-zinc-400 mt-1">Ready for Phase 3 Kanban</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-500">Today's Callbacks</CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Scheduled</div>
            <p className="text-xs text-zinc-400 mt-1">Follow-ups queue</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-500">Dialer Ready</CardTitle>
            <PhoneCall className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">tel: Protocol</div>
            <p className="text-xs text-zinc-400 mt-1">Click-to-call enabled</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-500">Assigned Leads</CardTitle>
            <Users className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Scoped</div>
            <p className="text-xs text-zinc-400 mt-1">
              {role === 'Agent' ? 'Restricted to assigned records' : 'All team leads visible'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Account Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Authenticated User Context</CardTitle>
          <CardDescription>
            Live Sanctum Bearer token session confirmed from <code>/api/v1/auth/me</code>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-1 border-b border-zinc-100 dark:border-zinc-800">
            <span className="text-zinc-500">User ID</span>
            <span className="sm:col-span-2 font-mono">{user?.id}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-1 border-b border-zinc-100 dark:border-zinc-800">
            <span className="text-zinc-500">Email Address</span>
            <span className="sm:col-span-2 font-mono">{user?.email}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-1 border-b border-zinc-100 dark:border-zinc-800">
            <span className="text-zinc-500">Assigned Roles</span>
            <span className="sm:col-span-2 font-mono">{user?.roles?.join(', ')}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-1">
            <span className="text-zinc-500">Granted Permissions</span>
            <span className="sm:col-span-2 text-xs font-mono text-zinc-600 dark:text-zinc-400">
              {user?.permissions?.join(', ')}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
