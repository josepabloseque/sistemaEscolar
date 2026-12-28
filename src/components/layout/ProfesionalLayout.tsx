import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogoutIcon } from '../ui/LogoutIcon'
import { useAuth } from '../../hooks/useAuth'

export function ProfesionalLayout({ children }: { children: ReactNode }) {
  const { perfil, signOut } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const initials = (perfil?.nombre_completo ?? perfil?.email ?? 'P')
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()

  return (
    <div className="min-h-screen bg-[#F4F6F8]">
      <header className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#3D7B80]/12 text-xs font-bold text-[#2E6266]">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight text-gray-900">
                {perfil?.nombre_completo ?? perfil?.email}
              </p>
              <p className="truncate text-xs text-gray-500">
                {perfil?.profesion ?? 'Profesional'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 hover:text-gray-900"
            aria-label="Cerrar sesión"
          >
            <LogoutIcon className="h-3.5 w-3.5" />
            <span>Salir</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 py-5 pb-24 sm:pb-12">{children}</main>
    </div>
  )
}
