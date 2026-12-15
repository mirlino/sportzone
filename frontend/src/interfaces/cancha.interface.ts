import type { DisciplinaId } from '@/types/sportzone';

/**
 * Entidad de cancha o área deportiva con su tarifa horaria configurable.
 */
export interface CanchaTarifa {
  /** Identificador único o slug de la cancha (ej. 'futbol-5', 'cancha-vip'). */
  id: string;
  /** Identificador de la disciplina deportiva a la que pertenece. */
  disciplinaId: DisciplinaId;
  /** Nombre legible de la disciplina (ej. 'Fútbol Sintético'). */
  disciplinaNombre: string;
  /** Nombre comercial de la cancha o área. */
  nombre: string;
  /** Precio por hora en pesos dominicanos (RD$). */
  precioHora: number;
  /** Indica si la cancha está disponible para nuevas reservaciones. */
  activa: boolean;
  /** Descripción breve de características o superficie. */
  descripcion: string;
  /** Fecha de última actualización de tarifa en formato ISO-8601. */
  actualizadoEn: string;
}

/**
 * DTO para crear una nueva cancha y su precio desde el Dashboard Administrativo.
 */
export interface CrearCanchaDto {
  /** Disciplina deportiva asociada. */
  disciplinaId: DisciplinaId;
  /** Nombre de la cancha o área. */
  nombre: string;
  /** Tarifa por hora en RD$. */
  precioHora: number;
  /** Estado operativo inicial. */
  activa: boolean;
  /** Descripción técnica o comercial de la cancha. */
  descripcion: string;
}

/**
 * DTO para actualizar datos o tarifa horaria de una cancha existente.
 */
export type ActualizarCanchaDto = Partial<CrearCanchaDto>;
