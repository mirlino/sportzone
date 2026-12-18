/**
 * Métodos de pago soportados por la pasarela simulada de SportZone.
 */
export type MetodoPago = 'tarjeta' | 'transferencia';

/**
 * Resultado del procesamiento en la pasarela de pago simulada.
 */
export type EstadoTransaccion = 'Aprobado' | 'Rechazado';

/**
 * DTO enviado al endpoint de procesamiento de pago de una reservación.
 */
export interface ProcesarPagoDto {
  /** Identificador de la reservación que se desea pagar. */
  reservaId: string;
  /** Método de pago elegido por el usuario. */
  metodo: MetodoPago;
  /** Nombre del titular de la tarjeta o cuenta ordenante. */
  titular: string;
  /** Número de tarjeta (16 dígitos, requerido cuando `metodo === 'tarjeta'`). */
  numeroTarjeta?: string;
  /** Fecha de expiración `MM/AA` (requerido cuando `metodo === 'tarjeta'`). */
  vencimiento?: string;
  /** Código de seguridad CVV (3 o 4 dígitos, requerido cuando `metodo === 'tarjeta'`). */
  cvv?: string;
  /** Número de comprobante bancario (requerido cuando `metodo === 'transferencia'`). */
  numeroReferenciaBanco?: string;
  /** Bandera opcional para forzar simulación de rechazo bancario en pruebas. */
  simularFallo?: boolean;
}

/**
 * Comprobante de transacción generado por la API simulada de pagos.
 */
export interface TransaccionPago {
  /** Identificador único del comprobante (ej. 'PAY-849201'). */
  id: string;
  /** ID de la reservación asociada. */
  reservaId: string;
  /** ID del usuario que efectuó el pago (si aplica). */
  usuarioId: string | null;
  /** Monto cobrado en pesos dominicanos (RD$). */
  monto: number;
  /** Método utilizado en la operación. */
  metodo: MetodoPago;
  /** Nombre del titular pagador. */
  titular: string;
  /** Últimos 4 dígitos de la tarjeta o referencia bancaria enmascarada. */
  mascaraCuenta: string;
  /** Estado final de la transacción (`Aprobado` o `Rechazado`). */
  estado: EstadoTransaccion;
  /** Código de autorización emitido por el procesador simulado. */
  codigoAutorizacion: string;
  /** Fecha y hora ISO-8601 del procesamiento. */
  fechaPago: string;
}
