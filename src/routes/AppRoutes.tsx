import { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Spinner } from '@/components/ui/spinner'
import ProtectedRoute from './ProtectedRoute'
import RoleRoute from './RoleRoute'
import AppLayout from '@/layouts/AppLayout'

// Lazy loaded feature pages
const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'))
const DashboardPage = lazy(() => import('@/features/reports/pages/DashboardPage'))
const LeadsListPage = lazy(() => import('@/features/leads/pages/LeadsListPage'))
const LeadDetailPage = lazy(() => import('@/features/leads/pages/LeadDetailPage'))
const PipelinePage = lazy(() => import('@/features/leads/pages/PipelinePage'))
const FollowupsPage = lazy(() => import('@/features/leads/pages/FollowupsPage'))
const TeamPage = lazy(() => import('@/features/team/pages/TeamPage'))
const SettingsPage = lazy(() => import('@/features/settings/pages/SettingsPage'))
const DocumentDetailPage = lazy(() => import('@/features/documents/pages/DocumentDetailPage'))
const DocumentPrintPage = lazy(() => import('@/features/documents/pages/DocumentPrintPage'))

function PageFallback() {
  return (
    <div className="flex h-64 items-center justify-center">
      <Spinner size="lg" label="Loading view..." />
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
          <Route path="/documents/:docId/print" element={<DocumentPrintPage />} />

          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="leads" element={<LeadsListPage />} />
            <Route path="leads/:id" element={<LeadDetailPage />} />
            <Route path="documents/:docId" element={<DocumentDetailPage />} />
            <Route path="pipeline" element={<PipelinePage />} />
            <Route path="followups" element={<FollowupsPage />} />

            {/* Manager and Admin Only Routes */}
            <Route element={<RoleRoute allowedRoles={['Admin', 'Manager']} />}>
              <Route path="team" element={<TeamPage />} />
            </Route>

            {/* Admin Only Routes */}
            <Route element={<RoleRoute allowedRoles={['Admin']} />}>
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>
        </Route>

        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
