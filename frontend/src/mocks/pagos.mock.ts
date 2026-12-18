import type { ProcesarPagoDto, TransaccionPago } from '@/interfaces/pago.interface';
import { guardarMockDb, leerMockDb } from '@/mocks/db.mock';
import {
  decodificarJwtMock,
  MockHttpException,
  verificarAutorizacionMock,
} from '@/mocks/jwt.mock';

/**
 * Lista las transacciones de pago registradas (todas para `admin`, propias para `cliente`).
 *
 * @param headers - Cabeceras HTTP con Bearer token.
 * @returns Lista de comprobantes `TransaccionPago`.
 */
export const mockListarPagos = (
  headers: Record<string, string | undefined>,
): TransaccionPago[] => {
  const claims = verificarAutorizacionMock(headers);
  const db = leerMockDb();

  if (claims.rol === 'admin') {
    return [...db.pagos];
  }

  return db.pagos.filter((p) => p.usuarioId === claims.sub);
};

/**
 * Procesa el pago simulado de una reservación, emitiendo comprobante y actualizando su estado a `Pagada`.
 *
 * @param headers - Cabeceras HTTP opcionales o con sesión activa.
 * @param dto - Datos del método de pago y tarjeta/transferencia.
 * @returns Comprobante `TransaccionPago` aprobado.
 * @throws {MockHttpException} `402` si la transacción es rechazada; `404` o `400` ante estado inválido.
 */
export const mockProcesarPago = (
  headers: Record<string, string | undefined>,
  dto: ProcesarPagoDto,
): TransaccionPago => {
  const auth = headers.authorization ?? headers.Authorization;
  const claims = auth?.startsWith('Bearer ')
    ? decodificarJwtMock(auth.slice(7).trim())
    : null;

  const db = leerMockDb();
  const reserva = db.reservas.find((r) => r.id === dto.reservaId);

  if (!reserva) {
    throw new MockHttpException(
      404,
      'RESERVATION_NOT_FOUND',
      'No se encontró la reservación que intentas pagar.',
    );
  }

  if (reserva.estado === 'Pagada') {
    throw new MockHttpException(
      409,
      'ALREADY_PAID',
      `La reservación ${reserva.id} ya figura como pagada.`,
    );
  }

  if (reserva.estado === 'Cancelada') {
    throw new MockHttpException(
      400,
      'CANCELLED_RESERVATION',
      'No es posible procesar el pago de una reservación cancelada.',
    );
  }

  const digitosTarjeta = (dto.numeroTarjeta ?? '').replace(/\D/g, '');
  const esTarjetaDeclinada =
    Boolean(dto.simularFallo) ||
    (dto.metodo === 'tarjeta' && digitosTarjeta.endsWith('0000'));

  const mascaraCuenta =
    dto.metodo === 'tarjeta'
      ? `•••• ${digitosTarjeta.slice(-4) || '0000'}`
      : `REF-${(dto.numeroReferenciaBanco ?? 'BANCO').trim().toUpperCase().slice(-8)}`;

  if (esTarjetaDeclinada) {
    const intentoRechazado: TransaccionPago = {
      id: `PAY-${Math.floor(100000 + Math.random() * 900000)}`,
      reservaId: reserva.id,
      usuarioId: claims?.sub ?? reserva.usuarioId,
      monto: reserva.montoTotal,
      metodo: dto.metodo,
      titular: dto.titular.trim().toUpperCase(),
      mascaraCuenta,
      estado: 'Rechazado',
      codigoAutorizacion: 'DECLINED-05',
      fechaPago: new Date().toISOString(),
    };
    db.pagos.unshift(intentoRechazado);
    guardarMockDb(db);

    throw new MockHttpException(
      402,
      'PAYMENT_DECLINED',
      'Transacción declinada por el banco emisor (fondos insuficientes o tarjeta de prueba rechazada). La reserva permanece Pendiente.',
    );
  }

  const comprobante: TransaccionPago = {
    id: `PAY-${Math.floor(100000 + Math.random() * 900000)}`,
    reservaId: reserva.id,
    usuarioId: claims?.sub ?? reserva.usuarioId,
    monto: reserva.montoTotal,
    metodo: dto.metodo,
    titular: dto.titular.trim().toUpperCase(),
    mascaraCuenta,
    estado: 'Aprobado',
    codigoAutorizacion: `AUTH-${Math.floor(100000 + Math.random() * 899999)}`,
    fechaPago: new Date().toISOString(),
  };

  reserva.estado = 'Pagada';
  reserva.referenciaPago = comprobante.id;
  db.pagos.unshift(comprobante);
  guardarMockDb(db);

  return { ...comprobante };
};
