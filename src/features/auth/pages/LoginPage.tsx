import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useLocation } from 'react-router-dom'
import { PhoneCall, ShieldCheck, UserCheck, Users, Sun, Moon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useAuth } from '@/features/auth/useAuth'
import { loginSchema, type LoginFormData } from '@/features/auth/authSchemas'
import { useTheme } from '@/hooks/useTheme'
import type { NormalizedApiError } from '@/lib/api'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [apiError, setApiError] = useState<string | null>(null)

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/'

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const onSubmit = async (data: LoginFormData) => {
    setApiError(null)
    try {
      await login(data)
      navigate(from, { replace: true })
    } catch (err) {
      const error = err as NormalizedApiError
      setApiError(error.message || 'Login failed. Please verify your credentials.')
    }
  }

  const setDemoCredentials = (email: string) => {
    setValue('email', email, { shouldValidate: true })
    setValue('password', 'password', { shouldValidate: true })
    setApiError(null)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 p-4 dark:bg-black">
      {/* Theme Toggle in top-right */}
      <div className="absolute top-4 right-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="rounded-full"
        >
          {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>
      </div>

      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/25">
            <PhoneCall className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            NeoDove Sales CRM
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Lead management and calling platform for sales teams
          </p>
        </div>

        {/* Login Card */}
        <Card className="border-zinc-200/80 shadow-md dark:border-[#1A1A1F] dark:bg-[#000000]">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl">Sign in</CardTitle>
            <CardDescription>
              Enter your sales credentials to access your pipeline
            </CardDescription>
          </CardHeader>
          <CardContent>
            {apiError && (
              <Alert variant="destructive" className="mb-4">
                <AlertDescription>{apiError}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="email">Work Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="agent@salescrm.local"
                  autoComplete="email"
                  disabled={isSubmitting}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  {...register('email')}
                />
                {errors.email && (
                  <p id="email-error" className="text-xs font-medium text-red-600 dark:text-red-400">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  {...register('password')}
                />
                {errors.password && (
                  <p id="password-error" className="text-xs font-medium text-red-600 dark:text-red-400">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                Sign In
              </Button>
            </form>

            {/* Demo Quick-Fill Bar */}
            <div className="mt-6 border-t border-zinc-200 pt-4 dark:border-[#1A1A1F]">
              <p className="text-center text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                Demo Accounts (Click to Fill)
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDemoCredentials('admin@salescrm.local')}
                  className="flex flex-col h-auto py-2 text-xs"
                >
                  <ShieldCheck className="h-4 w-4 text-purple-600 dark:text-purple-400 mb-1" />
                  <span>Admin</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDemoCredentials('manager@salescrm.local')}
                  className="flex flex-col h-auto py-2 text-xs"
                >
                  <Users className="h-4 w-4 text-blue-600 dark:text-blue-400 mb-1" />
                  <span>Manager</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDemoCredentials('agent@salescrm.local')}
                  className="flex flex-col h-auto py-2 text-xs"
                >
                  <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mb-1" />
                  <span>Agent</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
