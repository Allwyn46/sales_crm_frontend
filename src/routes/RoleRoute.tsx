import { Outlet } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface RoleRouteProps {
  allowedRoles: string[]
}

export default function RoleRoute({ allowedRoles }: RoleRouteProps) {
  const { user } = useAuth()

  const hasAllowedRole = user?.roles?.some((role) => allowedRoles.includes(role))

  if (!hasAllowedRole) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center text-center p-6">
        <div className="rounded-full bg-amber-100 p-3 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
          <AlertCircle className="h-8 w-8" />
        </div>
        <h2 className="mt-4 text-xl font-bold">Access Restricted</h2>
        <p className="mt-2 text-sm text-zinc-500 max-w-md">
          Your account role ({user?.roles?.join(', ') || 'None'}) does not have permission to view
          this management module.
        </p>
        <Button onClick={() => window.history.back()} variant="outline" className="mt-6">
          Go Back
        </Button>
      </div>
    )
  }

  return <Outlet />
}
