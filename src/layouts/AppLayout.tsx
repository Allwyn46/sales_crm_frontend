import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Kanban,
  Clock,
  PhoneCall,
  UserCog,
  Settings,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Search,
} from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { useTheme } from '@/hooks/useTheme'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CommandMenu } from '@/components/CommandMenu'
import { cn } from '@/lib/utils'

export default function AppLayout() {
  const { user, logout, isAdmin, isManager } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const navItems = [
    { name: 'Dashboard', to: '/', icon: LayoutDashboard },
    { name: 'Leads', to: '/leads', icon: Users },
    { name: 'Pipeline', to: '/pipeline', icon: Kanban },
    { name: 'Follow-ups', to: '/followups', icon: Clock },
    { name: 'Calls', to: '/calls', icon: PhoneCall },
    ...(isAdmin || isManager ? [{ name: 'Team', to: '/team', icon: UserCog }] : []),
    ...(isAdmin ? [{ name: 'Settings', to: '/settings', icon: Settings }] : []),
  ]

  const userRole = user?.roles?.[0] || 'Agent'
  const roleVariant =
    userRole === 'Admin' ? 'default' : userRole === 'Manager' ? 'secondary' : 'success'

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        {/* Brand */}
        <div className="flex h-16 items-center gap-3 px-6 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/30">
            <PhoneCall className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight tracking-tight">NeoDove CRM</h1>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">Sales & Tele-calling</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100',
                )
              }
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span>{item.name}</span>
            </NavLink>
          ))}
        </nav>

        {/* User Card & Logout */}
        <div className="border-t border-zinc-200 p-4 dark:border-zinc-800">
          <div className="flex items-center justify-between mb-3">
            <div className="overflow-hidden">
              <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {user?.name}
              </p>
              <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{user?.email}</p>
            </div>
            <Badge variant={roleVariant} className="shrink-0 text-[10px] px-2">
              {userRole}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleTheme}
              className="flex-1 justify-center text-xs"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 mr-1 text-amber-400" /> Light
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 mr-1 text-zinc-600" /> Dark
                </>
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs px-2.5"
              aria-label="Log out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="fixed inset-y-0 left-0 w-64 bg-white p-4 dark:bg-zinc-900 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <PhoneCall className="h-4 w-4" />
                </div>
                <span className="font-bold">NeoDove CRM</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileMenuOpen(false)}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <nav className="mt-4 space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800',
                    )
                  }
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.name}</span>
                </NavLink>
              ))}
            </nav>

            <div className="absolute bottom-4 left-4 right-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <p className="text-xs font-semibold">{user?.name}</p>
              <p className="text-[11px] text-zinc-500 truncate">{user?.email}</p>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleLogout}
                className="w-full mt-3 text-xs"
              >
                <LogOut className="h-3.5 w-3.5 mr-1" /> Log Out
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile Header Bar */}
        <header className="flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-4 md:hidden dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <span className="font-semibold text-sm">NeoDove CRM</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCommandOpen(true)}
              className="h-8 px-2 text-xs"
              aria-label="Search"
            >
              <Search className="h-3.5 w-3.5" />
            </Button>
            <Badge variant={roleVariant} className="text-[10px]">
              {userRole}
            </Badge>
          </div>
        </header>

        {/* Desktop Top Header Bar */}
        <header className="hidden md:flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-8 dark:border-zinc-800 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 px-3 py-1.5 text-xs text-zinc-500 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors w-72 justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-zinc-400" />
              <span>Search CRM or jump to...</span>
            </span>
            <kbd className="pointer-events-none rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-1.5 py-0.5 text-[10px] font-mono text-zinc-500">
              ⌘K
            </kbd>
          </button>

          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <span>Signed in as <strong className="text-zinc-900 dark:text-zinc-100">{user?.name}</strong></span>
            <Badge variant={roleVariant} className="text-[10px]">
              {userRole}
            </Badge>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <Outlet />
        </main>

        {/* Global Command Palette */}
        <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} />
      </div>
    </div>
  )
}
