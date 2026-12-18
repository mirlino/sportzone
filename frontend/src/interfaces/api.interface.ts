/**
 * Estructura estándar de respuesta exitosa devuelta por las APIs simuladas de SportZone.
 *
 * @template T - Tipo del payload de datos retornado por el endpoint.
 */
export interface ApiResponse<T> {
  /** Indica si la operación se procesó satisfactoriamente. */
  ok: true;
  /** Datos principales de la respuesta. */
  data: T;
  /** Mensaje descriptivo opcional para retroalimentación al cliente. */
  message?: string;
  /** Marca de tiempo ISO-8601 de generación de la respuesta. */
  timestamp: string;
}

/**
 * Carga útil estándar de error HTTP producida por las APIs o el interceptor.
 */
export interface ApiErrorPayload {
  /** Indica fallo en la operación. */
  ok: false;
  /** Código de estado HTTP asociado al fallo (ej. 400, 401, 403, 404, 409). */
  status: number;
  /** Código interno legible por máquina (ej. 'TOKEN_EXPIRED', 'SCHEDULE_CONFLICT'). */
  code: string;
  /** Mensaje legible para presentar al usuario final. */
  message: string;
}
