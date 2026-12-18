import { DISCIPLINAS_OPCIONES } from '@/data/deportes';
import type {
  ActualizarCanchaDto,
  CanchaTarifa,
  CrearCanchaDto,
} from '@/interfaces/cancha.interface';
import { guardarMockDb, leerMockDb } from '@/mocks/db.mock';
import { MockHttpException, verificarAutorizacionMock } from '@/mocks/jwt.mock';
import { normalizarTexto } from '@/utils/formato';

/**
 * Lista todas las canchas y sus tarifas horarias registradas en SportZone.
 *
 * @returns Arreglo de `CanchaTarifa` ordenado por disciplina y nombre.
 */
export const mockListarCanchas = (): CanchaTarifa[] => {
  const db = leerMockDb();
  return [...db.canchas];
};

/**
 * Crea una nueva cancha o área deportiva con su tarifa por hora (solo `admin`).
 *
 * @param headers - Cabeceras HTTP para verificar rol `admin`.
 * @param dto - Datos de la nueva cancha y precio.
 * @returns Entidad `CanchaTarifa` creada.
 */
export const mockCrearCancha = (
  headers: Record<string, string | undefined>,
  dto: CrearCanchaDto,
): CanchaTarifa => {
  verificarAutorizacionMock(headers, ['admin']);
  const db = leerMockDb();

  const nombreLimpio = dto.nombre.trim();
  if (db.canchas.some((c) => normalizarTexto(c.nombre) === normalizarTexto(nombreLimpio))) {
    throw new MockHttpException(
      409,
      'COURT_NAME_DUPLICATE',
      `Ya existe una cancha registrada con el nombre "${nombreLimpio}".`,
    );
  }

  const disciplinaInfo = DISCIPLINAS_OPCIONES.find((d) => d.id === dto.disciplinaId);
  if (!disciplinaInfo) {
    throw new MockHttpException(400, 'INVALID_DISCIPLINE', 'La disciplina seleccionada no es válida.');
  }

  const slugBase = normalizarTexto(nombreLimpio).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const nuevoId = db.canchas.some((c) => c.id === slugBase)
    ? `${slugBase}-${Date.now().toString(36).slice(-4)}`
    : slugBase || `cancha-${Date.now().toString(36)}`;

  const nueva: CanchaTarifa = {
    id: nuevoId,
    disciplinaId: dto.disciplinaId,
    disciplinaNombre: disciplinaInfo.nombre,
    nombre: nombreLimpio,
    precioHora: Math.round(Number(dto.precioHora)),
    activa: dto.activa,
    descripcion: dto.descripcion.trim(),
    actualizadoEn: new Date().toISOString(),
  };

  db.canchas.push(nueva);
  guardarMockDb(db);
  return { ...nueva };
};

/**
 * Actualiza los datos o el precio por hora de una cancha existente (solo `admin`).
 *
 * @param headers - Cabeceras HTTP para verificar rol `admin`.
 * @param id - Identificador de la cancha.
 * @param dto - Campos a modificar.
 * @returns Entidad `CanchaTarifa` actualizada.
 */
export const mockActualizarCancha = (
  headers: Record<string, string | undefined>,
  id: string,
  dto: ActualizarCanchaDto,
): CanchaTarifa => {
  verificarAutorizacionMock(headers, ['admin']);
  const db = leerMockDb();
  const cancha = db.canchas.find((c) => c.id === id);

  if (!cancha) {
    throw new MockHttpException(404, 'COURT_NOT_FOUND', 'No se encontró la cancha solicitada.');
  }

  if (dto.nombre !== undefined) {
    const nombreLimpio = dto.nombre.trim();
    const duplicada = db.canchas.some(
      (c) => c.id !== id && normalizarTexto(c.nombre) === normalizarTexto(nombreLimpio),
    );
    if (duplicada) {
      throw new MockHttpException(
        409,
        'COURT_NAME_DUPLICATE',
        `Otra cancha ya utiliza el nombre "${nombreLimpio}".`,
      );
    }
    cancha.nombre = nombreLimpio;
  }

  if (dto.disciplinaId !== undefined) {
    const disciplinaInfo = DISCIPLINAS_OPCIONES.find((d) => d.id === dto.disciplinaId);
    if (!disciplinaInfo) {
      throw new MockHttpException(400, 'INVALID_DISCIPLINE', 'Disciplina inválida.');
    }
    cancha.disciplinaId = dto.disciplinaId;
    cancha.disciplinaNombre = disciplinaInfo.nombre;
  }

  if (dto.precioHora !== undefined) {
    cancha.precioHora = Math.round(Number(dto.precioHora));
  }

  if (dto.activa !== undefined) {
    cancha.activa = dto.activa;
  }

  if (dto.descripcion !== undefined) {
    cancha.descripcion = dto.descripcion.trim();
  }

  cancha.actualizadoEn = new Date().toISOString();
  guardarMockDb(db);
  return { ...cancha };
};

/**
 * Elimina una cancha del catálogo si no posee reservaciones activas (solo `admin`).
 *
 * @param headers - Cabeceras HTTP para verificar rol `admin`.
 * @param id - Identificador de la cancha a eliminar.
 */
export const mockEliminarCancha = (
  headers: Record<string, string | undefined>,
  id: string,
): void => {
  verificarAutorizacionMock(headers, ['admin']);
  const db = leerMockDb();
  const indice = db.canchas.findIndex((c) => c.id === id);

  if (indice === -1) {
    throw new MockHttpException(404, 'COURT_NOT_FOUND', 'La cancha indicada no existe.');
  }

  const tieneReservasActivas = db.reservas.some(
    (r) => r.canchaId === id && r.estado !== 'Cancelada',
  );
  if (tieneReservasActivas) {
    throw new MockHttpException(
      409,
      'COURT_HAS_RESERVATIONS',
      'No se puede eliminar una cancha con reservaciones activas. Puedes desactivarla temporalmente.',
    );
  }

  db.canchas.splice(indice, 1);
  guardarMockDb(db);
};
