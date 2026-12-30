export interface UserTeam {
  id: number
  name: string
}

export interface User {
  id: number
  name: string
  email: string
  team_id: number | null
  team: UserTeam | null
  is_active: boolean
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
