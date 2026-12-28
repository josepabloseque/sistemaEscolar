import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Search, AlertCircle, Mail, Check, X, Clock } from 'lucide-react'
import { AdminLayout } from '../../components/layout/AdminLayout'
import { Modal } from '../../components/ui/Modal'
import { Switch } from '../../components/ui/Switch'
import { Badge } from '../../components/ui/Badge'
import { useAuth } from '../../hooks/useAuth'
import { formatFechaCorta } from '../../lib/dateUtils'

const agregarProfesionalSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'El correo electrónico es obligatorio.')
    .email('Ingrese un correo válido.'),
})

type AgregarProfesionalValues = z.infer<typeof agregarProfesionalSchema>

export function AdminProfesionalesPage() {
  const {
    correos,
    solicitudes,
    perfiles,
    addCorreoAutorizado,
    toggleCorreoActivo,
    approveSolicitud,
    rejectSolicitud,
    user,
  } = useAuth()
  const [search, setSearch] = useState('')
  const [estadoFiltro, setEstadoFiltro] = useState<'todos' | 'activos' | 'inactivos'>('todos')
  const [modalOpen, setModalOpen] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [processingId, setProcessingId] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AgregarProfesionalValues>({
    resolver: zodResolver(agregarProfesionalSchema),
    defaultValues: { email: '' },
  })

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase()
    return correos
      .filter((c) => c.rol === 'profesional')
      .map((c) => ({
        ...c,
        perfil: perfiles.find((p) => p.email.toLowerCase() === c.email.toLowerCase()) ?? null,
      }))
      .filter((item) => {
        if (estadoFiltro === 'activos' && !item.activo) return false
        if (estadoFiltro === 'inactivos' && item.activo) return false
        if (!query) return true
        const nombre = (item.perfil?.nombre_completo ?? '').toLowerCase()
        const profesion = (item.perfil?.profesion ?? '').toLowerCase()
        return (
          item.email.toLowerCase().includes(query) ||
          nombre.includes(query) ||
          profesion.includes(query)
        )
      })
  }, [correos, perfiles, search, estadoFiltro])

  const solicitudesPendientes = useMemo(
    () => solicitudes.filter((s) => s.estado === 'pendiente'),
    [solicitudes],
  )

  const handleApprove = async (id: string) => {
    setProcessingId(id)
    await approveSolicitud(id)
    setProcessingId(null)
  }

  const handleReject = async (id: string) => {
    setProcessingId(id)
    await rejectSolicitud(id)
    setProcessingId(null)
  }

  const openModal = () => {
    setServerError(null)
    reset({ email: '' })
    setModalOpen(true)
  }

  const onSubmit = async (values: AgregarProfesionalValues) => {
    setServerError(null)
    const res = await addCorreoAutorizado(values.email)
    if (res.error) {
      setServerError(res.error)
      return
    }
    setModalOpen(false)
  }

  return (
    <AdminLayout>
      {/* Encabezado estilo tabla */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <nav className="mb-1 text-xs font-medium text-gray-500" aria-label="Breadcrumb">
            <Link to="/admin" className="hover:text-[#3D7B80]">
              Inicio
            </Link>
            <span className="mx-1.5 text-gray-300">/</span>
            <span className="text-gray-800">Profesionales</span>
          </nav>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Profesionales</h1>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#3D7B80] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#32666A]"
        >
          <Plus className="h-4 w-4" />
          Agregar profesional
        </button>
      </div>

      {/* Solicitudes pendientes de aprobación */}
      <section className="mb-5 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#3D7B80]" />
            <h2 className="text-sm font-semibold text-gray-900">
              Solicitudes pendientes de aprobación
            </h2>
          </div>
          <Badge variant={solicitudesPendientes.length > 0 ? 'brand' : 'neutral'}>
            {solicitudesPendientes.length} pendiente(s)
          </Badge>
        </div>

        {solicitudesPendientes.length === 0 ? (
          <p className="text-xs text-gray-500">
            No hay solicitudes pendientes en este momento. Cuando alguien solicite acceso desde el
            Login aparecerá aquí para aprobar o rechazar.
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {solicitudesPendientes.map((sol) => (
              <div
                key={sol.id}
                className="flex flex-col justify-between gap-3 py-3 first:pt-1 last:pb-0 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">{sol.nombre_solicitante}</p>
                  <p className="text-xs text-gray-500">
                    {sol.email}
                    {sol.profesion ? ` · ${sol.profesion}` : ''} · Solicitado el{' '}
                    {formatFechaCorta(sol.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={processingId === sol.id}
                    onClick={() => void handleReject(sol.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    Rechazar
                  </button>
                  <button
                    type="button"
                    disabled={processingId === sol.id}
                    onClick={() => void handleApprove(sol.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#3D7B80] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#32666A] disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Aprobar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Barra de filtros en una sola línea */}
      <div className="mb-5 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, correo o profesión..."
              className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
            />
          </div>

          <select
            value={estadoFiltro}
            onChange={(e) => setEstadoFiltro(e.target.value as 'todos' | 'activos' | 'inactivos')}
            className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
          >
            <option value="todos">Todos los estados</option>
            <option value="activos">Solo activos</option>
            <option value="inactivos">Solo inactivos</option>
          </select>
        </div>
      </div>

      {/* Tabla */}
      <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8]/70 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-3.5">Profesional / Correo autorizado</th>
                <th className="px-5 py-3.5">Rol</th>
                <th className="px-5 py-3.5">Estado de perfil</th>
                <th className="px-5 py-3.5">Alta</th>
                <th className="px-5 py-3.5 text-right">Activo / Inactivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-gray-500">
                    No se encontraron correos autorizados con el filtro actual.
                  </td>
                </tr>
              ) : (
                rows.map((item) => {
                  const isSelf = user?.email.toLowerCase() === item.email.toLowerCase()
                  return (
                    <tr key={item.id} className="transition hover:bg-[#F4F6F8]/50">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-gray-900">
                          {item.perfil?.nombre_completo ?? 'Pendiente de registro'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {item.email}
                          {item.perfil?.profesion ? ` · ${item.perfil.profesion}` : ''}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={item.rol === 'admin' ? 'brand' : 'neutral'}>
                          {item.rol === 'admin' ? 'Directora (Admin)' : 'Profesional'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        {item.perfil?.perfil_completo ? (
                          <Badge variant="success">Perfil completo</Badge>
                        ) : (
                          <Badge variant="warning">Pendiente</Badge>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-gray-500">
                        {formatFechaCorta(item.created_at)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2.5">
                          <span
                            className={`text-xs font-medium ${
                              item.activo ? 'text-emerald-700' : 'text-gray-400'
                            }`}
                          >
                            {item.activo ? 'Activo' : 'Inactivo'}
                          </span>
                          <Switch
                            checked={item.activo}
                            onChange={() => void toggleCorreoActivo(item.id)}
                            disabled={isSelf}
                            label={`Cambiar estado de ${item.email}`}
                          />
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-[#E5E7EB] bg-[#F4F6F8]/40 px-5 py-3 text-xs text-gray-500">
          Al desactivar un correo, la persona pierde acceso de inmediato sin eliminar sus visitas
          históricas.
        </div>
      </div>

      {/* Modal Agregar profesional */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Agregar correo autorizado"
        subtitle="Autorice un correo electrónico con rol de Profesional para permitir su registro."
      >
        {serverError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="prof-email" className="mb-1.5 block text-sm font-medium text-gray-700">
              Correo electrónico
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="prof-email"
                type="email"
                placeholder="profesional@ejemplo.com"
                {...register('email')}
                className="w-full rounded-xl border border-[#E5E7EB] py-2.5 pl-10 pr-3.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-[#3D7B80] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#32666A] disabled:opacity-60"
            >
              Autorizar correo
            </button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  )
}
