import type { UsuarioSesion } from '@/interfaces/auth.interface';
import type { CanchaTarifa } from '@/interfaces/cancha.interface';
import type { TransaccionPago } from '@/interfaces/pago.interface';
import type { ReservaItem } from '@/interfaces/reserva.interface';
import type { UsuarioRegistroInterno } from '@/interfaces/usuario.interface';
import { obtenerFechaHoyISO } from '@/utils/formato';

const DB_STORAGE_KEY = 'sportzone_mock_db_v1';

/**
 * Esquema completo de la base de datos local simulada de SportZone.
 */
export interface SportZoneMockDb {
  usuarios: UsuarioRegistroInterno[];
  canchas: CanchaTarifa[];
  reservas: ReservaItem[];
  pagos: TransaccionPago[];
}

/**
 * Genera una fecha ISO relativa al día actual para datos semilla siempre vigentes.
 *
 * @param diasOffset - Cantidad de días a sumar al día actual.
 * @returns Fecha en formato `YYYY-MM-DD`.
 */
const fechaRelativaISO = (diasOffset: number): string => {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + diasOffset);
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
};

/**
 * Construye el estado semilla inicial alineado con el esquema SQL de SportZone.
 *
 * @returns Instancia fresca de `SportZoneMockDb`.
 */
export const crearSemillaMockDb = (): SportZoneMockDb => {
  const hoy = obtenerFechaHoyISO();
  const manana = fechaRelativaISO(1);
  const pasadoManana = fechaRelativaISO(2);
  const ahoraIso = new Date().toISOString();

  return {
    usuarios: [
      {
        id: 'USR-ADMIN-01',
        nombre: 'Administrador SportZone',
        email: 'admin@sportzone.do',
        telefono: '809-555-0100',
        rol: 'admin',
        activo: true,
        creadoEn: '2026-01-10T12:00:00.000Z',
        passwordHash: 'Administrator01!',
      },
      {
        id: 'USR-CLI-01',
        nombre: 'Luis Ramírez',
        email: 'luis@sportzone.do',
        telefono: '809-555-0148',
        rol: 'cliente',
        activo: true,
        creadoEn: '2026-02-14T15:30:00.000Z',
        passwordHash: 'Cliente123*',
      },
      {
        id: 'USR-CLI-02',
        nombre: 'María Fernanda Gómez',
        email: 'maria@sportzone.do',
        telefono: '829-555-0192',
        rol: 'cliente',
        activo: true,
        creadoEn: '2026-03-05T10:15:00.000Z',
        passwordHash: 'Cliente123*',
      },
      {
        id: 'USR-CLI-03',
        nombre: 'Carlos Manuel Peña',
        email: 'carlos@sportzone.do',
        telefono: '849-555-0274',
        rol: 'cliente',
        activo: true,
        creadoEn: '2026-04-20T18:00:00.000Z',
        passwordHash: 'Cliente123*',
      },
    ],
    canchas: [
      {
        id: 'futbol-5',
        disciplinaId: 'futbol-sintetico',
        disciplinaNombre: 'Fútbol Sintético',
        nombre: 'Fútbol 5',
        precioHora: 2000,
        activa: true,
        descripcion: 'Cancha sintética FIFA Quality ideal para partidos rápidos 5 vs 5 con iluminación LED.',
        actualizadoEn: ahoraIso,
      },
      {
        id: 'futbol-7',
        disciplinaId: 'futbol-sintetico',
        disciplinaNombre: 'Fútbol Sintético',
        nombre: 'Fútbol 7',
        precioHora: 3200,
        activa: true,
        descripcion: 'Cancha amplia de grama sintética para torneos y encuentros 7 vs 7.',
        actualizadoEn: ahoraIso,
      },
      {
        id: 'baloncesto',
        disciplinaId: 'baloncesto',
        disciplinaNombre: 'Baloncesto',
        nombre: 'Baloncesto',
        precioHora: 1800,
        activa: true,
        descripcion: 'Cancha reglamentaria techada con tableros de cristal templado y marcación oficial.',
        actualizadoEn: ahoraIso,
      },
      {
        id: 'voleibol',
        disciplinaId: 'voleibol',
        disciplinaNombre: 'Voleibol',
        nombre: 'Voleibol',
        precioHora: 1500,
        activa: true,
        descripcion: 'Área habilitada para voleibol indoor y modalidad recreativa en arena.',
        actualizadoEn: ahoraIso,
      },
      {
        id: 'golf',
        disciplinaId: 'golf',
        disciplinaNombre: 'Golf',
        nombre: 'Golf',
        precioHora: 1200,
        activa: true,
        descripcion: 'Bahías de práctica Driving Range y circuito de Mini-Golf familiar.',
        actualizadoEn: ahoraIso,
      },
    ],
    reservas: [
      {
        id: 'SZ-1001',
        usuarioId: 'USR-CLI-01',
        nombreCliente: 'Luis Ramírez',
        telefonoCliente: '809-555-0148',
        emailCliente: 'luis@sportzone.do',
        disciplinaId: 'futbol-sintetico',
        disciplinaNombre: 'Fútbol Sintético',
        canchaId: 'futbol-5',
        canchaNombre: 'Fútbol 5',
        fecha: manana,
        horaInicio: '19:00',
        cantidadHoras: 2,
        horarioTexto: '7:00 p. m. a 9:00 p. m.',
        precioHora: 2000,
        montoTotal: 4000,
        estado: 'Pendiente',
        creadaEn: ahoraIso,
      },
      {
        id: 'SZ-1002',
        usuarioId: 'USR-CLI-01',
        nombreCliente: 'Luis Ramírez',
        telefonoCliente: '809-555-0148',
        emailCliente: 'luis@sportzone.do',
        disciplinaId: 'golf',
        disciplinaNombre: 'Golf',
        canchaId: 'golf',
        canchaNombre: 'Golf',
        fecha: pasadoManana,
        horaInicio: '10:00',
        cantidadHoras: 2,
        horarioTexto: '10:00 a. m. a 12:00 p. m.',
        precioHora: 1200,
        montoTotal: 2400,
        estado: 'Pagada',
        referenciaPago: 'PAY-104820',
        creadaEn: ahoraIso,
      },
      {
        id: 'SZ-1003',
        usuarioId: 'USR-CLI-02',
        nombreCliente: 'María Fernanda Gómez',
        telefonoCliente: '829-555-0192',
        emailCliente: 'maria@sportzone.do',
        disciplinaId: 'baloncesto',
        disciplinaNombre: 'Baloncesto',
        canchaId: 'baloncesto',
        canchaNombre: 'Baloncesto',
        fecha: hoy,
        horaInicio: '17:00',
        cantidadHoras: 2,
        horarioTexto: '5:00 p. m. a 7:00 p. m.',
        precioHora: 1800,
        montoTotal: 3600,
        estado: 'Confirmada',
        creadaEn: ahoraIso,
      },
      {
        id: 'SZ-1004',
        usuarioId: 'USR-CLI-03',
        nombreCliente: 'Carlos Manuel Peña',
        telefonoCliente: '849-555-0274',
        emailCliente: 'carlos@sportzone.do',
        disciplinaId: 'voleibol',
        disciplinaNombre: 'Voleibol',
        canchaId: 'voleibol',
        canchaNombre: 'Voleibol',
        fecha: manana,
        horaInicio: '16:00',
        cantidadHoras: 3,
        horarioTexto: '4:00 p. m. a 7:00 p. m.',
        precioHora: 1500,
        montoTotal: 4500,
        estado: 'Pagada',
        referenciaPago: 'PAY-104821',
        creadaEn: ahoraIso,
      },
    ],
    pagos: [
      {
        id: 'PAY-104820',
        reservaId: 'SZ-1002',
        usuarioId: 'USR-CLI-01',
        monto: 2400,
        metodo: 'tarjeta',
        titular: 'LUIS RAMIREZ',
        mascaraCuenta: '•••• 4242',
        estado: 'Aprobado',
        codigoAutorizacion: 'AUTH-994120',
        fechaPago: ahoraIso,
      },
      {
        id: 'PAY-104821',
        reservaId: 'SZ-1004',
        usuarioId: 'USR-CLI-03',
        monto: 4500,
        metodo: 'transferencia',
        titular: 'CARLOS MANUEL PENA',
        mascaraCuenta: 'REF-BHD-7781',
        estado: 'Aprobado',
        codigoAutorizacion: 'AUTH-882310',
        fechaPago: ahoraIso,
      },
    ],
  };
};

