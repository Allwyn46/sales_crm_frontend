export interface User {
  id: number
  name: string
  email: string
  roles: string[]
  permissions: string[]
}

export interface AuthData {
  token: string | null
  user: User
}

export interface AuthResponse {
  data: AuthData
}
