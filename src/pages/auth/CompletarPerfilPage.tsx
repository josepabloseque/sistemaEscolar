import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { UserCheck, AlertCircle } from 'lucide-react'
import { LogoutIcon } from '../../components/ui/LogoutIcon'
import { useAuth } from '../../hooks/useAuth'
import { PROFESIONES_CATALOGO } from '../../lib/constants'

const perfilSchema = z.object({
  nombre_completo: z
    .string()
    .trim()
    .min(5, 'Ingrese su nombre y apellidos completos.'),
  fecha_nacimiento: z
    .string()
    .min(1, 'Seleccione su fecha de nacimiento.'),
  profesion: z
    .string()
    .min(1, 'Seleccione su profesión.'),
  cedula: z
    .string()
    .trim()
    .min(8, 'Ingrese un número de cédula válido (mínimo 8 caracteres).')
    .max(20, 'La cédula excede la longitud permitida.'),
})

type PerfilFormValues = z.infer<typeof perfilSchema>

export function CompletarPerfilPage() {
  const { user, perfil, completeProfile, signOut } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PerfilFormValues>({
    resolver: zodResolver(perfilSchema),
    defaultValues: {
      nombre_completo: perfil?.nombre_completo ?? '',
      fecha_nacimiento: perfil?.fecha_nacimiento ?? '',
      profesion: perfil?.profesion ?? '',
      cedula: perfil?.cedula ?? '',
    },
  })

  const onSubmit = async (values: PerfilFormValues) => {
    setError(null)
    setSaving(true)
    try {
      const res = await completeProfile(values)
      if (res.error) {
        setError(res.error)
        return
      }
      navigate(perfil?.rol === 'admin' ? '/admin' : '/visitas', { replace: true })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F6F8] px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-900">Visitas Escolares</p>
            <p className="text-xs text-gray-500">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              void signOut()
              navigate('/login')
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50"
          >
            <LogoutIcon className="h-3.5 w-3.5" />
            Salir
          </button>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#3D7B80]/10 text-[#3D7B80]">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Complete su perfil</h1>
              <p className="mt-1 text-sm text-gray-500">
                Antes de registrar visitas escolares debe completar sus datos personales por única
                vez. No podrá editarlos desde el formulario de visitas.
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="nombre_completo"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Nombre completo
              </label>
              <input
                id="nombre_completo"
                type="text"
                placeholder="Ej. Sofía Alejandra Rojas Chacón"
                {...register('nombre_completo')}
                className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
              />
              {errors.nombre_completo && (
                <p className="mt-1 text-xs text-rose-600">{errors.nombre_completo.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="fecha_nacimiento"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Fecha de nacimiento
                </label>
                <input
                  id="fecha_nacimiento"
                  type="date"
                  {...register('fecha_nacimiento')}
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
                />
                {errors.fecha_nacimiento && (
                  <p className="mt-1 text-xs text-rose-600">{errors.fecha_nacimiento.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="cedula"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Cédula
                </label>
                <input
                  id="cedula"
                  type="text"
                  placeholder="1-1234-5678"
                  {...register('cedula')}
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
                />
                {errors.cedula && (
                  <p className="mt-1 text-xs text-rose-600">{errors.cedula.message}</p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="profesion"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Profesión / Especialidad
              </label>
              <select
                id="profesion"
                {...register('profesion')}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
              >
                <option value="">Seleccione una profesión</option>
                {PROFESIONES_CATALOGO.map((prof) => (
                  <option key={prof} value={prof}>
                    {prof}
                  </option>
                ))}
              </select>
              {errors.profesion && (
                <p className="mt-1 text-xs text-rose-600">{errors.profesion.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-2 w-full rounded-xl bg-[#3D7B80] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#32666A] disabled:opacity-60"
            >
              {saving ? 'Guardando perfil...' : 'Guardar y continuar'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
