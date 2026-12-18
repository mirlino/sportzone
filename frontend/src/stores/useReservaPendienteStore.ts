import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import type { ReservaItem } from '@/interfaces/reserva.interface';
import type { DisciplinaId } from '@/types/sportzone';

/**
 * Datos validados de una solicitud de cancha capturados cuando el visitante aún no ha iniciado sesión.
 */
export interface BorradorReservaPendiente {
  /** Nombre del responsable ingresado en el formulario de reserva. */
  nombreCliente: string;
  /** Teléfono de contacto ingresado en el formulario de reserva. */
  telefonoCliente: string;
  /** Identificador de la disciplina deportiva seleccionada. */
  disciplinaId: DisciplinaId;
  /** Nombre legible de la disciplina seleccionada. */
  disciplinaNombre: string;
  /** Identificador de la cancha o área seleccionada. */
  canchaId: string;
  /** Nombre comercial de la cancha seleccionada. */
  canchaNombre: string;
  /** Fecha solicitada en formato `YYYY-MM-DD`. */
  fecha: string;
  /** Hora de inicio en formato `HH:00`. */
  horaInicio: string;
  /** Cantidad de horas solicitadas (`1` a `4`). */
  cantidadHoras: number;
  /** Texto legible del rango horario (ej. `'2:00 p. m. a 4:00 p. m.'`). */
  horarioTexto: string;
  /** Tarifa por hora vigente al momento de solicitar (`RD$`). */
  precioHora: number;
  /** Monto total estimado (`precioHora * cantidadHoras`). */
  montoTotal: number;
}

const STORAGE_KEY_BORRADOR = 'sportzone_borrador_reserva_v1';

const leerBorradorInicial = (): BorradorReservaPendiente | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY_BORRADOR);
    if (!raw) return null;
    return JSON.parse(raw) as BorradorReservaPendiente;
  } catch {
    return null;
  }
};

/**
 * Store Pinia que conserva temporalmente la solicitud de reserva de un visitante no autenticado
 * mientras completa el registro de su cuenta, y transporta el resumen de la reserva recién creada
 * hacia su panel de cliente (`/mi-cuenta`).
 */
export const useReservaPendienteStore = defineStore('reservaPendiente', () => {
  const solicitudPendiente = ref<BorradorReservaPendiente | null>(leerBorradorInicial());
  const reservaRecienCreada = ref<ReservaItem | null>(null);

  const tieneSolicitudPendiente = computed(() => Boolean(solicitudPendiente.value));

  /**
   * Guarda el borrador validado de la solicitud de reserva en memoria y `sessionStorage`.
   *
   * @param borrador - Datos completos del turno solicitado por el visitante.
   */
  const guardarSolicitudPendiente = (borrador: BorradorReservaPendiente): void => {
    solicitudPendiente.value = borrador;
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(STORAGE_KEY_BORRADOR, JSON.stringify(borrador));
      } catch {
        // Continuar con persistencia en memoria si sessionStorage está restringido
      }
    }
  };

  /**
   * Limpia el borrador pendiente una vez que la reservación fue procesada o descartada.
   */
  const limpiarSolicitudPendiente = (): void => {
    solicitudPendiente.value = null;
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(STORAGE_KEY_BORRADOR);
      } catch {
        // Ignorar errores de acceso a almacenamiento
      }
    }
  };

  /**
   * Registra la reservación recién creada tras el alta de cuenta para destacarla en `/mi-cuenta`.
   *
   * @param reserva - Entidad `ReservaItem` creada en estado `Pendiente` o `null` para limpiar.
   */
  const establecerReservaRecienCreada = (reserva: ReservaItem | null): void => {
    reservaRecienCreada.value = reserva;
  };

  return {
    solicitudPendiente,
    reservaRecienCreada,
    tieneSolicitudPendiente,
    guardarSolicitudPendiente,
    limpiarSolicitudPendiente,
    establecerReservaRecienCreada,
  };
});
