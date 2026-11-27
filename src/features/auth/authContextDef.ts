import { createContext } from 'react'
import type { User } from './types'
import type { LoginFormData } from './authSchemas'

export interface AuthContextType {
  user: User | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (credentials: LoginFormData) => Promise<void>
  logout: () => Promise<void>
  hasRole: (role: string) => boolean
  hasPermission: (permission: string) => boolean
  isAdmin: boolean
  isManager: boolean
  isAgent: boolean
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)
