import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'

export interface NormalizedApiError {
  message: string
  status?: number
  errors?: Record<string, string[]>
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

// Request Interceptor: Attach Auth Token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('auth_token')
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error: unknown) => Promise.reject(error),
)

// Response Interceptor: 401 Handling & Error Normalization
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; errors?: Record<string, string[]> }>) => {
    const status = error.response?.status
    const data = error.response?.data

    if (status === 401) {
      // Clear token on 401
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth_user')
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }

    const normalizedError: NormalizedApiError = {
      message: data?.message || error.message || 'An unexpected error occurred',
      status,
      errors: data?.errors,
    }

    return Promise.reject(normalizedError)
  },
)
