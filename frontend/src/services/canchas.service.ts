import type { ApiResponse } from '@/interfaces/api.interface';
import type {
  ActualizarCanchaDto,
  CanchaTarifa,
  CrearCanchaDto,
} from '@/interfaces/cancha.interface';
import { apiClient } from '@/services/http/apiClient';

/**
 * Servicio HTTP para consultar y administrar canchas y sus precios por hora.
 */
export const canchasService = {
  /**
   * Obtiene el catálogo completo de canchas y precios vigentes.
   *
   * @returns Lista de `CanchaTarifa`.
   */
  async listar(): Promise<CanchaTarifa[]> {
    const { data } = await apiClient.get<ApiResponse<CanchaTarifa[]>>('/api/canchas');
    return data.data;
  },

  /**
   * Crea una nueva cancha con su tarifa horaria (requiere rol `admin`).
   *
   * @param payload - Datos de la cancha a registrar.
   * @returns Entidad `CanchaTarifa` creada.
   */
  async crear(payload: CrearCanchaDto): Promise<CanchaTarifa> {
    const { data } = await apiClient.post<ApiResponse<CanchaTarifa>>('/api/canchas', payload);
    return data.data;
  },

  /**
   * Actualiza los datos o el precio por hora de una cancha existente (requiere rol `admin`).
   *
   * @param id - Identificador de la cancha.
   * @param payload - Campos actualizados.
   * @returns Entidad `CanchaTarifa` modificada.
   */
  async actualizar(id: string, payload: ActualizarCanchaDto): Promise<CanchaTarifa> {
    const { data } = await apiClient.put<ApiResponse<CanchaTarifa>>(
      `/api/canchas/${encodeURIComponent(id)}`,
      payload,
    );
    return data.data;
  },

  /**
   * Elimina una cancha sin reservaciones activas (requiere rol `admin`).
   *
   * @param id - Identificador de la cancha a eliminar.
   */
  async eliminar(id: string): Promise<void> {
    await apiClient.delete(`/api/canchas/${encodeURIComponent(id)}`);
  },
};
