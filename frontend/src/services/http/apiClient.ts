import axios, { AxiosError } from 'axios';
import type { ApiErrorPayload } from '@/interfaces/api.interface';
import { sportzoneMockAdapter } from '@/mocks/mockAdapter';

const DEFAULT_API_BASE_URL = 'https://localhost:7200';

/**
 * Normaliza la URL base del backend eliminando barras finales `/` y un sufijo `/api` accidental
 * para evitar rutas duplicadas como `/api/api/Auth/register`.
 *
 * @param rawUrl - Valor configurado en `VITE_API_BASE_URL`.
 * @returns URL base limpia lista para Axios.
 */
const resolverBaseUrl = (rawUrl: string | undefined, usarMock: boolean): string => {
  if (usarMock) return '';
  const candidata = (rawUrl ?? '').trim() || DEFAULT_API_BASE_URL;
  return candidata.replace(/\/+$/, '').replace(/\/api$/i, '');
};

interface AspNetProblemDetails extends Partial<ApiErrorPayload> {
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

/**
 * Error normalizado de cliente HTTP que expone código de estado y mensaje listo para UI.
 */
export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  /**
   * @param message - Mensaje legible para el usuario.
   * @param status - Código HTTP devuelto.
   * @param code - Código identificador del fallo.
   */
  constructor(message: string, status = 500, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Convierte cualquier excepción de Axios (incluyendo `ApiErrorPayload` y `ProblemDetails` de ASP.NET Core)
 * en una instancia consistente de `ApiClientError`.
 *
 * @param error - Error capturado en una llamada HTTP.
 * @returns Instancia normalizada de `ApiClientError`.
 */
export const extraerErrorApi = (error: unknown): ApiClientError => {
  if (error instanceof ApiClientError) return error;

  if (error instanceof AxiosError) {
    const data = error.response?.data as AspNetProblemDetails | undefined;
    const status = data?.status ?? error.response?.status ?? 500;
    const code = data?.code ?? error.code ?? 'HTTP_ERROR';

    const primerErrorValidacion = data?.errors
      ? Object.values(data.errors).flat().find(Boolean)
      : undefined;

    const esTimeout =
      error.code === 'ECONNABORTED' || /timeout/i.test(error.message ?? '');

    const message =
      data?.message ||
      primerErrorValidacion ||
      data?.detail ||
      data?.title ||
      (esTimeout
        ? 'El servidor API (https://localhost:7200) tardó demasiado en responder. Verifica que sportzoneAPI esté ejecutándose, que no esté detenido en un breakpoint y que el servicio de SQL Server esté iniciado.'
        : error.code === 'ERR_NETWORK'
          ? 'No se pudo conectar con https://localhost:7200. Verifica que sportzoneAPI esté encendido, el certificado HTTPS de desarrollo sea confiable (dotnet dev-certs https --trust) y CORS permita http://localhost:3000.'
          : error.message) ||
      'No se pudo completar la comunicación con el servidor.';

    return new ApiClientError(message, status, code);
  }

  if (error instanceof Error) {
    return new ApiClientError(error.message);
  }

  return new ApiClientError('Ocurrió un error inesperado.');
};

const usarMockApi = String(import.meta.env.VITE_USE_MOCK_API ?? 'false').toLowerCase() === 'true';

/**
 * Instancia central de Axios apuntando al backend `sportzoneAPI` (`https://localhost:7200`)
 * o al adaptador mock cuando `VITE_USE_MOCK_API=true`.
 */
export const apiClient = axios.create({
  baseURL: resolverBaseUrl(import.meta.env.VITE_API_BASE_URL, usarMockApi),
  timeout: 35_000,
  ...(usarMockApi ? { adapter: sportzoneMockAdapter } : {}),
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});
