import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Mail, Lock, User, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { PROFESIONES_CATALOGO } from '../../lib/constants'

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'El correo electrónico es obligatorio.')
    .email('Ingrese un correo electrónico válido.'),
  password: z.string().min(1, 'Ingrese su contraseña.'),
})

const signupSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'El correo electrónico es obligatorio.')
    .email('Ingrese un correo electrónico válido.'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.'),
})

const requestSchema = z.object({
  nombre_solicitante: z
    .string()
    .trim()
    .min(3, 'Ingrese su nombre completo.'),
  email: z
    .string()
    .trim()
    .min(1, 'El correo electrónico es obligatorio.')
    .email('Ingrese un correo electrónico válido.'),
  profesion: z.string().min(1, 'Seleccione su profesión.'),
})

type AuthFormValues = z.infer<typeof signupSchema>
type RequestFormValues = z.infer<typeof requestSchema>

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup' | 'request'>('login')
  const [serverError, setServerError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const { user, perfil, isActivo, signIn, signUp, requestAccess } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!user || !perfil || !isActivo) return
    if (perfil.rol === 'admin') {
      navigate('/admin', { replace: true })
    } else if (!perfil.perfil_completo) {
      navigate('/completar-perfil', { replace: true })
    } else {
      navigate('/visitas', { replace: true })
    }
  }, [user, perfil, isActivo, navigate])

  const authForm = useForm<AuthFormValues>({
    resolver: zodResolver(mode === 'login' ? loginSchema : signupSchema),
    defaultValues: { email: '', password: '' },
  })

  const requestForm = useForm<RequestFormValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: { nombre_solicitante: '', email: '', profesion: '' },
  })

  const switchMode = (nextMode: 'login' | 'signup' | 'request') => {
    setMode(nextMode)
    setServerError(null)
    setSuccessMsg(null)
    authForm.reset()
    requestForm.reset()
  }

  const onSubmitAuth = async (values: AuthFormValues) => {
    setServerError(null)
    setSuccessMsg(null)
    setSubmitting(true)

    try {
      if (mode === 'login') {
        const res = await signIn(values.email, values.password)
        if (res.error) {
          setServerError(res.error)
          return
        }
      } else {
        const res = await signUp(values.email, values.password)
        if (res.error) {
          setServerError(res.error)
          return
        }
        if (res.needsEmailVerification && res.message) {
          setSuccessMsg(res.message)
          authForm.reset()
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  const onSubmitRequest = async (values: RequestFormValues) => {
    setServerError(null)
    setSuccessMsg(null)
    setSubmitting(true)

    try {
      const res = await requestAccess(values)
      if (res.error) {
        setServerError(res.error)
        return
      }
      if (res.message) {
        setSuccessMsg(res.message)
        requestForm.reset()
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-start bg-[#F4F6F8] px-4 pt-10 pb-10 sm:justify-center sm:py-10">
      <div className="w-full max-w-md">
        <div className="mb-7 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Gestión de Visitas Escolares
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Plataforma de gestión para equipos interdisciplinarios escolares
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6 grid grid-cols-3 rounded-xl bg-[#F4F6F8] p-1 text-[13px] sm:text-sm">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`whitespace-nowrap rounded-lg px-1 py-2.5 font-medium transition ${
                mode === 'login'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`whitespace-nowrap rounded-lg px-1 py-2.5 font-medium transition ${
                mode === 'signup'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              Crear cuenta
            </button>
            <button
              type="button"
              onClick={() => switchMode('request')}
              className={`whitespace-nowrap rounded-lg px-1 py-2.5 font-medium transition ${
                mode === 'request'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              Solicitar acceso
            </button>
          </div>

          <div className="min-h-[380px]">

          {serverError && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {mode === 'request' ? (
            <form onSubmit={requestForm.handleSubmit(onSubmitRequest)} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="req-nombre"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Nombre completo
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="req-nombre"
                    type="text"
                    {...requestForm.register('nombre_solicitante')}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-3.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
                  />
                </div>
                {requestForm.formState.errors.nombre_solicitante && (
                  <p className="mt-1.5 text-xs text-rose-600">
                    {requestForm.formState.errors.nombre_solicitante.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="req-email"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="req-email"
                    type="email"
                    {...requestForm.register('email')}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-3.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
                  />
                </div>
                {requestForm.formState.errors.email && (
                  <p className="mt-1.5 text-xs text-rose-600">
                    {requestForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="req-profesion"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Profesión
                </label>
                <select
                  id="req-profesion"
                  {...requestForm.register('profesion')}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
                >
                  <option value="">Seleccione una profesión</option>
                  {PROFESIONES_CATALOGO.map((prof) => (
                    <option key={prof} value={prof}>
                      {prof}
                    </option>
                  ))}
                </select>
                {requestForm.formState.errors.profesion && (
                  <p className="mt-1.5 text-xs text-rose-600">
                    {requestForm.formState.errors.profesion.message}
                  </p>
                )}
              </div>

              <p className="rounded-xl bg-[#F4F6F8] px-3 py-2.5 text-xs text-gray-600">
                La Directora revisará su solicitud. Una vez aprobada, podrá crear su contraseña en
                la pestaña <strong>Crear cuenta</strong>.
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#3D7B80] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#32666A] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/40 disabled:opacity-60"
              >
                {submitting ? 'Enviando solicitud...' : 'Enviar solicitud de acceso'}
              </button>
            </form>
          ) : (
            <form onSubmit={authForm.handleSubmit(onSubmitAuth)} className="space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    {...authForm.register('email')}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-3.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
                  />
                </div>
                {authForm.formState.errors.email && (
                  <p className="mt-1.5 text-xs text-rose-600">
                    {authForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="password"
                    type="password"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    {...authForm.register('password')}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-3.5 text-sm text-gray-900 focus:border-[#3D7B80] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/20"
                  />
                </div>
                {authForm.formState.errors.password && (
                  <p className="mt-1.5 text-xs text-rose-600">
                    {authForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              {mode === 'signup' && (
                <p className="rounded-xl bg-[#F4F6F8] px-3 py-2.5 text-xs text-gray-600">
                  Solo pueden registrarse correos aprobados previamente por la Directora. Si aún no
                  tiene permiso, use <strong>Solicitar acceso</strong>.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#3D7B80] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#32666A] focus:outline-none focus:ring-2 focus:ring-[#3D7B80]/40 disabled:opacity-60"
              >
                {submitting
                  ? 'Procesando...'
                  : mode === 'login'
                    ? 'Ingresar al sistema'
                    : 'Crear cuenta'}
              </button>
            </form>
          )}
          </div>
        </div>
      </div>
    </div>
  )
}
