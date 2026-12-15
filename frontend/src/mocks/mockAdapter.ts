import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse } from '@/interfaces/api.interface';
import type { ActualizarPerfilDto, LoginDto, RegistroUsuarioDto } from '@/interfaces/auth.interface';
import type { ActualizarCanchaDto, CrearCanchaDto } from '@/interfaces/cancha.interface';
import type { ProcesarPagoDto } from '@/interfaces/pago.interface';
import type { ActualizarReservaDto, CrearReservaDto } from '@/interfaces/reserva.interface';
import type { ActualizarUsuarioAdminDto, CrearUsuarioAdminDto } from '@/interfaces/usuario.interface';
import {
  mockAuthActualizarPerfil,
  mockAuthLogin,
  mockAuthMe,
  mockAuthRefresh,
  mockAuthRegister,
} from '@/mocks/auth.mock';
import { restaurarSemillaMockDb } from '@/mocks/db.mock';
import { MockHttpException, verificarAutorizacionMock } from '@/mocks/jwt.mock';
import { mockListarPagos, mockProcesarPago } from '@/mocks/pagos.mock';
import {
  mockActualizarCancha,
  mockCrearCancha,
  mockEliminarCancha,
  mockListarCanchas,
} from '@/mocks/precios.mock';
import {
  mockActualizarReserva,
  mockCancelarReserva,
  mockCrearReserva,
  mockEliminarReserva,
  mockListarMisReservas,
  mockListarTodasReservas,
} from '@/mocks/reservas.mock';
import {
  mockActualizarUsuario,
  mockCrearUsuario,
  mockEliminarUsuario,
  mockListarUsuarios,
} from '@/mocks/usuarios.mock';

const LATENCIA_MOCK_MS = 120;

const esperarLatencia = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const parsearCuerpo = <T>(raw: unknown): T => {
  if (!raw) return {} as T;
  if (typeof raw === 'string') {
    return JSON.parse(raw) as T;
  }
  return raw as T;
};

const normalizarHeaders = (config: InternalAxiosRequestConfig): Record<string, string | undefined> => {
  if (!config.headers) return {};
  const json = typeof config.headers.toJSON === 'function'
    ? (config.headers.toJSON() as Record<string, unknown>)
    : (config.headers as unknown as Record<string, unknown>);

  const resultado: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(json)) {
    resultado[k] = v != null ? String(v) : undefined;
  }
  return resultado;
};

const envolverExito = <T>(
  config: InternalAxiosRequestConfig,
  status: number,
  data: T,
  message?: string,
): AxiosResponse<ApiResponse<T>> => ({
  data: {
    ok: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  },
  status,
  statusText: status === 201 ? 'Created' : 'OK',
  headers: { 'content-type': 'application/json' },
  config,
});

/**
 * Adaptador HTTP simulado para Axios que despacha peticiones `/api/*` hacia los módulos mock separados,
 * preservando el ciclo completo de Request/Response Interceptors y manejo de tokens JWT.
 *
 * @param config - Configuración interna de la solicitud Axios.
 * @returns Promesa con `AxiosResponse` o rechazo con `AxiosError` tipado.
 */
