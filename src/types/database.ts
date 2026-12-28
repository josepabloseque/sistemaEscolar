export type RolUsuario = 'admin' | 'profesional'
export type EstadoSolicitud = 'pendiente' | 'aprobada' | 'rechazada'

export interface SolicitudAcceso {
  id: string
  email: string
  nombre_solicitante: string
  profesion: string | null
  estado: EstadoSolicitud
  created_at: string
}

export interface CorreoAutorizado {
  id: string
  email: string
  rol: RolUsuario
  activo: boolean
  created_at: string
  updated_at: string
}

export interface Perfil {
  id: string
  email: string
  rol: RolUsuario
  nombre_completo: string | null
  fecha_nacimiento: string | null
  profesion: string | null
  cedula: string | null
  perfil_completo: boolean
  created_at: string
  updated_at: string
}

export interface Escuela {
  id: string
  nombre: string
  codigo_presupuestario: string | null
  circuito: string | null
  direccion: string | null
  activa: boolean
  created_at: string
  updated_at: string
}

export interface VisitaArchivo {
  id: string
  visita_id: string
  profesional_id: string
  r2_key: string
  nombre_archivo: string
  mime_type: string
  tamano_bytes: number
  created_at: string
}

export interface Visita {
  id: string
  profesional_id: string
  escuela_id: string | null
  fecha_visita: string
  hora_inicio: string | null
  hora_fin: string | null
  horas: number
  cantidad_ninos: number
  observaciones: string | null
  created_at: string
  updated_at: string
}

export interface VisitaConRelaciones extends Visita {
  escuela: Escuela | null
  profesional: Perfil
  archivos: VisitaArchivo[]
}
