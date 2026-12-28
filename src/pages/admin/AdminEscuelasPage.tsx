import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Search, AlertCircle, MapPin } from 'lucide-react'
import { AdminLayout } from '../../components/layout/AdminLayout'
import { Modal } from '../../components/ui/Modal'
import { Switch } from '../../components/ui/Switch'
import { useAuth } from '../../hooks/useAuth'

const escuelaSchema = z.object({
  nombre: z.string().trim().min(3, 'Ingrese el nombre oficial de la escuela.'),
  codigo_presupuestario: z.string().trim().max(20).optional(),
  circuito: z.string().trim().max(40).optional(),
  direccion: z.string().trim().max(200).optional(),
})

type EscuelaFormValues = z.infer<typeof escuelaSchema>

export function AdminEscuelasPage() {
  const { escuelas, visitas, addEscuela, toggleEscuelaActiva } = useAuth()
  const [search, setSearch] = useState('')
  const [estadoFiltro, setEstadoFiltro] = useState<'todas' | 'activas' | 'inactivas'>('todas')
  const [modalOpen, setModalOpen] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EscuelaFormValues>({
    resolver: zodResolver(escuelaSchema),
    defaultValues: {
      nombre: '',
      codigo_presupuestario: '',
      circuito: '',
      direccion: '',
    },
  })

  const filteredEscuelas = useMemo(() => {
    const query = search.trim().toLowerCase()
    return escuelas.filter((e) => {
      if (estadoFiltro === 'activas' && !e.activa) return false
      if (estadoFiltro === 'inactivas' && e.activa) return false
      if (!query) return true
      return (
        e.nombre.toLowerCase().includes(query) ||
        (e.codigo_presupuestario ?? '').toLowerCase().includes(query) ||
        (e.circuito ?? '').toLowerCase().includes(query)
      )
    })
  }, [escuelas, search, estadoFiltro])

  const openModal = () => {
    setServerError(null)
    reset({ nombre: '', codigo_presupuestario: '', circuito: '', direccion: '' })
    setModalOpen(true)
  }

  const onSubmit = async (values: EscuelaFormValues) => {
    setServerError(null)
    const res = await addEscuela(values)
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
            <span className="text-gray-800">Escuelas</span>
          </nav>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Escuelas</h1>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#3D7B80] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#32666A]"
        >
          <Plus className="h-4 w-4" />
          Agregar escuela
        </button>
      </div>

      {/* Barra de filtros en una sola línea */}
      <div className="mb-5 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, código o circuito..."
              className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
            />
          </div>

          <select
            value={estadoFiltro}
            onChange={(e) => setEstadoFiltro(e.target.value as 'todas' | 'activas' | 'inactivas')}
            className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
          >
            <option value="todas">Todas</option>
            <option value="activas">Solo activas</option>
            <option value="inactivas">Solo inactivas</option>
          </select>
        </div>
      </div>

      {/* Tabla */}
      <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8]/70 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-3.5">Escuela</th>
                <th className="px-5 py-3.5">Código</th>
                <th className="px-5 py-3.5">Circuito</th>
                <th className="px-5 py-3.5 text-center">Visitas</th>
                <th className="px-5 py-3.5 text-right">Activa / Inactiva</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredEscuelas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-gray-500">
                    No se encontraron escuelas con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredEscuelas.map((escuela) => {
                  const totalVisitas = visitas.filter((v) => v.escuela_id === escuela.id).length
                  return (
                    <tr key={escuela.id} className="transition hover:bg-[#F4F6F8]/50">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-gray-900">{escuela.nombre}</p>
                        {escuela.direccion && (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-gray-500">
                            <MapPin className="h-3 w-3 shrink-0" />
                            {escuela.direccion}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-gray-600">
                        {escuela.codigo_presupuestario ?? '—'}
                      </td>
                      <td className="px-5 py-3.5 text-gray-600">{escuela.circuito ?? '—'}</td>
                      <td className="px-5 py-3.5 text-center font-medium text-gray-800">
                        {totalVisitas}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2.5">
                          <span
                            className={`text-xs font-medium ${
                              escuela.activa ? 'text-emerald-700' : 'text-gray-400'
                            }`}
                          >
                            {escuela.activa ? 'Activa' : 'Inactiva'}
                          </span>
                          <Switch
                            checked={escuela.activa}
                            onChange={() => void toggleEscuelaActiva(escuela.id)}
                            label={`Cambiar estado de ${escuela.nombre}`}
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
          Solo las escuelas marcadas como activas aparecen en el formulario de nuevas visitas.
        </div>
      </div>

      {/* Modal Agregar escuela */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Agregar escuela"
        subtitle="Incorpore un centro educativo al catálogo disponible para visitas."
      >
        {serverError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="esc-nombre" className="mb-1.5 block text-sm font-medium text-gray-700">
              Nombre de la escuela
            </label>
            <input
              id="esc-nombre"
              type="text"
              placeholder="Ej. Escuela Buenaventura Corrales"
              {...register('nombre')}
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
            />
            {errors.nombre && (
              <p className="mt-1 text-xs text-rose-600">{errors.nombre.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="esc-codigo"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Código presupuestario <span className="font-normal text-gray-400">(opc.)</span>
              </label>
              <input
                id="esc-codigo"
                type="text"
                placeholder="Ej. 0615"
                {...register('codigo_presupuestario')}
                className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
              />
            </div>

            <div>
              <label
                htmlFor="esc-circuito"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Circuito <span className="font-normal text-gray-400">(opc.)</span>
              </label>
              <input
                id="esc-circuito"
                type="text"
                placeholder="Ej. Circuito 02"
                {...register('circuito')}
                className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="esc-direccion"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Dirección <span className="font-normal text-gray-400">(opcional)</span>
            </label>
            <input
              id="esc-direccion"
              type="text"
              placeholder="Señas de ubicación"
              {...register('direccion')}
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
            />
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
              Guardar escuela
            </button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  )
}
