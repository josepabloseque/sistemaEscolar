import { useMemo, useState, type ChangeEvent } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Plus,
  Calendar,
  Clock,
  Users,
  Lock,
  Pencil,
  Paperclip,
  UploadCloud,
  Trash2,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { ProfesionalLayout } from '../../components/layout/ProfesionalLayout'
import { Modal } from '../../components/ui/Modal'
import { Badge } from '../../components/ui/Badge'
import { TimeField } from '../../components/ui/TimeField'
import { useAuth } from '../../hooks/useAuth'
import {
  calcularDuracionHoras,
  canEditVisita,
  formatBytes,
  formatFechaCorta,
  formatPeriodoVisita,
  getRemainingEditTime,
  toLocalISODate,
} from '../../lib/dateUtils'
import { prepareAttachment } from '../../lib/imageCompression'
import type { VisitaArchivo, VisitaConRelaciones } from '../../types/database'

const MAX_ADJUNTOS = 5
const MAX_PDF_BYTES = 5 * 1024 * 1024 // 5 MB
const MAX_IMAGE_RAW_BYTES = 15 * 1024 * 1024 // 15 MB antes de comprimir

const visitaSchema = z
  .object({
    fecha_visita: z
      .string()
      .min(1, 'Seleccione la fecha de la visita.')
      .refine((val) => val <= toLocalISODate(), {
        message: 'No puede registrar visitas en fechas futuras.',
      }),
    hora_inicio: z
      .string()
      .min(1, 'Seleccione la hora de inicio.')
      .refine((val) => val >= '06:00' && val <= '18:00', {
        message: 'La hora debe estar entre 6:00 a. m. y 6:00 p. m.',
      }),
    hora_fin: z
      .string()
      .min(1, 'Seleccione la hora de salida.')
      .refine((val) => val >= '06:00' && val <= '18:00', {
        message: 'La hora debe estar entre 6:00 a. m. y 6:00 p. m.',
      }),
    cantidad_ninos: z
      .number({ message: 'Ingrese un número válido.' })
      .int('Debe ser un número entero.')
      .min(0, 'No puede ser negativo.')
      .max(150, 'Máximo 150 niños por visita.'),
    observaciones: z.string().max(1500, 'Máximo 1500 caracteres.').optional(),
  })
  .refine((data) => calcularDuracionHoras(data.hora_inicio, data.hora_fin) > 0, {
    message: 'La hora de salida debe ser posterior a la de inicio.',
    path: ['hora_fin'],
  })
  .refine((data) => calcularDuracionHoras(data.hora_inicio, data.hora_fin) >= 0.25, {
    message: 'La visita debe durar al menos 15 minutos.',
    path: ['hora_fin'],
  })
  .refine((data) => calcularDuracionHoras(data.hora_inicio, data.hora_fin) <= 10, {
    message: 'El período máximo permitido es de 10 horas.',
    path: ['hora_fin'],
  })

type VisitaFormValues = z.infer<typeof visitaSchema>

interface PendingAttachment {
  tempId: string
  file: File
  nombre_archivo: string
  mime_type: string
  tamano_bytes: number
  originalSize: number
  wasCompressed: boolean
}

