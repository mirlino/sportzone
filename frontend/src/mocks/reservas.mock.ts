import {
  DISCIPLINAS_OPCIONES,
  HORA_APERTURA,
  HORA_CIERRE,
  HORA_ULTIMO_INICIO,
  MAX_HORAS,
  MIN_HORAS,
} from '@/data/deportes';
import type {
  ActualizarReservaDto,
  CrearReservaDto,
  ReservaItem,
} from '@/interfaces/reserva.interface';
import { guardarMockDb, leerMockDb } from '@/mocks/db.mock';
import {
  decodificarJwtMock,
  MockHttpException,
  verificarAutorizacionMock,
} from '@/mocks/jwt.mock';
import { esHoraDentroDeRango, formatearHora12h, parsearHora } from '@/utils/formato';

/**
 * Extrae opcionalmente el usuario autenticado si viene un Bearer token válido (para reservas públicas con o sin sesión).
 *
 * @param headers - Cabeceras HTTP de la petición.
 * @returns Claims JWT si el token es válido, o `null` para visitante público.
 */
const extraerSesionOpcional = (headers: Record<string, string | undefined>) => {
  const auth = headers.authorization ?? headers.Authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const claims = decodificarJwtMock(auth.slice(7).trim());
  const ahora = Math.floor(Date.now() / 1000);
  if (!claims || claims.type !== 'access' || claims.exp <= ahora) return null;
  return claims;
};

/**
 * Verifica que un turno cumpla el horario de 7:00 a. m. a 10:00 p. m., máximo 4 horas y sin solapamientos activos.
 */
const validarTurnoYConflicto = (
  canchaId: string,
  fecha: string,
  horaInicioStr: string,
  cantidadHoras: number,
  excluirReservaId?: string,
): { horaInicio24: number; horaFin24: number; horarioTexto: string } => {
  const horaInicio = parsearHora(horaInicioStr);
  if (!esHoraDentroDeRango(horaInicio, HORA_APERTURA, HORA_ULTIMO_INICIO)) {
    throw new MockHttpException(
      400,
      'INVALID_START_TIME',
      'La hora de inicio debe estar entre las 7:00 a. m. y las 9:00 p. m.',
    );
  }

  if (!Number.isInteger(cantidadHoras) || cantidadHoras < MIN_HORAS || cantidadHoras > MAX_HORAS) {
    throw new MockHttpException(
      400,
      'INVALID_DURATION',
      'La duración permitida es de 1 a 4 horas por solicitud.',
    );
  }

  const horaInicio24 = horaInicio.horas;
  const horaFin24 = horaInicio24 + cantidadHoras;

  if (horaFin24 > HORA_CIERRE) {
    throw new MockHttpException(
      400,
      'EXCEEDS_CLOSING_TIME',
      `La reserva terminaría a las ${formatearHora12h(horaFin24)} y no puede exceder las 10:00 p. m.`,
    );
  }

  const db = leerMockDb();
  const conflicto = db.reservas.find((existente) => {
    if (existente.id === excluirReservaId || existente.estado === 'Cancelada') return false;
    if (existente.canchaId !== canchaId || existente.fecha !== fecha) return false;
    const inicioExistente = parsearHora(existente.horaInicio)?.horas ?? 0;
    const finExistente = inicioExistente + existente.cantidadHoras;
    return horaInicio24 < finExistente && horaFin24 > inicioExistente;
  });

  if (conflicto) {
    throw new MockHttpException(
      409,
      'SCHEDULE_CONFLICT',
      `La cancha ya tiene un turno activo el ${fecha} (${conflicto.horarioTexto}) a nombre de ${conflicto.nombreCliente}.`,
    );
  }

  return {
    horaInicio24,
    horaFin24,
    horarioTexto: `${formatearHora12h(horaInicio24)} a ${formatearHora12h(horaFin24)}`,
  };
};

/**
 * Lista todas las reservaciones del sistema (exclusivo rol `admin`).
 *
 * @param headers - Cabeceras HTTP con token de administrador.
 * @returns Lista completa de `ReservaItem`.
 */
