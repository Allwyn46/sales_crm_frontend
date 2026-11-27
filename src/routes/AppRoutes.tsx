import { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Spinner } from '@/components/ui/spinner'
import ProtectedRoute from './ProtectedRoute'
import RoleRoute from './RoleRoute'
import AppLayout from '@/layouts/AppLayout'

// Lazy loaded feature pages
const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'))
const DashboardPage = lazy(() => import('@/features/reports/pages/DashboardPage'))

function PageFallback() {
  return (
    <div className="flex h-64 items-center justify-center">
      <Spinner size="lg" label="Loading view..." />
    </div>
  )
}

function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-zinc-500 max-w-sm">{description}</p>
    </div>
  )
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<LoginPage />} />

        {/* Protected App Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route
              path="leads/*"
              element={
                <PlaceholderPage
                  title="Leads Module"
                  description="Scheduled for Phase 2: CRUD, search, filters, saved views, and CSV bulk import."
                />
              }
            />
            <Route
              path="pipeline"
              element={
                <PlaceholderPage
                  title="Pipeline & Kanban"
                  description="Scheduled for Phase 3: Dynamic lead stages with drag-and-drop kanban board."
                />
              }
            />
            <Route
              path="followups"
              element={
                <PlaceholderPage
                  title="Follow-ups & Reminders"
                  description="Scheduled for Phase 3: Date-partitioned queues (Today, Overdue, Upcoming)."
                />
              }
            />
            <Route
              path="calls"
              element={
                <PlaceholderPage
                  title="Call Logging & History"
                  description="Scheduled for Phase 4: Click-to-call dialer, call outcomes, and lead call histories."
                />
              }
            />

            {/* Manager and Admin Only Routes */}
            <Route element={<RoleRoute allowedRoles={['Admin', 'Manager']} />}>
              <Route
                path="team"
                element={
                  <PlaceholderPage
                    title="Team & User Management"
                    description="User management, role assignment, and agent lead distribution."
                  />
                }
              />
            </Route>

            {/* Admin Only Routes */}
            <Route element={<RoleRoute allowedRoles={['Admin']} />}>
              <Route
                path="settings"
                element={
                  <PlaceholderPage
                    title="Administrative Settings"
                    description="Customizable pipeline stages, lead sources, and tag management."
                  />
                }
              />
            </Route>
          </Route>
        </Route>

        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
