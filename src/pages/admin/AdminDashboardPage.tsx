import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  CalendarCheck2,
  Clock,
  Users,
  ArrowRight,
  School,
  UserCheck,
} from 'lucide-react'
import { AdminLayout } from '../../components/layout/AdminLayout'
import { useAuth } from '../../hooks/useAuth'
import {
  formatFechaCorta,
  formatFechaLarga,
  getCurrentWeekdays,
  isInCurrentMonth,
} from '../../lib/dateUtils'

const DAY_LABELS = ['L', 'M', 'M', 'J', 'V']
const DAY_FULL_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']

export function AdminDashboardPage() {
  const { visitasConRelaciones, escuelas, correos, solicitudes } = useAuth()
  const pendientesCount = solicitudes.filter((s) => s.estado === 'pendiente').length

  const kpis = useMemo(() => {
    const delMes = visitasConRelaciones.filter((v) => isInCurrentMonth(v.fecha_visita))
    return {
      visitasMes: delMes.length,
      totalHoras: delMes.reduce((acc, v) => acc + v.horas, 0),
      ninosAtendidos: delMes.reduce((acc, v) => acc + v.cantidad_ninos, 0),
    }
  }, [visitasConRelaciones])

  const chartData = useMemo(() => {
    const weekdays = getCurrentWeekdays()
    return weekdays.map((isoDate, idx) => ({
      dia: DAY_LABELS[idx],
      nombreDia: DAY_FULL_NAMES[idx],
      fecha: isoDate,
      visitas: visitasConRelaciones.filter((v) => v.fecha_visita === isoDate).length,
    }))
  }, [visitasConRelaciones])

  const recientes = useMemo(
    () => visitasConRelaciones.slice(0, 5),
    [visitasConRelaciones],
  )

  const escuelasActivasCount = escuelas.filter((e) => e.activa).length
  const profesionalesActivosCount = correos.filter(
    (c) => c.rol === 'profesional' && c.activo,
  ).length

  return (
    <AdminLayout>
      {/* Saludo + fecha actual */}
      <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-[#3D7B80]">{formatFechaLarga()}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Buenos días, Directora
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Resumen institucional de visitas escolares y cobertura del equipo profesional.
          </p>
        </div>

        <Link
          to="/admin/visitas"
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#3D7B80] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#32666A]"
        >
          Ver todas las visitas
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {pendientesCount > 0 && (
        <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-[#3D7B80]/30 bg-[#3D7B80]/8 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#3D7B80] text-white">
              <UserCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {pendientesCount}{' '}
                {pendientesCount === 1
                  ? 'solicitud de acceso pendiente'
                  : 'solicitudes de acceso pendientes'}
              </p>
              <p className="text-xs text-gray-600">
                Revise y apruebe o rechace el ingreso de nuevos profesionales.
              </p>
            </div>
          </div>
          <Link
            to="/admin/profesionales"
            className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-[#3D7B80] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#32666A]"
          >
            Revisar en Profesionales
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">Visitas del mes</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3D7B80]/10 text-[#3D7B80]">
              <CalendarCheck2 className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-gray-900">
            {kpis.visitasMes}
          </p>
          <p className="mt-1.5 text-xs text-gray-500">
            {profesionalesActivosCount} profesionales activos · {escuelasActivasCount} escuelas
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">Total de horas</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3D7B80]/10 text-[#3D7B80]">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-gray-900">
            {kpis.totalHoras} h
          </p>
          <p className="mt-1.5 text-xs text-gray-500">
            Acumuladas en atenciones durante el mes actual
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">Niños atendidos</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3D7B80]/10 text-[#3D7B80]">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-gray-900">
            {kpis.ninosAtendidos}
          </p>
          <p className="mt-1.5 text-xs text-gray-500">
            Estudiantes impactados en el período mensual
          </p>
        </div>
      </div>

      {/* Gráfico de barras + Actividad reciente */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Gráfico semanal Recharts */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs lg:col-span-7">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-gray-900">
              Visitas por día de la semana
            </h2>
            <p className="text-xs text-gray-500">
              Distribución de reportes registrados de lunes a viernes (semana actual)
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="dia"
                  tick={{ fill: '#6B7280', fontSize: 13, fontWeight: 600 }}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F4F6F8' }}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E5E7EB',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                    fontSize: '13px',
                  }}
                  formatter={(value) => [`${value ?? 0} visita(s)`, 'Total']}
                  labelFormatter={(_label, payload) => {
                    const item = payload?.[0]?.payload as { nombreDia?: string; fecha?: string } | undefined
                    return item ? `${item.nombreDia} (${formatFechaCorta(item.fecha ?? '')})` : ''
                  }}
                />
                <Bar
                  dataKey="visitas"
                  fill="#3D7B80"
                  radius={[10, 10, 0, 0]}
                  maxBarSize={56}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Últimas visitas */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">Visitas recientes</h2>
            <Link
              to="/admin/visitas"
              className="text-xs font-semibold text-[#3D7B80] hover:underline"
            >
              Ver todas
            </Link>
          </div>

          <div className="divide-y divide-gray-100">
            {recientes.map((v) => (
              <div key={v.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F4F6F8] text-gray-600">
                    <School className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">
                      {v.profesional.nombre_completo ?? v.profesional.email}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {v.escuela?.nombre ?? v.profesional.profesion ?? 'Visita registrada'}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs font-semibold text-gray-800">{v.horas}h · {v.cantidad_ninos} niños</p>
                  <p className="text-[11px] text-gray-400">{formatFechaCorta(v.fecha_visita)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AdminLayout>
  )
}
