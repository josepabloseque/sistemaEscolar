import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { LogoutIcon } from '../ui/LogoutIcon'
import { useAuth } from '../../hooks/useAuth'
import type { RolUsuario } from '../../types/database'

interface ProtectedRouteProps {
  children: ReactNode
  requiredRole?: RolUsuario
  allowIncompleteProfile?: boolean
}

export function ProtectedRoute({
  children,
  requiredRole,
  allowIncompleteProfile = false,
}: ProtectedRouteProps) {
  const { user, perfil, isActivo, loading, signOut } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6F8]">
        <div className="flex flex-col items-center gap-3 text-gray-600">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#3D7B80] border-t-transparent" />
          <p className="text-sm font-medium">Verificando sesión...</p>
        </div>
      </div>
    )
  }

  if (!user || !perfil) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!isActivo) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6F8] p-4">
        <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold text-gray-900">Acceso desactivado</h1>
          <p className="mt-2 text-sm text-gray-600">
            El correo <span className="font-medium text-gray-900">{user.email}</span> ha sido
            desactivado por la Dirección. Sus registros históricos permanecen resguardados.
          </p>
          <button
            type="button"
            onClick={() => void signOut()}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F2421] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-black"
          >
            <LogoutIcon className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      </div>
    )
  }

  if (perfil.rol === 'profesional' && !perfil.perfil_completo && !allowIncompleteProfile) {
    return <Navigate to="/completar-perfil" replace />
  }

  if ((perfil.rol === 'admin' || perfil.perfil_completo) && allowIncompleteProfile) {
    return <Navigate to={perfil.rol === 'admin' ? '/admin' : '/visitas'} replace />
  }

  if (requiredRole && perfil.rol !== requiredRole) {
    return <Navigate to={perfil.rol === 'admin' ? '/admin' : '/visitas'} replace />
  }

  return <>{children}</>
}
