import type { DisciplinaId } from '@/types/sportzone';

/**
 * Estados del ciclo de vida de una reservación en SportZone.
 */
export type EstadoReserva = 'Pendiente' | 'Confirmada' | 'Pagada' | 'Cancelada';

/**
 * Entidad completa de una reservación de cancha almacenada en el sistema.
 */
export interface ReservaItem {
  /** Código único legible de la reservación (ej. 'SZ-1001'). */
  id: string;
  /** ID del usuario propietario de la reserva (`null` si fue creada sin cuenta). */
  usuarioId: string | null;
  /** Nombre del responsable del turno. */
  nombreCliente: string;
  /** Teléfono de contacto del responsable. */
  telefonoCliente: string;
  /** Correo electrónico opcional de contacto. */
  emailCliente?: string;
  /** Identificador de la disciplina deportiva. */
  disciplinaId: DisciplinaId;
  /** Nombre legible de la disciplina deportiva. */
  disciplinaNombre: string;
  /** Identificador de la cancha reservada. */
  canchaId: string;
  /** Nombre comercial de la cancha reservada. */
  canchaNombre: string;
  /** Fecha del turno en formato `YYYY-MM-DD`. */
  fecha: string;
  /** Hora de inicio en formato 24h `HH:00` (entre `07:00` y `21:00`). */
  horaInicio: string;
  /** Cantidad de horas reservadas (entre `1` y `4`). */
  cantidadHoras: number;
  /** Rango horario formateado en 12h (ej. '7:00 p. m. a 9:00 p. m.'). */
  horarioTexto: string;
  /** Tarifa unitaria por hora aplicada al momento de reservar (RD$). */
  precioHora: number;
  /** Monto total calculado (`precioHora * cantidadHoras`) en RD$. */
  montoTotal: number;
  /** Estado actual de la reservación. */
  estado: EstadoReserva;
  /** Código de referencia de pago cuando `estado === 'Pagada'`. */
  referenciaPago?: string;
  /** Marca de tiempo ISO-8601 de creación de la solicitud. */
  creadaEn: string;
}

/**
 * DTO para registrar una nueva reservación (desde vista pública, panel usuario o admin).
 */
export interface CrearReservaDto {
  /** ID opcional del usuario asignado (usado por Admin o sesión activa). */
  usuarioId?: string | null;
  /** Nombre del responsable. */
  nombreCliente: string;
  /** Teléfono del responsable. */
  telefonoCliente: string;
  /** Correo opcional del responsable. */
  emailCliente?: string;
  /** Disciplina deportiva seleccionada. */
  disciplinaId: DisciplinaId;
  /** Cancha o área seleccionada. */
  canchaId: string;
  /** Fecha en formato `YYYY-MM-DD`. */
  fecha: string;
  /** Hora de inicio `HH:00`. */
  horaInicio: string;
  /** Cantidad de horas (`1` a `4`). */
  cantidadHoras: number;
  /** Estado inicial opcional (por defecto `'Pendiente'`). */
  estado?: EstadoReserva;
}

/**
 * DTO para editar una reservación existente.
 */
export interface ActualizarReservaDto {
  /** Nombre actualizado del responsable. */
  nombreCliente?: string;
  /** Teléfono actualizado del responsable. */
  telefonoCliente?: string;
  /** Disciplina deportiva actualizada. */
  disciplinaId?: DisciplinaId;
  /** Cancha actualizada. */
  canchaId?: string;
  /** Nueva fecha `YYYY-MM-DD`. */
  fecha?: string;
  /** Nueva hora de inicio `HH:00`. */
  horaInicio?: string;
  /** Nueva duración (`1` a `4`). */
  cantidadHoras?: number;
  /** Nuevo estado administrativo de la reserva. */
  estado?: EstadoReserva;
}
