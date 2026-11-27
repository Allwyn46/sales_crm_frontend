import { api } from '@/lib/api'
import type { AuthData, AuthResponse, User } from './types'
import type { LoginFormData } from './authSchemas'

export const authApi = {
  login: async (credentials: LoginFormData): Promise<AuthData> => {
    const response = await api.post<AuthResponse>('/auth/login', credentials)
    return response.data.data
  },

  getMe: async (): Promise<User> => {
    const response = await api.get<AuthResponse>('/auth/me')
    return response.data.data.user
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout')
  },
}