export const sportzoneMockAdapter: AxiosAdapter = async (config) => {
  await esperarLatencia(LATENCIA_MOCK_MS);

  const metodo = (config.method ?? 'get').toUpperCase();
  const urlCruda = (config.url ?? '/').replace(/^https?:\/\/[^/]+/, '');
  const path = (urlCruda.split('?')[0] ?? '/').replace(/\/+$/, '') || '/';
  const pathLower = path.toLowerCase();
  const headers = normalizarHeaders(config);

  try {
    // ======================== MÓDULO AUTH ========================
    if (metodo === 'POST' && pathLower === '/api/auth/login') {
      const res = mockAuthLogin(parsearCuerpo<LoginDto>(config.data));
      return envolverExito(config, 200, res, 'Sesión iniciada correctamente.');
    }

    if (metodo === 'POST' && pathLower === '/api/auth/register') {
      const res = mockAuthRegister(parsearCuerpo<RegistroUsuarioDto>(config.data));
      return envolverExito(config, 201, res, 'Cuenta creada con éxito.');
    }

    if (metodo === 'POST' && pathLower === '/api/auth/refresh') {
      const body = parsearCuerpo<{ refreshToken?: string }>(config.data);
      const tokens = mockAuthRefresh(body.refreshToken);
      return envolverExito(config, 200, tokens, 'Token renovado.');
    }

    if (metodo === 'GET' && pathLower === '/api/auth/me') {
      const usuario = mockAuthMe(headers);
      return envolverExito(config, 200, usuario);
    }

    if (metodo === 'PUT' && pathLower === '/api/auth/perfil') {
      const usuario = mockAuthActualizarPerfil(headers, parsearCuerpo<ActualizarPerfilDto>(config.data));
      return envolverExito(config, 200, usuario, 'Perfil actualizado.');
    }

    if (metodo === 'POST' && pathLower === '/api/auth/logout') {
      return envolverExito(config, 200, { loggedOut: true }, 'Sesión cerrada.');
    }

    // ======================== MÓDULO CANCHAS Y PRECIOS ========================
    if (metodo === 'GET' && path === '/api/canchas') {
      return envolverExito(config, 200, mockListarCanchas());
    }

    if (metodo === 'POST' && path === '/api/canchas') {
      const creada = mockCrearCancha(headers, parsearCuerpo<CrearCanchaDto>(config.data));
      return envolverExito(config, 201, creada, 'Cancha registrada.');
    }

    const matchCancha = /^\/api\/canchas\/([^/]+)$/.exec(path);
    if (matchCancha && matchCancha[1]) {
      const canchaId = decodeURIComponent(matchCancha[1]);
      if (metodo === 'PUT') {
        const actualizada = mockActualizarCancha(
          headers,
          canchaId,
          parsearCuerpo<ActualizarCanchaDto>(config.data),
        );
        return envolverExito(config, 200, actualizada, 'Tarifa actualizada.');
      }
      if (metodo === 'DELETE') {
        mockEliminarCancha(headers, canchaId);
        return envolverExito(config, 200, { deletedId: canchaId }, 'Cancha eliminada.');
      }
    }

    // ======================== MÓDULO RESERVACIONES ========================
    if (metodo === 'GET' && path === '/api/reservas') {
      return envolverExito(config, 200, mockListarTodasReservas(headers));
    }

    if (metodo === 'GET' && path === '/api/reservas/mias') {
      return envolverExito(config, 200, mockListarMisReservas(headers));
    }

    if (metodo === 'POST' && path === '/api/reservas') {
      const creada = mockCrearReserva(headers, parsearCuerpo<CrearReservaDto>(config.data));
      return envolverExito(config, 201, creada, 'Reservación creada.');
    }

    const matchCancelarReserva = /^\/api\/reservas\/([^/]+)\/cancelar$/.exec(path);
    if (matchCancelarReserva && matchCancelarReserva[1] && metodo === 'PATCH') {
      const reservaId = decodeURIComponent(matchCancelarReserva[1]);
      return envolverExito(config, 200, mockCancelarReserva(headers, reservaId), 'Reserva cancelada.');
    }

    const matchReserva = /^\/api\/reservas\/([^/]+)$/.exec(path);
    if (matchReserva && matchReserva[1]) {
      const reservaId = decodeURIComponent(matchReserva[1]);
      if (metodo === 'PUT') {
        const actualizada = mockActualizarReserva(
          headers,
          reservaId,
          parsearCuerpo<ActualizarReservaDto>(config.data),
        );
        return envolverExito(config, 200, actualizada, 'Reservación actualizada.');
      }
      if (metodo === 'DELETE') {
        mockEliminarReserva(headers, reservaId);
        return envolverExito(config, 200, { deletedId: reservaId }, 'Reservación eliminada.');
      }
    }

    // ======================== MÓDULO USUARIOS (ADMIN) ========================
    if (metodo === 'GET' && path === '/api/usuarios') {
      return envolverExito(config, 200, mockListarUsuarios(headers));
    }

    if (metodo === 'POST' && path === '/api/usuarios') {
      const creado = mockCrearUsuario(headers, parsearCuerpo<CrearUsuarioAdminDto>(config.data));
      return envolverExito(config, 201, creado, 'Usuario creado.');
    }

    const matchUsuario = /^\/api\/usuarios\/([^/]+)$/.exec(path);
    if (matchUsuario && matchUsuario[1]) {
      const userId = decodeURIComponent(matchUsuario[1]);
      if (metodo === 'PUT') {
        const actualizado = mockActualizarUsuario(
          headers,
          userId,
          parsearCuerpo<ActualizarUsuarioAdminDto>(config.data),
        );
        return envolverExito(config, 200, actualizado, 'Usuario actualizado.');
      }
      if (metodo === 'DELETE') {
        mockEliminarUsuario(headers, userId);
        return envolverExito(config, 200, { deletedId: userId }, 'Usuario eliminado.');
      }
    }

    // ======================== MÓDULO PAGOS ========================
    if (metodo === 'GET' && path === '/api/pagos') {
      return envolverExito(config, 200, mockListarPagos(headers));
    }

    if (metodo === 'POST' && path === '/api/pagos/procesar') {
      const pago = mockProcesarPago(headers, parsearCuerpo<ProcesarPagoDto>(config.data));
      return envolverExito(config, 201, pago, 'Pago aprobado.');
    }

    // ======================== UTILIDAD ADMIN RESET DEMO ========================
    if (metodo === 'POST' && path === '/api/admin/reset-demo') {
      verificarAutorizacionMock(headers, ['admin']);
      restaurarSemillaMockDb();
      return envolverExito(config, 200, { reset: true }, 'Datos de demostración restaurados.');
    }

    throw new MockHttpException(404, 'ENDPOINT_NOT_FOUND', `Ruta simulada no encontrada: ${metodo} ${path}`);
  } catch (err) {
    const httpErr =
      err instanceof MockHttpException
        ? err
        : new MockHttpException(500, 'INTERNAL_MOCK_ERROR', 'Error interno en la API simulada.');

    const response: AxiosResponse = {
      data: httpErr.payload,
      status: httpErr.payload.status,
      statusText: httpErr.payload.code,
      headers: new AxiosHeaders({ 'content-type': 'application/json' }),
      config,
    };

    throw new AxiosError(
      httpErr.payload.message,
      httpErr.payload.code,
      config,
      null,
      response,
    );
  }
};