export const mockListarTodasReservas = (
  headers: Record<string, string | undefined>,
): ReservaItem[] => {
  verificarAutorizacionMock(headers, ['admin']);
  const db = leerMockDb();
  return [...db.reservas];
};

/**
 * Lista únicamente las reservaciones pertenecientes al usuario autenticado en sesión.
 *
 * @param headers - Cabeceras HTTP con Bearer token.
 * @returns Lista de `ReservaItem` del usuario actual.
 */
export const mockListarMisReservas = (
  headers: Record<string, string | undefined>,
): ReservaItem[] => {
  const claims = verificarAutorizacionMock(headers);
  const db = leerMockDb();
  return db.reservas.filter(
    (r) =>
      r.usuarioId === claims.sub ||
      (r.emailCliente && r.emailCliente.toLowerCase() === claims.email.toLowerCase()),
  );
};

/**
 * Registra una nueva reservación validando cancha activa, horario y disponibilidad.
 *
 * @param headers - Cabeceras HTTP (soporta sesión activa o solicitud pública).
 * @param dto - Datos del turno solicitado.
 * @returns Entidad `ReservaItem` creada.
 */
export const mockCrearReserva = (
  headers: Record<string, string | undefined>,
  dto: CrearReservaDto,
): ReservaItem => {
  const sesion = extraerSesionOpcional(headers);
  const db = leerMockDb();

  const cancha = db.canchas.find((c) => c.id === dto.canchaId);
  if (!cancha) {
    throw new MockHttpException(404, 'COURT_NOT_FOUND', 'La cancha seleccionada no existe.');
  }
  if (!cancha.activa) {
    throw new MockHttpException(
      400,
      'COURT_INACTIVE',
      `La cancha "${cancha.nombre}" se encuentra temporalmente en mantenimiento.`,
    );
  }

  const disciplinaInfo = DISCIPLINAS_OPCIONES.find((d) => d.id === dto.disciplinaId);
  if (!disciplinaInfo || cancha.disciplinaId !== dto.disciplinaId) {
    throw new MockHttpException(
      400,
      'DISCIPLINE_MISMATCH',
      `La cancha "${cancha.nombre}" no corresponde a la disciplina seleccionada.`,
    );
  }

  const { horarioTexto } = validarTurnoYConflicto(
    cancha.id,
    dto.fecha,
    dto.horaInicio,
    Number(dto.cantidadHoras),
  );

  const correlativo = 1001 + db.reservas.length + Math.floor(Math.random() * 90);
  const usuarioPropietario =
    sesion?.rol === 'admin' && dto.usuarioId !== undefined
      ? dto.usuarioId
      : (sesion?.sub ?? dto.usuarioId ?? null);

  const nueva: ReservaItem = {
    id: `SZ-${correlativo}`,
    usuarioId: usuarioPropietario,
    nombreCliente: dto.nombreCliente.trim(),
    telefonoCliente: dto.telefonoCliente.trim(),
    emailCliente: dto.emailCliente?.trim() || sesion?.email,
    disciplinaId: cancha.disciplinaId,
    disciplinaNombre: cancha.disciplinaNombre,
    canchaId: cancha.id,
    canchaNombre: cancha.nombre,
    fecha: dto.fecha,
    horaInicio: dto.horaInicio,
    cantidadHoras: Number(dto.cantidadHoras),
    horarioTexto,
    precioHora: cancha.precioHora,
    montoTotal: cancha.precioHora * Number(dto.cantidadHoras),
    estado: sesion?.rol === 'admin' && dto.estado ? dto.estado : 'Pendiente',
    creadaEn: new Date().toISOString(),
  };

  db.reservas.unshift(nueva);
  guardarMockDb(db);
  return { ...nueva };
};

/**
 * Actualiza los datos o estado de una reservación existente (Admin o propietario).
 *
 * @param headers - Cabeceras HTTP con Bearer token.
 * @param id - Código de la reservación.
 * @param dto - Campos a actualizar.
 * @returns Entidad `ReservaItem` actualizada.
 */
