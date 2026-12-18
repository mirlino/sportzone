import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorPayload, ApiResponse } from '@/interfaces/api.interface';
import type { AuthTokens } from '@/interfaces/auth.interface';
import { extraerErrorApi } from '@/services/http/apiClient';
import { tokenStorage } from '@/services/http/tokenStorage';

interface SolicitudConReintento extends InternalAxiosRequestConfig {
  _retryAfterRefresh?: boolean;
}

interface OpcionesInterceptorJwt {
  /** Callback ejecutado cuando la sesión expira definitivamente y no puede renovarse. */
  onSesionExpirada?: () => void;
}

const RUTAS_SIN_REINTENTO = ['/api/auth/login', '/api/auth/register', '/api/auth/refresh'];

let promesaRefreshEnCurso: Promise<AuthTokens> | null = null;
let interceptorRegistrado = false;

/**
 * Configura los interceptores HTTP de entrada y salida para el manejo automático de JWT:
 * 1. **Request Interceptor**: adjunta `Authorization: Bearer <accessToken>` y trazabilidad `X-Request-Id`.
 * 2. **Response Interceptor**: detecta errores `401` por expiración, sincroniza una única petición de
 *    renovación (`/api/Auth/refresh`) para todas las solicitudes en vuelo y reintenta transparentemente;
 *    si el refresh token también expiró, limpia credenciales e invoca `onSesionExpirada`.
 *
 * @param client - Instancia de Axios sobre la cual instalar los interceptores.
 * @param opciones - Callbacks opcionales de ciclo de vida de sesión.
 */
export const configurarInterceptorJwt = (
  client: AxiosInstance,
  opciones: OpcionesInterceptorJwt = {},
): void => {
  if (interceptorRegistrado) return;
  interceptorRegistrado = true;

  client.interceptors.request.use((config) => {
    const tokens = tokenStorage.obtenerTokens();
    const urlLower = (config.url ?? '').toLowerCase();
    const esEndpointPublicoAuth =
      urlLower.includes('/api/auth/login') ||
      urlLower.includes('/api/auth/register') ||
      urlLower.includes('/api/auth/refresh');

    if (tokens?.accessToken && !esEndpointPublicoAuth) {
      config.headers.set('Authorization', `Bearer ${tokens.accessToken}`);
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError<ApiErrorPayload>) => {
      const originalRequest = error.config as SolicitudConReintento | undefined;
      const status = error.response?.status;
      const urlLower = (originalRequest?.url ?? '').toLowerCase();
      const esRutaExcluida = RUTAS_SIN_REINTENTO.some((ruta) => urlLower.includes(ruta));

      if (status === 401 && originalRequest && !originalRequest._retryAfterRefresh && !esRutaExcluida) {
        const tokensActuales = tokenStorage.obtenerTokens();

        if (tokensActuales?.refreshToken) {
          originalRequest._retryAfterRefresh = true;

          try {
            if (!promesaRefreshEnCurso) {
              promesaRefreshEnCurso = client
                .post<ApiResponse<AuthTokens> | AuthTokens>('/api/Auth/refresh', {
                  refreshToken: tokensActuales.refreshToken,
                })
                .then((res) => {
                  const body = res.data;
                  const tokens =
                    body && typeof body === 'object' && 'data' in body
                      ? (body as ApiResponse<AuthTokens>).data
                      : (body as AuthTokens);
                  tokenStorage.guardarTokens(tokens);
                  return tokens;
                })
                .finally(() => {
                  promesaRefreshEnCurso = null;
                });
            }

            const nuevosTokens = await promesaRefreshEnCurso;
            originalRequest.headers.set('Authorization', `Bearer ${nuevosTokens.accessToken}`);
            return await client(originalRequest);
          } catch (refreshError) {
            tokenStorage.limpiarTokens();
            opciones.onSesionExpirada?.();
            return Promise.reject(extraerErrorApi(refreshError));
          }
        }

        tokenStorage.limpiarTokens();
        opciones.onSesionExpirada?.();
      }

      return Promise.reject(extraerErrorApi(error));
    },
  );
};
