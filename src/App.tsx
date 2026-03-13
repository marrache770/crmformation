import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import { CandidatProvider } from '@/contexts/CandidatContext'

import { Landing } from '@/pages/Landing'
import { Login } from '@/pages/admin/Login'
import { Inscription } from '@/pages/admin/Inscription'
import { ForgotPassword } from '@/pages/admin/ForgotPassword'
import { ResetPassword } from '@/pages/admin/ResetPassword'
import { AdminLayout } from '@/pages/admin/AdminLayout'
import { Dashboard } from '@/pages/admin/Dashboard'
import { CandidatDetail } from '@/pages/admin/CandidatDetail'
import { ModuleForm } from '@/pages/admin/ModuleForm'

import { CodeEntry } from '@/pages/candidat/CodeEntry'
import { ModulesList } from '@/pages/candidat/ModulesList'
import { ModuleView } from '@/pages/candidat/ModuleView'
import { ErrorBoundary } from '@/components/ErrorBoundary'

const queryClient = new QueryClient()

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex min-h-screen items-center justify-center">Chargement...</div>
  if (!user) return <Navigate to="/admin/login" replace />
  return <>{children}</>
}

function CandidatRoute({ children }: { children: React.ReactNode }) {
  try {
    const stored = localStorage.getItem('formation_candidat')
    if (!stored) return <Navigate to="/candidat" replace />
    const { id } = JSON.parse(stored) as { id?: string }
    if (!id) return <Navigate to="/candidat" replace />
  } catch {
    return <Navigate to="/candidat" replace />
  }
  return <>{children}</>
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/candidat" element={<CodeEntry />} />
      <Route path="/admin/login" element={<Login />} />
      <Route path="/admin/inscription" element={<Inscription />} />
      <Route path="/admin/forgot-password" element={<ForgotPassword />} />
      <Route path="/admin/reset-password" element={<ResetPassword />} />
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="candidat/:id" element={<CandidatDetail />} />
        <Route path="module/:moduleId" element={<ModuleForm />} />
      </Route>
      <Route
        path="/candidat/modules"
        element={
          <CandidatRoute>
            <CandidatProvider>
              <ModulesList />
            </CandidatProvider>
          </CandidatRoute>
        }
      />
      <Route
        path="/candidat/module/:moduleId"
        element={
          <CandidatRoute>
            <CandidatProvider>
              <ModuleView />
            </CandidatProvider>
          </CandidatRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <CandidatProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </CandidatProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
