import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Kanban,
  Clock,
  PhoneCall,
  UserCog,
  Settings,
  Sun,
  Moon,
  Plus,
  Copy,
} from 'lucide-react'
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from '@/components/ui/command'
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

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        onOpenChange(!open)
      }
    }

    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [open, onOpenChange])

  const runCommand = (command: () => void) => {
    onOpenChange(false)
    command()
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        <CommandGroup heading="Navigation">
          <CommandItem onSelect={() => runCommand(() => navigate('/'))}>
            <LayoutDashboard className="mr-2 h-4 w-4" />
            <span>Dashboard</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/leads'))}>
            <Users className="mr-2 h-4 w-4" />
            <span>All Leads</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/leads?view=my_leads'))}>
            <Users className="mr-2 h-4 w-4" />
            <span>My Leads</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/leads?view=duplicates'))}>
            <Copy className="mr-2 h-4 w-4" />
            <span>Duplicate Leads</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/pipeline'))}>
            <Kanban className="mr-2 h-4 w-4" />
            <span>Pipeline Board</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/followups'))}>
            <Clock className="mr-2 h-4 w-4" />
            <span>Follow-up Reminders</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/calls'))}>
            <PhoneCall className="mr-2 h-4 w-4" />
            <span>Call Logging</span>
          </CommandItem>

          {(isAdmin || isManager) && (
            <CommandItem onSelect={() => runCommand(() => navigate('/team'))}>
              <UserCog className="mr-2 h-4 w-4" />
              <span>Team Management</span>
            </CommandItem>
          )}

          {isAdmin && (
            <CommandItem onSelect={() => runCommand(() => navigate('/settings'))}>
              <Settings className="mr-2 h-4 w-4" />
              <span>Settings</span>
            </CommandItem>
          )}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Actions">
          <CommandItem onSelect={() => runCommand(() => navigate('/leads'))}>
            <Plus className="mr-2 h-4 w-4" />
            <span>Add New Lead</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(toggleTheme)}>
            {theme === 'dark' ? (
              <Sun className="mr-2 h-4 w-4" />
            ) : (
              <Moon className="mr-2 h-4 w-4" />
            )}
            <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
