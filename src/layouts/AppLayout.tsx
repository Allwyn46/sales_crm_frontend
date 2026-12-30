import { useState } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Kanban,
  Clock,
  UserCog,
  Settings,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Search,
  Bell,
  Plus,
} from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { useTheme } from '@/hooks/useTheme'
import { Button } from '@/components/ui/button'
import { CommandMenu } from '@/components/CommandMenu'
import { cn } from '@/lib/utils'

export default function AppLayout() {
  const { user, logout, isAdmin, isManager } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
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
    ...(isAdmin || isManager ? [{ name: 'Team', to: '/team', icon: UserCog }] : []),
    ...(isAdmin ? [{ name: 'Settings', to: '/settings', icon: Settings }] : []),
  ]

  const userRole = user?.roles?.[0] || 'Agent'
  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'AU'

  const handleNewLeadClick = () => {
    if (location.pathname === '/leads') {
      window.dispatchEvent(new CustomEvent('open-new-lead-dialog'))
    } else {
      navigate('/leads?action=new')
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-black text-[#111827] dark:text-[#F9FAFB] flex">
      {/* Desktop Persistent Sidebar (220px fixed) */}
      <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-[220px] flex-col justify-between border-r border-[#E5E7EB] dark:border-[#1A1A1F] bg-white dark:bg-black z-50 select-none">
        <div className="flex flex-col">
          {/* Logo Branding */}
          <div className="h-[56px] px-4 border-b border-[#E5E7EB] dark:border-[#1A1A1F] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-md bg-[#E84606] dark:bg-[#FF6838] flex items-center justify-center text-white shadow-xs shadow-[#E84606]/20">
                <span className="material-symbols-outlined text-[16px]">all_inclusive</span>
              </div>
              <span className="font-semibold text-[15px] tracking-tight text-gray-900 dark:text-white">
                AcroCRM
              </span>
            </div>
            <span className="font-mono text-[11px] font-medium text-gray-400 dark:text-zinc-500 px-1.5 py-0.5 rounded border border-gray-100 dark:border-[#1A1A1F] bg-gray-50 dark:bg-[#101114]">
              v2.4
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col px-2.5 py-3 gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] font-medium transition-colors',
                    isActive
                      ? 'text-[#E84606] dark:text-[#FF6838] bg-[#E84606]/[0.08] dark:bg-[#FF6838]/15 border-l-[3px] border-[#E84606] dark:border-[#FF6838] pl-[9px] font-semibold'
                      : 'text-gray-600 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100 hover:bg-gray-50 dark:hover:bg-[#121316]',
                  )
                }
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* User Profile Footer */}
        <div className="p-3 border-t border-[#E5E7EB] dark:border-[#1A1A1F]">
          <div className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-[#101114] transition-colors">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#E84606]/10 border border-[#E84606]/20 dark:bg-[#FF6838]/20 dark:border-[#FF6838]/30 flex items-center justify-center font-mono text-[12px] font-semibold text-[#E84606] dark:text-[#FF6838] shrink-0">
                {userInitials}
              </div>
              <div className="flex flex-col leading-tight min-w-0">
                <span className="text-[13px] font-medium text-gray-900 dark:text-zinc-100 truncate">
                  {user?.name}
                </span>
                <span className="text-[11px] text-gray-400 dark:text-zinc-500 truncate">
                  {userRole} • salescrm.local
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-gray-100 dark:border-[#1A1A1F]">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleTheme}
              className="flex-1 justify-center text-xs h-7 px-2"
              title="Toggle theme"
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
              className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs h-7 px-2"
              title="Log Out"
            >
              <LogOut className="h-3.5 w-3.5" />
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
            className="fixed inset-y-0 left-0 w-64 bg-white dark:bg-black p-4 shadow-xl flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB] dark:border-[#1A1A1F]">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-md bg-[#E84606] flex items-center justify-center text-white">
                    <span className="material-symbols-outlined text-[16px]">all_inclusive</span>
                  </div>
                  <span className="font-semibold text-[15px]">AcroCRM</span>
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
                          ? 'text-[#E84606] bg-[#E84606]/10 border-l-[3px] border-[#E84606] font-semibold'
                          : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-[#101114]',
                      )
                    }
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.name}</span>
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#1A1A1F]">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-full bg-[#E84606]/10 flex items-center justify-center font-mono text-xs font-semibold text-[#E84606]">
                  {userInitials}
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-semibold truncate">{user?.name}</p>
                  <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
                </div>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleLogout}
                className="w-full text-xs"
              >
                <LogOut className="h-3.5 w-3.5 mr-1" /> Log Out
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area Wrapper */}
      <div className="flex flex-1 flex-col md:pl-[220px] min-w-0">
        {/* Fixed Desktop / Tablet Top Header Bar */}
        <header className="fixed top-0 left-0 md:left-[220px] right-0 h-[56px] bg-white/95 dark:bg-black/95 backdrop-blur-xs border-b border-[#E5E7EB] dark:border-[#1A1A1F] z-40 px-4 md:px-8 flex items-center justify-between">
          {/* Left: Mobile hamburger + Search button */}
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden h-8 w-8"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex items-center justify-between w-64 md:w-80 h-8 px-3 rounded-lg border border-gray-200 dark:border-[#1A1A1F] bg-[#F9FAFB] dark:bg-[#000000] hover:bg-white dark:hover:bg-[#121316] text-[13px] text-gray-400 dark:text-zinc-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                <span className="truncate">Search leads, phone numbers, deals...</span>
              </div>
              <kbd className="font-mono text-[10px] font-medium text-gray-400 border border-gray-200 dark:border-[#1A1A1F] px-1 py-0.2 rounded bg-white dark:bg-[#121316] shrink-0">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right Header Action Items */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#1A1A1F] flex items-center justify-center text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100 hover:bg-gray-50 dark:hover:bg-[#121316] transition-colors relative cursor-pointer"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E84606]" />
            </button>

            <Button
              size="sm"
              onClick={handleNewLeadClick}
              className="h-8 px-3 bg-[#E84606] hover:bg-[#D03B00] text-white text-[13px] font-medium rounded-lg flex items-center gap-1.5 shadow-xs shadow-[#E84606]/20 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Lead</span>
            </Button>

            <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] flex items-center justify-center font-mono text-[11px] font-semibold text-gray-700 dark:text-zinc-300 ml-1">
              {userInitials}
            </div>
          </div>
        </header>

        {/* Page Content Body */}
        <main className="flex-1 pt-[72px] sm:pt-[76px] md:pt-[80px] pb-8 px-2 sm:px-3 md:px-4 lg:px-5 min-w-0">
          <Outlet />
        </main>

        {/* Global Command Menu */}
        <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} />
      </div>
    </div>
  )
}
