import type { ApiResponse } from '@/interfaces/api.interface';
import type {
  ActualizarPerfilDto,
  AuthSessionResponse,
  AuthTokens,
  LoginDto,
  RegistroUsuarioDto,
  UsuarioSesion,
} from '@/interfaces/auth.interface';
import { apiClient } from '@/services/http/apiClient';

/**
 * Desempaqueta respuestas envueltas en `ApiResponse<T>` (`{ ok, data }`) o directas `T`.
 */
const extraerPayload = <T>(body: ApiResponse<T> | T): T => {
  if (body && typeof body === 'object' && 'data' in body && (body as ApiResponse<T>).data !== undefined) {
    return (body as ApiResponse<T>).data;
  }
  return body as T;
};

/**
 * Servicio de autenticación y gestión de perfil del usuario en sesión (`/api/Auth/*`).
 */
export const authService = {
  /**
   * Inicia sesión con correo y contraseña y obtiene el perfil junto al par de tokens JWT.
   *
   * @param credenciales - Correo electrónico y contraseña.
   * @returns Respuesta `AuthSessionResponse`.
   */
  async login(credenciales: LoginDto): Promise<AuthSessionResponse> {
    const { data } = await apiClient.post<ApiResponse<AuthSessionResponse> | AuthSessionResponse>(
      '/api/Auth/login',
      credenciales,
    );
    return extraerPayload(data);
  },

  /**
   * Registra una nueva cuenta de cliente en `POST /api/Auth/register` y devuelve su sesión autenticada.
   *
   * @param payload - Datos de registro del nuevo usuario.
   * @returns Respuesta `AuthSessionResponse`.
   */
  async registrar(payload: RegistroUsuarioDto): Promise<AuthSessionResponse> {
    const { data } = await apiClient.post<ApiResponse<AuthSessionResponse> | AuthSessionResponse>(
      '/api/Auth/register',
      payload,
    );
    return extraerPayload(data);
  },

  /**
   * Consulta el perfil del usuario autenticado validando su token JWT activo.
   *
   * @returns Perfil `UsuarioSesion`.
   */
  async obtenerPerfilActual(): Promise<UsuarioSesion> {
    const { data } = await apiClient.get<ApiResponse<UsuarioSesion> | UsuarioSesion>('/api/Auth/me');
    return extraerPayload(data);
  },

  /**
   * Actualiza los datos de contacto del usuario autenticado.
   *
   * @param payload - Nombre y teléfono actualizados.
   * @returns Perfil `UsuarioSesion` modificado.
   */
  async actualizarPerfil(payload: ActualizarPerfilDto): Promise<UsuarioSesion> {
    const { data } = await apiClient.put<ApiResponse<UsuarioSesion> | UsuarioSesion>(
      '/api/Auth/perfil',
      payload,
    );
    return extraerPayload(data);
  },

  /**
   * Solicita explícitamente la renovación del par de tokens JWT usando el `refreshToken`.
   *
   * @param refreshToken - Refresh token vigente.
   * @returns Nuevo par `AuthTokens`.
   */
  async refrescarTokens(refreshToken: string): Promise<AuthTokens> {
    const { data } = await apiClient.post<ApiResponse<AuthTokens> | AuthTokens>(
      '/api/Auth/refresh',
      { refreshToken },
    );
    return extraerPayload(data);
  },

  /**
   * Notifica el cierre de sesión al endpoint de autenticación.
   */
  async logout(): Promise<void> {
    await apiClient.post('/api/Auth/logout');
  },
};