export function VisitasPage() {
  const { user, visitasConRelaciones, createVisita, updateVisita } = useAuth()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingVisita, setEditingVisita] = useState<VisitaConRelaciones | null>(null)
  const [existingArchivos, setExistingArchivos] = useState<VisitaArchivo[]>([])
  const [removedArchivoIds, setRemovedArchivoIds] = useState<string[]>([])
  const [pendingArchivos, setPendingArchivos] = useState<PendingAttachment[]>([])
  const [compressing, setCompressing] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const misVisitas = useMemo(
    () => visitasConRelaciones.filter((v) => v.profesional_id === user?.id),
    [visitasConRelaciones, user?.id],
  )

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VisitaFormValues>({
    resolver: zodResolver(visitaSchema),
    defaultValues: {
      fecha_visita: toLocalISODate(),
      hora_inicio: '08:00',
      hora_fin: '09:00',
      cantidad_ninos: 0,
      observaciones: '',
    },
  })

  const showToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(null), 3500)
  }

  const openCreateModal = () => {
    setEditingVisita(null)
    setExistingArchivos([])
    setRemovedArchivoIds([])
    setPendingArchivos([])
    setFormError(null)
    reset({
      fecha_visita: toLocalISODate(),
      hora_inicio: '08:00',
      hora_fin: '09:00',
      cantidad_ninos: 0,
      observaciones: '',
    })
    setModalOpen(true)
  }

  const openEditModal = (visita: VisitaConRelaciones) => {
    if (!canEditVisita(visita.created_at)) return
    setEditingVisita(visita)
    setExistingArchivos(visita.archivos)
    setRemovedArchivoIds([])
    setPendingArchivos([])
    setFormError(null)
    reset({
      fecha_visita: visita.fecha_visita,
      hora_inicio: visita.hora_inicio?.slice(0, 5) ?? '08:00',
      hora_fin: visita.hora_fin?.slice(0, 5) ?? '09:00',
      cantidad_ninos: visita.cantidad_ninos,
      observaciones: visita.observaciones ?? '',
    })
    setModalOpen(true)
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    if (!files.length) return

    const totalActual = existingArchivos.length + pendingArchivos.length
    if (totalActual >= MAX_ADJUNTOS) {
      setFormError(`Solo se permiten máximo ${MAX_ADJUNTOS} archivos por visita.`)
      event.target.value = ''
      return
    }

    setCompressing(true)
    setFormError(null)

    try {
      const processed: PendingAttachment[] = []
      const disponibles = MAX_ADJUNTOS - totalActual

      for (const file of files.slice(0, disponibles)) {
        const isImage = file.type.startsWith('image/')
        const isPdf = file.type === 'application/pdf'
        if (!isImage && !isPdf) {
          setFormError('Solo se permiten imágenes (JPG, PNG, WebP) o documentos PDF.')
          continue
        }

        if (isPdf && file.size > MAX_PDF_BYTES) {
          setFormError(`El PDF "${file.name}" supera el límite de 5 MB.`)
          continue
        }

        if (isImage && file.size > MAX_IMAGE_RAW_BYTES) {
          setFormError(`La imagen "${file.name}" supera el límite de 15 MB.`)
          continue
        }

        const result = await prepareAttachment(file)
        processed.push({
          tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file: result.file,
          nombre_archivo: result.file.name,
          mime_type: result.file.type,
          tamano_bytes: result.finalSize,
          originalSize: result.originalSize,
          wasCompressed: result.wasCompressed,
        })
      }

      if (files.length > disponibles) {
        setFormError(`Solo se adjuntaron ${disponibles} archivo(s) (máximo ${MAX_ADJUNTOS} por visita).`)
      }

      setPendingArchivos((prev) => [...prev, ...processed])
    } finally {
      setCompressing(false)
      event.target.value = ''
    }
  }

  const removeExistingArchivo = (id: string) => {
    setExistingArchivos((prev) => prev.filter((a) => a.id !== id))
    setRemovedArchivoIds((prev) => [...prev, id])
  }

  const removePendingArchivo = (tempId: string) => {
    setPendingArchivos((prev) => prev.filter((a) => a.tempId !== tempId))
  }

  const onSubmit = async (values: VisitaFormValues) => {
    setFormError(null)

    // Validar que no se traslape con otra visita del mismo día
    const traslape = misVisitas.find((v) => {
      if (editingVisita && v.id === editingVisita.id) return false
      if (v.fecha_visita !== values.fecha_visita) return false
      if (!v.hora_inicio || !v.hora_fin) return false
      const inicioExistente = v.hora_inicio.slice(0, 5)
      const finExistente = v.hora_fin.slice(0, 5)
      return values.hora_inicio < finExistente && values.hora_fin > inicioExistente
    })

    if (traslape) {
      setFormError(
        `El horario se cruza con otra visita registrada ese día (${formatPeriodoVisita(
          traslape.hora_inicio,
          traslape.hora_fin,
          traslape.horas,
        )}).`,
      )
      return
    }

    const horas = calcularDuracionHoras(values.hora_inicio, values.hora_fin)

    const payload = {
      fecha_visita: values.fecha_visita,
      hora_inicio: values.hora_inicio,
      hora_fin: values.hora_fin,
      horas,
      cantidad_ninos: values.cantidad_ninos,
      observaciones: values.observaciones ?? null,
      archivosNuevos: pendingArchivos.map((a) => ({
        file: a.file,
        nombre_archivo: a.nombre_archivo,
        mime_type: a.mime_type,
        tamano_bytes: a.tamano_bytes,
      })),
      archivosAEliminarIds: removedArchivoIds,
    }

    const res = editingVisita
      ? await updateVisita(editingVisita.id, payload)
      : await createVisita(payload)

    if (res.error) {
      setFormError(res.error)
      return
    }

    setModalOpen(false)
    showToast(
      editingVisita
        ? 'Visita actualizada correctamente.'
        : 'Visita registrada correctamente.',
    )
  }

  return (
    <ProfesionalLayout>
      {/* Toast */}
      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 shadow-sm">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Encabezado y botón primario (en móvil usa FAB flotante) */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
          Mis visitas
        </h1>
        <button
          type="button"
          onClick={openCreateModal}
          className="hidden shrink-0 items-center gap-2 rounded-xl bg-[#3D7B80] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#32666A] sm:inline-flex"
        >
          <Plus className="h-4 w-4" />
          <span>Registrar visita</span>
        </button>
      </div>

      {/* Listado en tarjetas apiladas (Mobile-First) */}
      <div className="space-y-3.5">
        {misVisitas.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white px-6 py-12 text-center shadow-xs">
            <p className="text-sm font-semibold text-gray-800">
              Aún no tiene visitas registradas
            </p>
            <p className="mt-1.5 inline-flex items-center justify-center gap-1 text-xs text-gray-500 sm:hidden">
              <span>Toca el botón de abajo para ingresar tu primer reporte</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-4 w-4 shrink-0 text-[#3D7B80]"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m19.5 8.25-7.5 7.5-7.5-7.5"
                />
              </svg>
            </p>
            <p className="mt-1.5 hidden text-xs text-gray-500 sm:block">
              Usa el botón superior para ingresar tu primer reporte.
            </p>
          </div>
        ) : (
          misVisitas.map((visita) => {
            const editable = canEditVisita(visita.created_at)

            return (
              <article
                key={visita.id}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-xs transition hover:border-gray-300 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-semibold text-gray-900">
                      {visita.escuela?.nombre ?? formatFechaCorta(visita.fecha_visita)}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                      {visita.escuela && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatFechaCorta(visita.fecha_visita)}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatPeriodoVisita(visita.hora_inicio, visita.hora_fin, visita.horas)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {visita.cantidad_ninos} {visita.cantidad_ninos === 1 ? 'niño' : 'niños'}
                      </span>
                    </div>
                  </div>

                  {editable ? (
                    <Badge variant="brand">
                      <Clock className="h-3 w-3" />
                      {getRemainingEditTime(visita.created_at)}
                    </Badge>
                  ) : (
                    <Badge variant="neutral">
                      <Lock className="h-3 w-3" />
                      Bloqueada (&gt;6h)
                    </Badge>
                  )}
                </div>

                {visita.observaciones && (
                  <p className="mt-3 text-sm leading-relaxed text-gray-600">
                    {visita.observaciones}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                    <Paperclip className="h-3.5 w-3.5" />
                    {visita.archivos.length}{' '}
                    {visita.archivos.length === 1 ? 'adjunto' : 'adjuntos'}
                  </span>

                  {editable ? (
                    <button
                      type="button"
                      onClick={() => openEditModal(visita)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D7B80]/30 bg-[#3D7B80]/5 px-3 py-1.5 text-xs font-semibold text-[#2E6266] transition hover:bg-[#3D7B80]/15"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar visita
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                      <Lock className="h-3 w-3" />
                      Edición y archivos bloqueados
                    </span>
                  )}
                </div>
              </article>
            )
          })
        )}
      </div>

      {/* Modal Crear / Editar Visita */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingVisita ? 'Editar visita' : 'Registrar nueva visita'}
        subtitle={
          editingVisita
            ? `Ventana de edición: ${getRemainingEditTime(editingVisita.created_at)}`
            : undefined
        }
      >
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="fecha_visita"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Fecha
            </label>
            <input
              id="fecha_visita"
              type="date"
              max={toLocalISODate()}
              {...register('fecha_visita')}
              className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
            />
            {errors.fecha_visita && (
              <p className="mt-1 text-xs text-rose-600">{errors.fecha_visita.message}</p>
            )}
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-gray-700">Hora de visita</span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="hora_inicio" className="mb-1 block text-xs text-gray-500">
                  Hora de inicio
                </label>
                <Controller
                  name="hora_inicio"
                  control={control}
                  render={({ field }) => (
                    <TimeField
                      id="hora_inicio"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                    />
                  )}
                />
                {errors.hora_inicio && (
                  <p className="mt-1 text-xs text-rose-600">{errors.hora_inicio.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="hora_fin" className="mb-1 block text-xs text-gray-500">
                  Hora de salida
                </label>
                <Controller
                  name="hora_fin"
                  control={control}
                  render={({ field }) => (
                    <TimeField
                      id="hora_fin"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                    />
                  )}
                />
                {errors.hora_fin && (
                  <p className="mt-1 text-xs text-rose-600">{errors.hora_fin.message}</p>
                )}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="cantidad_ninos"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Niños atendidos
            </label>
            <input
              id="cantidad_ninos"
              type="number"
              min={0}
              max={150}
              step={1}
              {...register('cantidad_ninos', { valueAsNumber: true })}
              className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
            />
            {errors.cantidad_ninos && (
              <p className="mt-1 text-xs text-rose-600">{errors.cantidad_ninos.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="observaciones"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Observaciones <span className="font-normal text-gray-400">(opcional)</span>
            </label>
            <textarea
              id="observaciones"
              rows={3}
              placeholder="Describa brevemente la atención realizada o recomendaciones..."
              {...register('observaciones')}
              className="w-full resize-none rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
            />
            {errors.observaciones && (
              <p className="mt-1 text-xs text-rose-600">{errors.observaciones.message}</p>
            )}
          </div>

          {/* Adjuntos con compresión en cliente */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Adjuntos <span className="font-normal text-gray-400">(fotos o PDF, opcional)</span>
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E5E7EB] bg-[#F4F6F8]/60 px-4 py-4 text-center transition hover:border-[#3D7B80]/60 hover:bg-[#3D7B80]/5">
              <UploadCloud className="mb-1.5 h-6 w-6 text-[#3D7B80]" />
              <span className="text-sm font-medium text-gray-700">
                {compressing ? 'Procesando archivos...' : 'Seleccionar fotos o PDFs'}
              </span>
              <input
                type="file"
                accept="image/*,application/pdf"
                multiple
                disabled={compressing}
                onChange={(e) => void handleFileChange(e)}
                className="sr-only"
              />
            </label>

            {/* Archivos existentes (en modo edición < 6h) */}
            {(existingArchivos.length > 0 || pendingArchivos.length > 0) && (
              <ul className="mt-3 space-y-2">
                {existingArchivos.map((arc) => (
                  <li
                    key={arc.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {arc.mime_type.startsWith('image/') ? (
                        <ImageIcon className="h-4 w-4 shrink-0 text-[#3D7B80]" />
                      ) : (
                        <FileText className="h-4 w-4 shrink-0 text-rose-500" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-gray-800">{arc.nombre_archivo}</p>
                        <p className="text-gray-400">{formatBytes(arc.tamano_bytes)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeExistingArchivo(arc.id)}
                      className="rounded-lg p-1 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Eliminar ${arc.nombre_archivo}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}

                {pendingArchivos.map((arc) => (
                  <li
                    key={arc.tempId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#3D7B80]/30 bg-[#3D7B80]/5 px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {arc.mime_type.startsWith('image/') ? (
                        <ImageIcon className="h-4 w-4 shrink-0 text-[#3D7B80]" />
                      ) : (
                        <FileText className="h-4 w-4 shrink-0 text-rose-500" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-gray-800">{arc.nombre_archivo}</p>
                        <p className="text-[#2E6266]">
                          {arc.wasCompressed
                            ? `Optimizado: ${formatBytes(arc.originalSize)} → ${formatBytes(arc.tamano_bytes)}`
                            : formatBytes(arc.tamano_bytes)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePendingArchivo(arc.tempId)}
                      className="rounded-lg p-1 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Quitar ${arc.nombre_archivo}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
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
              disabled={isSubmitting || compressing}
              className="rounded-xl bg-[#3D7B80] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#32666A] disabled:opacity-60"
            >
              {editingVisita ? 'Guardar cambios' : 'Registrar visita'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Botón flotante para móvil */}
      <button
        type="button"
        onClick={openCreateModal}
        aria-label="Registrar visita"
        className="fixed right-5 bottom-6 z-30 inline-flex items-center gap-2 rounded-full bg-[#3D7B80] px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition active:scale-95 hover:bg-[#32666A] sm:hidden"
      >
        <Plus className="h-5 w-5" />
        <span>Registrar visita</span>
      </button>
    </ProfesionalLayout>
  )
}
