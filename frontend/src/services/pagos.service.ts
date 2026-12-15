import type { ApiResponse } from '@/interfaces/api.interface';
import type { ProcesarPagoDto, TransaccionPago } from '@/interfaces/pago.interface';
import { apiClient } from '@/services/http/apiClient';

/**
 * Normaliza el DTO de pago antes de enviarlo al backend para garantizar que `numeroTarjeta`
 * cumpla `^\d{16}$` (sin espacios visuales) y que no viajen cadenas vacías en campos opcionales.
 */
const sanitizarPagoDto = (payload: ProcesarPagoDto): ProcesarPagoDto => {
  const esTarjeta = payload.metodo === 'tarjeta';
  return {
    reservaId: payload.reservaId.trim(),
    metodo: payload.metodo,
    titular: payload.titular.trim(),
    ...(esTarjeta
      ? {
          numeroTarjeta: (payload.numeroTarjeta ?? '').replace(/\D/g, ''),
          vencimiento: payload.vencimiento?.trim(),
          cvv: (payload.cvv ?? '').replace(/\D/g, ''),
        }
      : {
          numeroReferenciaBanco: payload.numeroReferenciaBanco?.trim(),
        }),
    simularFallo: Boolean(payload.simularFallo),
  };
};

/**
 * Servicio HTTP para la pasarela de pago y consulta de comprobantes.
 */
export const pagosService = {
  /**
   * Lista las transacciones de pago visibles según el rol del usuario autenticado.
   *
   * @returns Lista de comprobantes `TransaccionPago`.
   */
  async listar(): Promise<TransaccionPago[]> {
    const { data } = await apiClient.get<ApiResponse<TransaccionPago[]>>('/api/pagos');
    return data.data;
  },

  /**
   * Envía una solicitud de cobro a la pasarela para pagar una reservación.
   *
   * @param payload - Datos de la reservación y método de pago (tarjeta o transferencia).
   * @returns Comprobante aprobado `TransaccionPago`.
   */
  async procesarPago(payload: ProcesarPagoDto): Promise<TransaccionPago> {
    const { data } = await apiClient.post<ApiResponse<TransaccionPago>>(
      '/api/pagos/procesar',
      sanitizarPagoDto(payload),
    );
    return data.data;
  },
};
