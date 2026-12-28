import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '../components/auth/ProtectedRoute'
import { LoginPage } from '../pages/auth/LoginPage'
import { CompletarPerfilPage } from '../pages/auth/CompletarPerfilPage'
import { VisitasPage } from '../pages/profesional/VisitasPage'
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage'
import { AdminVisitasPage } from '../pages/admin/AdminVisitasPage'
import { AdminProfesionalesPage } from '../pages/admin/AdminProfesionalesPage'
import { AdminEscuelasPage } from '../pages/admin/AdminEscuelasPage'
import { useAuth } from '../hooks/useAuth'

function RootRedirect() {
  const { user, perfil, loading } = useAuth()
  if (loading) return null
  if (!user || !perfil) return <Navigate to="/login" replace />
  if (perfil.rol === 'admin') return <Navigate to="/admin" replace />
  if (!perfil.perfil_completo) return <Navigate to="/completar-perfil" replace />
  return <Navigate to="/visitas" replace />
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/completar-perfil"
          element={
            <ProtectedRoute allowIncompleteProfile>
              <CompletarPerfilPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/visitas"
          element={
            <ProtectedRoute requiredRole="profesional">
              <VisitasPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/visitas"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminVisitasPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/profesionales"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminProfesionalesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/escuelas"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminEscuelasPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </BrowserRouter>
  )
}
