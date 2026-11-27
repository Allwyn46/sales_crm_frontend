import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { authApi } from './authApi'
import { AuthContext } from './authContextDef'
import type { LoginFormData } from './authSchemas'
import type { User } from './types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('auth_token'))
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('auth_user')
    if (saved) {
      try {
        return JSON.parse(saved) as User
      } catch {
        return null
      }
    }
    return null
  })
  const [isLoading, setIsLoading] = useState<boolean>(true)

  // Verify session on mount if token exists
  useEffect(() => {
    let isMounted = true

    const verifyAuth = async () => {
      const storedToken = localStorage.getItem('auth_token')
      if (!storedToken) {
        if (isMounted) {
          setUser(null)
          setToken(null)
          setIsLoading(false)
        }
        return
      }

      try {
        const currentUser = await authApi.getMe()
        if (isMounted) {
          setUser(currentUser)
          localStorage.setItem('auth_user', JSON.stringify(currentUser))
        }
      } catch {
        if (isMounted) {
          localStorage.removeItem('auth_token')
          localStorage.removeItem('auth_user')
          setUser(null)
          setToken(null)
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    verifyAuth()

    return () => {
      isMounted = false
    }
  }, [])

  const login = useCallback(async (credentials: LoginFormData): Promise<void> => {
    setIsLoading(true)
    try {
      const authData = await authApi.login(credentials)
      if (authData.token) {
        localStorage.setItem('auth_token', authData.token)
        setToken(authData.token)
      }
      localStorage.setItem('auth_user', JSON.stringify(authData.user))
      setUser(authData.user)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(async (): Promise<void> => {
    setIsLoading(true)
    try {
      await authApi.logout()
    } catch (err) {
      console.error('Logout error:', err)
    } finally {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth_user')
      setUser(null)
      setToken(null)
      setIsLoading(false)
      window.location.href = '/login'
    }
  }, [])

  const hasRole = useCallback(
    (role: string): boolean => {
      return !!user?.roles?.includes(role)
    },
    [user],
  )

  const hasPermission = useCallback(
    (permission: string): boolean => {
      return !!user?.permissions?.includes(permission)
    },
    [user],
  )

  const isAdmin = !!user?.roles?.includes('Admin')
  const isManager = !!user?.roles?.includes('Manager')
  const isAgent = !!user?.roles?.includes('Agent')

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!token && !!user,
        login,
        logout,
        hasRole,
        hasPermission,
        isAdmin,
        isManager,
        isAgent,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
