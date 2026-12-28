const EDIT_WINDOW_MS = 6 * 60 * 60 * 1000 // 6 horas exactas

export function canEditVisita(createdAt: string): boolean {
  const createdMs = new Date(createdAt).getTime()
  if (Number.isNaN(createdMs)) return false
  return Date.now() - createdMs < EDIT_WINDOW_MS
}

export function getRemainingEditTime(createdAt: string): string {
  const createdMs = new Date(createdAt).getTime()
  if (Number.isNaN(createdMs)) return 'Expirado'

  const remainingMs = EDIT_WINDOW_MS - (Date.now() - createdMs)
  if (remainingMs <= 0) return 'Bloqueado (>6h)'

  const totalMinutes = Math.ceil(remainingMs / (60 * 1000))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours > 0) {
    return `${hours}h ${minutes}m restantes`
  }
  return `${minutes}m restantes`
}

export function formatFechaLarga(date: Date = new Date()): string {
  const formatted = new Intl.DateTimeFormat('es-CR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)

  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

export function formatFechaCorta(isoDate: string): string {
  if (!isoDate) return '—'
  const datePart = isoDate.slice(0, 10)
  const [year, month, day] = datePart.split('-').map(Number)
  if (!year || !month || !day) return isoDate

  const date = new Date(year, month - 1, day)
  return new Intl.DateTimeFormat('es-CR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function formatHora12(timeStr?: string | null): string {
  if (!timeStr) return ''
  const [hStr, mStr] = timeStr.split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr

  const suffix = h >= 12 ? 'p. m.' : 'a. m.'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`
}

export function calcularDuracionHoras(horaInicio: string, horaFin: string): number {
  const [h1, m1] = horaInicio.split(':').map(Number)
  const [h2, m2] = horaFin.split(':').map(Number)
  if ([h1, m1, h2, m2].some((n) => Number.isNaN(n))) return 0
  const diffMin = h2 * 60 + m2 - (h1 * 60 + m1)
  if (diffMin <= 0) return 0
  return Math.round((diffMin / 60) * 100) / 100
}

export function formatPeriodoVisita(
  horaInicio?: string | null,
  horaFin?: string | null,
  horas?: number,
): string {
  if (horaInicio && horaFin) {
    return `${formatHora12(horaInicio)} – ${formatHora12(horaFin)}`
  }
  if (typeof horas === 'number') {
    return `${horas} ${horas === 1 ? 'hora' : 'horas'}`
  }
  return '—'
}

export function toLocalISODate(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Devuelve las fechas ISO (YYYY-MM-DD) de lunes a viernes de la semana actual.
 */
export function getCurrentWeekdays(referenceDate: Date = new Date()): string[] {
  const day = referenceDate.getDay() // 0 = domingo, 1 = lunes...
  const diffToMonday = day === 0 ? -6 : 1 - day
  const monday = new Date(referenceDate)
  monday.setHours(12, 0, 0, 0)
  monday.setDate(referenceDate.getDate() + diffToMonday)

  return Array.from({ length: 5 }, (_, index) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + index)
    return toLocalISODate(d)
  })
}

export function isInCurrentMonth(isoDate: string, referenceDate: Date = new Date()): boolean {
  const [year, month] = isoDate.slice(0, 10).split('-').map(Number)
  return year === referenceDate.getFullYear() && month === referenceDate.getMonth() + 1
}