export const mockActualizarReserva = (
  headers: Record<string, string | undefined>,
  id: string,
  dto: ActualizarReservaDto,
): ReservaItem => {
  const claims = verificarAutorizacionMock(headers);
  const db = leerMockDb();
  const reserva = db.reservas.find((r) => r.id === id);

  if (!reserva) {
    throw new MockHttpException(404, 'RESERVATION_NOT_FOUND', 'No se encontró la reservación.');
  }

  const esPropietario =
    reserva.usuarioId === claims.sub ||
    (reserva.emailCliente && reserva.emailCliente.toLowerCase() === claims.email.toLowerCase());

  if (claims.rol !== 'admin' && !esPropietario) {
    throw new MockHttpException(
      403,
      'FORBIDDEN_RESERVATION',
      'Solo puedes modificar tus propias reservaciones.',
    );
  }

  if (claims.rol !== 'admin' && reserva.estado === 'Pagada' && dto.estado !== 'Cancelada') {
    throw new MockHttpException(
      400,
      'PAID_RESERVATION_LOCKED',
      'Una reservación ya pagada solo puede ser reprogramada por administración.',
    );
  }

  const nuevaCanchaId = dto.canchaId ?? reserva.canchaId;
  const cancha = db.canchas.find((c) => c.id === nuevaCanchaId);
  if (!cancha) {
    throw new MockHttpException(404, 'COURT_NOT_FOUND', 'La cancha indicada no existe.');
  }

  const nuevaFecha = dto.fecha ?? reserva.fecha;
  const nuevaHora = dto.horaInicio ?? reserva.horaInicio;
  const nuevasHoras = dto.cantidadHoras !== undefined ? Number(dto.cantidadHoras) : reserva.cantidadHoras;
  const estadoFinal = claims.rol === 'admin' && dto.estado ? dto.estado : (dto.estado === 'Cancelada' ? 'Cancelada' : reserva.estado);

  if (estadoFinal !== 'Cancelada') {
    const { horarioTexto } = validarTurnoYConflicto(
      cancha.id,
      nuevaFecha,
      nuevaHora,
      nuevasHoras,
      reserva.id,
    );
    reserva.horarioTexto = horarioTexto;
  }

  if (dto.nombreCliente !== undefined) reserva.nombreCliente = dto.nombreCliente.trim();
  if (dto.telefonoCliente !== undefined) reserva.telefonoCliente = dto.telefonoCliente.trim();

  reserva.canchaId = cancha.id;
  reserva.canchaNombre = cancha.nombre;
  reserva.disciplinaId = cancha.disciplinaId;
  reserva.disciplinaNombre = cancha.disciplinaNombre;
  reserva.fecha = nuevaFecha;
  reserva.horaInicio = nuevaHora;
  reserva.cantidadHoras = nuevasHoras;
  reserva.precioHora = cancha.precioHora;
  reserva.montoTotal = cancha.precioHora * nuevasHoras;
  reserva.estado = estadoFinal;

  guardarMockDb(db);
  return { ...reserva };
};

/**
 * Cancela una reservación liberando su cupo horario (Admin o propietario).
 *
 * @param headers - Cabeceras HTTP con Bearer token.
 * @param id - Código de la reservación.
 * @returns Reservación actualizada en estado `Cancelada`.
 */
export const mockCancelarReserva = (
  headers: Record<string, string | undefined>,
  id: string,
): ReservaItem => mockActualizarReserva(headers, id, { estado: 'Cancelada' });

/**
 * Elimina físicamente un registro de reservación (exclusivo `admin`).
 *
 * @param headers - Cabeceras HTTP con token de administrador.
 * @param id - Código de la reservación a eliminar.
 */
export const mockEliminarReserva = (
  headers: Record<string, string | undefined>,
  id: string,
): void => {
  verificarAutorizacionMock(headers, ['admin']);
  const db = leerMockDb();
  const indice = db.reservas.findIndex((r) => r.id === id);
  if (indice === -1) {
    throw new MockHttpException(404, 'RESERVATION_NOT_FOUND', 'Reservación no encontrada.');
  }
  db.reservas.splice(indice, 1);
  guardarMockDb(db);
};
