import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from '../lib/supabase'
import type {
  CorreoAutorizado,
  Escuela,
  Perfil,
  SolicitudAcceso,
  Visita,
  VisitaArchivo,
  VisitaConRelaciones,
} from '../types/database'

interface AuthResult {
  error?: string
  message?: string
  needsEmailVerification?: boolean
}

interface CompleteProfileInput {
  nombre_completo: string
  fecha_nacimiento: string
  profesion: string
  cedula: string
}

export interface NewAttachmentFile {
  file: File
  nombre_archivo: string
  mime_type: string
  tamano_bytes: number
}

interface SaveVisitaInput {
  fecha_visita: string
  hora_inicio: string
  hora_fin: string
  horas: number
  cantidad_ninos: number
  observaciones: string | null
  archivosNuevos?: NewAttachmentFile[]
  archivosAEliminarIds?: string[]
}

interface AddEscuelaInput {
  nombre: string
  codigo_presupuestario?: string
  circuito?: string
  direccion?: string
}

interface RequestAccessInput {
  email: string
  nombre_solicitante: string
  profesion: string
}

interface AuthContextValue {
  user: { id: string; email: string } | null
  perfil: Perfil | null
  isActivo: boolean
  loading: boolean
  dataLoading: boolean

  correos: CorreoAutorizado[]
  solicitudes: SolicitudAcceso[]
  perfiles: Perfil[]
  escuelas: Escuela[]
  visitas: Visita[]
  visitaArchivos: VisitaArchivo[]
  visitasConRelaciones: VisitaConRelaciones[]

  refreshData: () => Promise<void>
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (email: string, password: string) => Promise<AuthResult>
  requestAccess: (data: RequestAccessInput) => Promise<AuthResult>
  signOut: () => Promise<void>
  completeProfile: (data: CompleteProfileInput) => Promise<AuthResult>

  createVisita: (data: SaveVisitaInput) => Promise<AuthResult>
  updateVisita: (visitaId: string, data: SaveVisitaInput) => Promise<AuthResult>
  addCorreoAutorizado: (email: string) => Promise<AuthResult>
  toggleCorreoActivo: (id: string) => Promise<AuthResult>
  approveSolicitud: (id: string) => Promise<AuthResult>
  rejectSolicitud: (id: string) => Promise<AuthResult>
  addEscuela: (data: AddEscuelaInput) => Promise<AuthResult>
  toggleEscuelaActiva: (id: string) => Promise<AuthResult>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [dataLoading, setDataLoading] = useState(false)
  const [sessionUser, setSessionUser] = useState<{ id: string; email: string } | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [isActivo, setIsActivo] = useState(false)

  const [correos, setCorreos] = useState<CorreoAutorizado[]>([])
  const [solicitudes, setSolicitudes] = useState<SolicitudAcceso[]>([])
  const [perfiles, setPerfiles] = useState<Perfil[]>([])
  const [escuelas, setEscuelas] = useState<Escuela[]>([])
  const [visitas, setVisitas] = useState<Visita[]>([])
  const [visitaArchivos, setVisitaArchivos] = useState<VisitaArchivo[]>([])

  const clearDomainState = useCallback(() => {
    setPerfil(null)
    setIsActivo(false)
    setCorreos([])
    setSolicitudes([])
    setPerfiles([])
    setEscuelas([])
    setVisitas([])
    setVisitaArchivos([])
  }, [])