let cacheDbMemoria: SportZoneMockDb | null = null;

/**
 * Obtiene la instancia actual de la base de datos simulada desde memoria o `localStorage`.
 *
 * @returns Estado mutable actual de `SportZoneMockDb`.
 */
export const leerMockDb = (): SportZoneMockDb => {
  if (cacheDbMemoria) return cacheDbMemoria;

  if (typeof window !== 'undefined') {
    try {
      const guardado = window.localStorage.getItem(DB_STORAGE_KEY);
      if (guardado) {
        cacheDbMemoria = JSON.parse(guardado) as SportZoneMockDb;
        return cacheDbMemoria;
      }
    } catch {
      // Si el JSON fue alterado manualmente, recrear semilla limpia
    }
  }

  cacheDbMemoria = crearSemillaMockDb();
  guardarMockDb(cacheDbMemoria);
  return cacheDbMemoria;
};

/**
 * Persiste los cambios de la base de datos simulada en `localStorage`.
 *
 * @param db - Estado actualizado de `SportZoneMockDb`.
 */
export const guardarMockDb = (db: SportZoneMockDb): void => {
  cacheDbMemoria = db;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignorar errores de almacenamiento privado restringido
    }
  }
};

/**
 * Restaura la base de datos simulada a sus valores semilla originales.
 *
 * @returns Nueva instancia reiniciada de `SportZoneMockDb`.
 */
export const restaurarSemillaMockDb = (): SportZoneMockDb => {
  const fresca = crearSemillaMockDb();
  guardarMockDb(fresca);
  return fresca;
};

/**
 * Elimina campos sensibles (`passwordHash`) antes de exponer un usuario por API.
 *
 * @param interno - Registro completo almacenado en la BD simulada.
 * @returns Objeto seguro `UsuarioSesion`.
 */
export const sanitizarUsuario = (interno: UsuarioRegistroInterno): UsuarioSesion => ({
  id: interno.id,
  nombre: interno.nombre,
  email: interno.email,
  telefono: interno.telefono,
  rol: interno.rol,
  activo: interno.activo,
  creadoEn: interno.creadoEn,
});
