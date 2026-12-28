import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  Eye,
  Paperclip,
  Download,
  FileText,
  Image as ImageIcon,
  Calendar,
  Clock,
  Users,
  X,
  RotateCcw,
  ExternalLink,
} from 'lucide-react'
import { AdminLayout } from '../../components/layout/AdminLayout'
import { Modal } from '../../components/ui/Modal'
import { Badge } from '../../components/ui/Badge'
import { useAuth } from '../../hooks/useAuth'
import { supabase } from '../../lib/supabase'
import { formatBytes, formatFechaCorta, formatPeriodoVisita } from '../../lib/dateUtils'
import type { VisitaArchivo, VisitaConRelaciones } from '../../types/database'

export function AdminVisitasPage() {
  const { visitasConRelaciones } = useAuth()

  const [searchNombre, setSearchNombre] = useState('')
  const [fechaDesde, setFechaDesde] = useState('')
  const [fechaHasta, setFechaHasta] = useState('')
  const [selectedVisita, setSelectedVisita] = useState<VisitaConRelaciones | null>(null)
  const [presignedNotice, setPresignedNotice] = useState<string | null>(null)

  const visitasFiltradas = useMemo(() => {
    const query = searchNombre.trim().toLowerCase()
    return visitasConRelaciones.filter((v) => {
      const nombreProf = (v.profesional.nombre_completo ?? v.profesional.email).toLowerCase()
      const profesion = (v.profesional.profesion ?? '').toLowerCase()
      if (query && !nombreProf.includes(query) && !profesion.includes(query)) return false
      if (fechaDesde && v.fecha_visita < fechaDesde) return false
      if (fechaHasta && v.fecha_visita > fechaHasta) return false
      return true
    })
  }, [visitasConRelaciones, searchNombre, fechaDesde, fechaHasta])

  const hasFilters = Boolean(searchNombre || fechaDesde || fechaHasta)

  const clearFilters = () => {
    setSearchNombre('')
    setFechaDesde('')
    setFechaHasta('')
  }

  const handleOpenPresigned = async (archivo: VisitaArchivo) => {
    setPresignedNotice(null)
    const { data, error } = await supabase.functions.invoke('r2-presign', {
      body: { action: 'download', r2_key: archivo.r2_key },
    })

    if (error || !data?.url) {
      setPresignedNotice(
        'No se pudo obtener la URL temporal. Verifique que la Edge Function "r2-presign" esté desplegada.',
      )
      return
    }

    window.open(data.url as string, '_blank', 'noopener,noreferrer')
  }

  const handleExportCsv = () => {
    const header = ['Fecha', 'Profesional', 'Profesión', 'Escuela', 'Horas', 'Niños', 'Observaciones']
    const rows = visitasFiltradas.map((v) => [
      v.fecha_visita,
      v.profesional.nombre_completo ?? v.profesional.email,
      v.profesional.profesion ?? '',
      v.escuela?.nombre ?? '',
      String(v.horas),
      String(v.cantidad_ninos),
      `"${(v.observaciones ?? '').replace(/"/g, '""')}"`,
    ])
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'reporte-visitas-escolares.csv'
    link.click()
    URL.revokeObjectURL(url)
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
            <span className="text-gray-800">Visitas</span>
          </nav>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Visitas</h1>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#3D7B80] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#32666A]"
        >
          <Download className="h-4 w-4" />
          Exportar CSV
        </button>
      </div>

      {/* Barra de filtros en una sola línea */}
      <div className="mb-5 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchNombre}
              onChange={(e) => setSearchNombre(e.target.value)}
              placeholder="Buscar por nombre del profesional o especialidad..."
              className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-2 text-xs font-medium text-gray-500">
              Desde
              <input
                type="date"
                value={fechaDesde}
                onChange={(e) => setFechaDesde(e.target.value)}
                className="rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
              />
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-gray-500">
              Hasta
              <input
                type="date"
                value={fechaHasta}
                onChange={(e) => setFechaHasta(e.target.value)}
                className="rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
              />
            </label>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E5E7EB] px-3 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Limpiar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F4F6F8]/70 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-3.5">Profesional</th>
                <th className="px-5 py-3.5">Escuela</th>
                <th className="px-5 py-3.5">Fecha</th>
                <th className="px-5 py-3.5">Horario</th>
                <th className="px-5 py-3.5 text-center">Niños</th>
                <th className="px-5 py-3.5 text-center">Adjuntos</th>
                <th className="px-5 py-3.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visitasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-gray-500">
                    No se encontraron visitas con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                visitasFiltradas.map((v) => (
                  <tr key={v.id} className="transition hover:bg-[#F4F6F8]/50">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-gray-900">
                        {v.profesional.nombre_completo ?? v.profesional.email}
                      </p>
                      <p className="text-xs text-gray-500">
                        {v.profesional.profesion ?? 'Sin profesión'}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-gray-800">{v.escuela?.nombre ?? '—'}</p>
                      {v.escuela && !v.escuela.activa && (
                        <Badge variant="neutral" className="mt-1">
                          Histórica (inactiva)
                        </Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-gray-700">
                      {formatFechaCorta(v.fecha_visita)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-gray-900">
                      <span className="font-medium">
                        {formatPeriodoVisita(v.hora_inicio, v.hora_fin, v.horas)}
                      </span>
                      {v.hora_inicio && v.hora_fin && (
                        <span className="ml-1.5 text-xs text-gray-400">({v.horas}h)</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-center font-medium text-gray-900">
                      {v.cantidad_ninos}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      {v.archivos.length > 0 ? (
                        <Badge variant="brand">
                          <Paperclip className="h-3 w-3" />
                          {v.archivos.length}
                        </Badge>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setPresignedNotice(null)
                          setSelectedVisita(v)
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-[#3D7B80] hover:text-[#3D7B80]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ver detalle
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-[#E5E7EB] bg-[#F4F6F8]/40 px-5 py-3 text-xs text-gray-500">
          <span>
            Mostrando <strong className="text-gray-700">{visitasFiltradas.length}</strong> de{' '}
            {visitasConRelaciones.length} visitas registradas
          </span>
        </div>
      </div>

      {/* Modal de detalle de visita */}
      <Modal
        open={Boolean(selectedVisita)}
        onClose={() => setSelectedVisita(null)}
        title="Detalle de la visita"
        subtitle={
          selectedVisita?.escuela?.nombre ??
          (selectedVisita ? formatFechaCorta(selectedVisita.fecha_visita) : undefined)
        }
        maxWidthClass="max-w-xl"
      >
        {selectedVisita && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E7EB] bg-[#F4F6F8]/60 p-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                  Profesional
                </p>
                <p className="mt-0.5 text-sm font-medium text-gray-900">
                  {selectedVisita.profesional.nombre_completo ?? selectedVisita.profesional.email}
                </p>
                <p className="text-xs text-gray-500">{selectedVisita.profesional.profesion}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                  Correo / Cédula
                </p>
                <p className="mt-0.5 text-sm text-gray-800">{selectedVisita.profesional.email}</p>
                <p className="text-xs text-gray-500">
                  Cédula: {selectedVisita.profesional.cedula ?? '—'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#E5E7EB] p-3">
                <p className="inline-flex items-center gap-1 text-xs text-gray-500">
                  <Calendar className="h-3.5 w-3.5" />
                  Fecha
                </p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {formatFechaCorta(selectedVisita.fecha_visita)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] p-3">
                <p className="inline-flex items-center gap-1 text-xs text-gray-500">
                  <Clock className="h-3.5 w-3.5" />
                  Horario
                </p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {formatPeriodoVisita(
                    selectedVisita.hora_inicio,
                    selectedVisita.hora_fin,
                    selectedVisita.horas,
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] p-3">
                <p className="inline-flex items-center gap-1 text-xs text-gray-500">
                  <Users className="h-3.5 w-3.5" />
                  Niños
                </p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {selectedVisita.cantidad_ninos}
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                Observaciones
              </h3>
              <p className="rounded-xl border border-[#E5E7EB] bg-white p-3.5 text-sm leading-relaxed text-gray-700">
                {selectedVisita.observaciones || 'Sin observaciones registradas.'}
              </p>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                Archivos adjuntos ({selectedVisita.archivos.length})
              </h3>

              {presignedNotice && (
                <div className="mb-3 flex items-start justify-between gap-2 rounded-xl border border-[#3D7B80]/30 bg-[#3D7B80]/10 px-3 py-2.5 text-xs text-[#235154]">
                  <span>{presignedNotice}</span>
                  <button
                    type="button"
                    onClick={() => setPresignedNotice(null)}
                    className="shrink-0 text-[#235154]"
                    aria-label="Cerrar aviso"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {selectedVisita.archivos.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#E5E7EB] px-4 py-5 text-center text-xs text-gray-500">
                  Esta visita no tiene archivos adjuntos.
                </p>
              ) : (
                <ul className="space-y-2">
                  {selectedVisita.archivos.map((arc) => (
                    <li
                      key={arc.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {arc.mime_type.startsWith('image/') ? (
                          <ImageIcon className="h-4 w-4 shrink-0 text-[#3D7B80]" />
                        ) : (
                          <FileText className="h-4 w-4 shrink-0 text-rose-500" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-gray-800">
                            {arc.nombre_archivo}
                          </p>
                          <p className="text-xs text-gray-400">
                            {formatBytes(arc.tamano_bytes)} · Cloudflare R2 privado
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenPresigned(arc)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#3D7B80]/10 px-3 py-1.5 text-xs font-semibold text-[#2E6266] transition hover:bg-[#3D7B80]/20"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Ver / Descargar
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  )
}
