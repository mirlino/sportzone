import type { ApiResponse } from '@/interfaces/api.interface';
import type {
  ActualizarReservaDto,
  CrearReservaDto,
  ReservaItem,
} from '@/interfaces/reserva.interface';
import { apiClient } from '@/services/http/apiClient';

/**
 * Desempaqueta respuestas envueltas en `ApiResponse<T>` (`{ ok, data }`) o directas `T`.
 */
const extraerPayload = <T>(body: ApiResponse<T> | T): T => {
  if (
    body &&
    typeof body === 'object' &&
    'data' in body &&
    (body as ApiResponse<T>).data !== undefined
  ) {
    return (body as ApiResponse<T>).data;
  }
  return body as T;
};

/**
 * Servicio HTTP para gestión integral de reservaciones (públicas, de cliente y administrativas).
 */
export const reservasService = {
  /**
   * Obtiene todas las reservaciones del complejo (exclusivo rol `admin`).
   *
   * @returns Lista completa de `ReservaItem`.
   */
  async listarTodas(): Promise<ReservaItem[]> {
    const { data } = await apiClient.get<ApiResponse<ReservaItem[]> | ReservaItem[]>(
      '/api/reservas',
    );
    return extraerPayload(data);
  },

  /**
   * Obtiene las reservaciones asociadas al usuario autenticado actual.
   *
   * @returns Lista de `ReservaItem` del usuario en sesión.
   */
  async listarMias(): Promise<ReservaItem[]> {
    const { data } = await apiClient.get<ApiResponse<ReservaItem[]> | ReservaItem[]>(
      '/api/reservas/mias',
    );
    return extraerPayload(data);
  },

  /**
   * Registra una nueva solicitud de reservación de cancha.
   *
   * @param payload - Datos del turno y responsable.
   * @returns Reservación creada `ReservaItem`.
   */
  async crear(payload: CrearReservaDto): Promise<ReservaItem> {
    const { data } = await apiClient.post<ApiResponse<ReservaItem> | ReservaItem>(
      '/api/reservas',
      payload,
    );
    return extraerPayload(data);
  },

  /**
   * Modifica los datos o el estado de una reservación existente.
   *
   * @param id - Código de la reservación.
   * @param payload - Campos a modificar.
   * @returns Reservación actualizada `ReservaItem`.
   */
  async actualizar(id: string, payload: ActualizarReservaDto): Promise<ReservaItem> {
    const { data } = await apiClient.put<ApiResponse<ReservaItem> | ReservaItem>(
      `/api/reservas/${encodeURIComponent(id)}`,
      payload,
    );
    return extraerPayload(data);
  },

  /**
   * Cancela una reservación liberando el horario reservado.
   *
   * @param id - Código de la reservación a cancelar.
   * @returns Reservación actualizada con estado `Cancelada`.
   */
  async cancelar(id: string): Promise<ReservaItem> {
    const { data } = await apiClient.patch<ApiResponse<ReservaItem> | ReservaItem>(
      `/api/reservas/${encodeURIComponent(id)}/cancelar`,
    );
    return extraerPayload(data);
  },

  /**
   * Elimina permanentemente una reservación (exclusivo rol `admin`).
   *
   * @param id - Código de la reservación a eliminar.
   */
  async eliminar(id: string): Promise<void> {
    await apiClient.delete(`/api/reservas/${encodeURIComponent(id)}`);
  },
};