  const loadDomainData = useCallback(
    async (userId: string, userEmail: string): Promise<{ ok: boolean; error?: string }> => {
      setDataLoading(true)
      try {
        // 1. Verificar estado activo en lista blanca
        const { data: correoRow, error: correoError } = await supabase
          .from('correos_autorizados')
          .select('*')
          .eq('email', userEmail.toLowerCase())
          .maybeSingle()

        if (correoError) {
          setIsActivo(false)
          setPerfil(null)
          return { ok: false, error: `Error leyendo correos_autorizados: ${correoError.message}` }
        }

        const activo = Boolean(correoRow?.activo)
        setIsActivo(activo)

        if (!activo) {
          setPerfil(null)
          return {
            ok: false,
            error: 'Este correo no está activo en correos_autorizados. Contacte a administración.',
          }
        }

        // 2. Obtener perfil del usuario autenticado
        const { data: perfilData, error: perfilError } = await supabase
          .from('perfiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle()

        if (perfilError) {
          setPerfil(null)
          return { ok: false, error: `Error leyendo perfiles: ${perfilError.message}` }
        }

        const currentPerfil = (perfilData as Perfil | null) ?? null
        setPerfil(currentPerfil)

        if (!currentPerfil) {
          return {
            ok: false,
            error: 'No se encontró un perfil en public.perfiles para este usuario.',
          }
        }

        // 3. Cargar catálogos y visitas según el rol (RLS aplica en servidor)
        const isAdmin = currentPerfil.rol === 'admin'

        const [escuelasRes, visitasRes, archivosRes, correosRes, perfilesRes, solicitudesRes] =
          await Promise.all([
            supabase.from('escuelas').select('*').order('nombre', { ascending: true }),
            supabase
              .from('visitas')
              .select('*')
              .order('fecha_visita', { ascending: false })
              .order('created_at', { ascending: false }),
            supabase.from('visita_archivos').select('*').order('created_at', { ascending: true }),
            isAdmin
              ? supabase
                  .from('correos_autorizados')
                  .select('*')
                  .order('created_at', { ascending: false })
              : Promise.resolve({ data: correoRow ? [correoRow] : [] }),
            isAdmin
              ? supabase.from('perfiles').select('*')
              : Promise.resolve({ data: [currentPerfil] }),
            isAdmin
              ? supabase
                  .from('solicitudes_acceso')
                  .select('*')
                  .order('created_at', { ascending: false })
              : Promise.resolve({ data: [] }),
          ])

        setEscuelas((escuelasRes.data as Escuela[]) ?? [])
        setVisitas((visitasRes.data as Visita[]) ?? [])
        setVisitaArchivos((archivosRes.data as VisitaArchivo[]) ?? [])
        setCorreos((correosRes.data as CorreoAutorizado[]) ?? [])
        setPerfiles((perfilesRes.data as Perfil[]) ?? [])
        setSolicitudes((solicitudesRes.data as SolicitudAcceso[]) ?? [])
        return { ok: true }
      } finally {
        setDataLoading(false)
      }
    },
    [],
  )

  const refreshData = useCallback(async () => {
    if (!sessionUser) return
    await loadDomainData(sessionUser.id, sessionUser.email)
  }, [sessionUser, loadDomainData])

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      if (data.session?.user) {
        const u = {
          id: data.session.user.id,
          email: data.session.user.email ?? '',
        }
        setSessionUser(u)
        await loadDomainData(u.id, u.email)
      }
      if (mounted) setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const u = {
          id: session.user.id,
          email: session.user.email ?? '',
        }
        setSessionUser(u)
        void loadDomainData(u.id, u.email)
      } else {
        setSessionUser(null)
        clearDomainState()
      }
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [loadDomainData, clearDomainState])

  const visitasConRelaciones = useMemo<VisitaConRelaciones[]>(() => {
    const escuelaMap = new Map(escuelas.map((e) => [e.id, e]))
    const perfilMap = new Map(perfiles.map((p) => [p.id, p]))

    return visitas
      .map((v) => {
        const escuela = v.escuela_id ? (escuelaMap.get(v.escuela_id) ?? null) : null
        const prof = perfilMap.get(v.profesional_id)
        if (!prof) return null
        return {
          ...v,
          escuela,
          profesional: prof,
          archivos: visitaArchivos.filter((a) => a.visita_id === v.id),
        }
      })
      .filter((item): item is VisitaConRelaciones => item !== null)
  }, [visitas, escuelas, perfiles, visitaArchivos])

  const signIn = async (rawEmail: string, password: string): Promise<AuthResult> => {
    const email = rawEmail.trim().toLowerCase()
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      return { error: error.message }
    }
    if (data.user) {
      const u = { id: data.user.id, email: data.user.email ?? email }
      setSessionUser(u)
      const domainRes = await loadDomainData(u.id, u.email)
      if (!domainRes.ok) {
        return { error: domainRes.error }
      }
    }
    return {}
  }

  const signUp = async (rawEmail: string, password: string): Promise<AuthResult> => {
    const email = rawEmail.trim().toLowerCase()

    const { error } = await supabase.auth.signUp({ email, password })
    if (error) {
      if (error.message.toLowerCase().includes('database error saving new user')) {
        return {
          error:
            'Este correo aún no ha sido aprobado por la Dirección. Si es nuevo, envíe primero una solicitud en la pestaña "Solicitar acceso".',
        }
      }
      return { error: error.message }
    }

    return {
      needsEmailVerification: true,
      message: 'Revise su correo electrónico para confirmar su cuenta antes de iniciar sesión.',
    }
  }

  const requestAccess = async (data: RequestAccessInput): Promise<AuthResult> => {
    const email = data.email.trim().toLowerCase()
    const { error } = await supabase.from('solicitudes_acceso').insert({
      email,
      nombre_solicitante: data.nombre_solicitante.trim(),
      profesion: data.profesion?.trim() || null,
      estado: 'pendiente',
    })

    if (error) {
      if (error.code === '23505') {
        return {
          error:
            'Ya existe una solicitud registrada con este correo. Espere la aprobación de la Dirección.',
        }
      }
      return { error: error.message }
    }

    return {
      message:
        'Solicitud enviada correctamente. Una vez que la Directora la apruebe, podrá crear su cuenta en la pestaña "Crear cuenta".',
    }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setSessionUser(null)
    clearDomainState()
  }

  const completeProfile = async (data: CompleteProfileInput): Promise<AuthResult> => {
    if (!sessionUser) return { error: 'No hay sesión activa.' }

    const { error } = await supabase
      .from('perfiles')
      .update({
        nombre_completo: data.nombre_completo.trim(),
        fecha_nacimiento: data.fecha_nacimiento,
        profesion: data.profesion.trim(),
        cedula: data.cedula.trim(),
        perfil_completo: true,
      })
      .eq('id', sessionUser.id)

    if (error) return { error: error.message }

    await refreshData()
    return {}
  }

  const approveSolicitud = async (id: string): Promise<AuthResult> => {
    const target = solicitudes.find((s) => s.id === id)
    if (!target) return { error: 'Solicitud no encontrada.' }

    const yaExiste = correos.some(
      (c) => c.email.toLowerCase() === target.email.toLowerCase(),
    )

    if (!yaExiste) {
      const { error: insertErr } = await supabase.from('correos_autorizados').insert({
        email: target.email.toLowerCase(),
        activo: true,
      })
      if (insertErr) return { error: insertErr.message }
    }

    const { error: updateErr } = await supabase
      .from('solicitudes_acceso')
      .update({ estado: 'aprobada' })
      .eq('id', id)

    if (updateErr) return { error: updateErr.message }

    await refreshData()
    return {}
  }

  const rejectSolicitud = async (id: string): Promise<AuthResult> => {
    const { error } = await supabase
      .from('solicitudes_acceso')
      .update({ estado: 'rechazada' })
      .eq('id', id)

    if (error) return { error: error.message }

    await refreshData()
    return {}
  }

  const uploadAttachmentsToR2 = async (
    visitaId: string,
    profesionalId: string,
    files: NewAttachmentFile[],
  ): Promise<string | null> => {
    for (const item of files) {
      const { data: presignData, error: fnError } = await supabase.functions.invoke('r2-presign', {
        body: {
          action: 'upload',
          visitaId,
          fileName: item.nombre_archivo,
          contentType: item.mime_type,
        },
      })

      if (fnError || !presignData?.url || !presignData?.key) {
        return 'La visita se guardó, pero la función de subida a Cloudflare R2 (r2-presign) aún no está desplegada o configurada.'
      }

      const uploadRes = await fetch(presignData.url as string, {
        method: 'PUT',
        body: item.file,
        headers: { 'Content-Type': item.mime_type },
      })

      if (!uploadRes.ok) {
        return `Error al subir "${item.nombre_archivo}" a Cloudflare R2.`
      }

      const { error: dbError } = await supabase.from('visita_archivos').insert({
        visita_id: visitaId,
        profesional_id: profesionalId,
        r2_key: presignData.key as string,
        nombre_archivo: item.nombre_archivo,
        mime_type: item.mime_type,
        tamano_bytes: item.tamano_bytes,
      })

      if (dbError) {
        return dbError.message
      }
    }
    return null
  }

  const createVisita = async (data: SaveVisitaInput): Promise<AuthResult> => {
    if (!sessionUser) return { error: 'Debe iniciar sesión.' }

    const { data: inserted, error } = await supabase
      .from('visitas')
      .insert({
        profesional_id: sessionUser.id,
        fecha_visita: data.fecha_visita,
        hora_inicio: data.hora_inicio,
        hora_fin: data.hora_fin,
        horas: data.horas,
        cantidad_ninos: data.cantidad_ninos,
        observaciones: data.observaciones?.trim() || null,
      })
      .select('id')
      .single()

    if (error || !inserted) {
      return { error: error?.message ?? 'No se pudo registrar la visita.' }
    }

    if (data.archivosNuevos?.length) {
      const uploadErr = await uploadAttachmentsToR2(
        inserted.id as string,
        sessionUser.id,
        data.archivosNuevos,
      )
      if (uploadErr) {
        await refreshData()
        return { error: uploadErr }
      }
    }

    await refreshData()
    return {}
  }

  const updateVisita = async (visitaId: string, data: SaveVisitaInput): Promise<AuthResult> => {
    if (!sessionUser) return { error: 'Debe iniciar sesión.' }

    const { error } = await supabase
      .from('visitas')
      .update({
        fecha_visita: data.fecha_visita,
        hora_inicio: data.hora_inicio,
        hora_fin: data.hora_fin,
        horas: data.horas,
        cantidad_ninos: data.cantidad_ninos,
        observaciones: data.observaciones?.trim() || null,
      })
      .eq('id', visitaId)

    if (error) {
      return { error: error.message }
    }

    if (data.archivosAEliminarIds?.length) {
      const { error: delError } = await supabase
        .from('visita_archivos')
        .delete()
        .in('id', data.archivosAEliminarIds)

      if (delError) {
        await refreshData()
        return { error: delError.message }
      }
    }

    if (data.archivosNuevos?.length) {
      const uploadErr = await uploadAttachmentsToR2(
        visitaId,
        sessionUser.id,
        data.archivosNuevos,
      )
      if (uploadErr) {
        await refreshData()
        return { error: uploadErr }
      }
    }

    await refreshData()
    return {}
  }

  const addCorreoAutorizado = async (rawEmail: string): Promise<AuthResult> => {
    const email = rawEmail.trim().toLowerCase()

    const { error } = await supabase.from('correos_autorizados').insert({
      email,
      activo: true,
    })

    if (error) {
      return { error: error.message }
    }

    await refreshData()
    return {}
  }

  const toggleCorreoActivo = async (id: string): Promise<AuthResult> => {
    const target = correos.find((c) => c.id === id)
    if (!target) return { error: 'Registro no encontrado.' }

    const { error } = await supabase
      .from('correos_autorizados')
      .update({ activo: !target.activo })
      .eq('id', id)

    if (error) return { error: error.message }

    await refreshData()
    return {}
  }

  const addEscuela = async (data: AddEscuelaInput): Promise<AuthResult> => {
    const { error } = await supabase.from('escuelas').insert({
      nombre: data.nombre.trim(),
      codigo_presupuestario: data.codigo_presupuestario?.trim() || null,
      circuito: data.circuito?.trim() || null,
      direccion: data.direccion?.trim() || null,
      activa: true,
    })

    if (error) return { error: error.message }

    await refreshData()
    return {}
  }

  const toggleEscuelaActiva = async (id: string): Promise<AuthResult> => {
    const target = escuelas.find((e) => e.id === id)
    if (!target) return { error: 'Escuela no encontrada.' }

    const { error } = await supabase
      .from('escuelas')
      .update({ activa: !target.activa })
      .eq('id', id)

    if (error) return { error: error.message }

    await refreshData()
    return {}
  }

  const value: AuthContextValue = {
    user: sessionUser,
    perfil,
    isActivo,
    loading,
    dataLoading,
    correos,
    solicitudes,
    perfiles,
    escuelas,
    visitas,
    visitaArchivos,
    visitasConRelaciones,
    refreshData,
    signIn,
    signUp,
    requestAccess,
    signOut,
    completeProfile,
    createVisita,
    updateVisita,
    addCorreoAutorizado,
    toggleCorreoActivo,
    approveSolicitud,
    rejectSolicitud,
    addEscuela,
    toggleEscuelaActiva,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider')
  }
  return ctx
}
