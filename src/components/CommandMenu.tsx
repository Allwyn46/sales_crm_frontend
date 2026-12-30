import { useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Kanban,
  Clock,
  UserCog,
  Settings,
  Sun,
  Moon,
  Plus,
  Copy,
} from 'lucide-react'
import {
  CommandPalette,
  CommandPaletteSection,
  CommandPaletteItem,
} from '@/components/base/command-palette/command-palette'
import { useAuth } from '@/features/auth/useAuth'
import { useTheme } from '@/hooks/useTheme'

interface CommandMenuProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandMenu({ open, onOpenChange }: CommandMenuProps) {
  const navigate = useNavigate()
  const { isAdmin, isManager } = useAuth()
  const { theme, toggleTheme } = useTheme()

  return (
    <CommandPalette isOpen={open} onOpenChange={onOpenChange} placeholder="Type a command or search...">
      <CommandPaletteSection title="Navigation">
        <CommandPaletteItem id="dashboard" icon={LayoutDashboard} onAction={() => navigate('/')}>
          Dashboard
        </CommandPaletteItem>
        <CommandPaletteItem id="leads" icon={Users} onAction={() => navigate('/leads')}>
          All Leads
        </CommandPaletteItem>
        <CommandPaletteItem id="my-leads" icon={Users} onAction={() => navigate('/leads?view=my_leads')}>
          My Leads
        </CommandPaletteItem>
        <CommandPaletteItem id="duplicates" icon={Copy} onAction={() => navigate('/leads?view=duplicates')}>
          Duplicate Leads
        </CommandPaletteItem>
        <CommandPaletteItem id="pipeline" icon={Kanban} onAction={() => navigate('/pipeline')}>
          Pipeline Board
        </CommandPaletteItem>
        <CommandPaletteItem id="followups" icon={Clock} onAction={() => navigate('/followups')}>
          Follow-up Reminders
        </CommandPaletteItem>

        {(isAdmin || isManager) && (
          <CommandPaletteItem id="team" icon={UserCog} onAction={() => navigate('/team')}>
            Team Management
          </CommandPaletteItem>
        )}

        {isAdmin && (
          <CommandPaletteItem id="settings" icon={Settings} onAction={() => navigate('/settings')}>
            Settings
          </CommandPaletteItem>
        )}
      </CommandPaletteSection>

      <CommandPaletteSection title="Actions">
        <CommandPaletteItem id="new-lead" icon={Plus} onAction={() => navigate('/leads?action=new')}>
          Add New Lead
        </CommandPaletteItem>
        <CommandPaletteItem
          id="toggle-theme"
          icon={theme === 'dark' ? Sun : Moon}
          onAction={toggleTheme}
        >
          Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
        </CommandPaletteItem>
      </CommandPaletteSection>
    </CommandPalette>
  )
}
