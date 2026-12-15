import type { ApiResponse } from '@/interfaces/api.interface';
import type { UsuarioSesion } from '@/interfaces/auth.interface';
import type {
  ActualizarUsuarioAdminDto,
  CrearUsuarioAdminDto,
} from '@/interfaces/usuario.interface';
import { apiClient } from '@/services/http/apiClient';

/**
 * Servicio HTTP para administración CRUD de usuarios y restauración de entorno demo.
 */
export const usuariosService = {
  /**
   * Lista todos los usuarios registrados en la plataforma (requiere rol `admin`).
   *
   * @returns Lista de perfiles `UsuarioSesion`.
   */
  async listar(): Promise<UsuarioSesion[]> {
    const { data } = await apiClient.get<ApiResponse<UsuarioSesion[]>>('/api/usuarios');
    return data.data;
  },

  /**
   * Registra un nuevo usuario con rol `admin` o `cliente` (requiere rol `admin`).
   *
   * @param payload - Datos y credenciales iniciales del usuario.
   * @returns Perfil `UsuarioSesion` creado.
   */
  async crear(payload: CrearUsuarioAdminDto): Promise<UsuarioSesion> {
    const { data } = await apiClient.post<ApiResponse<UsuarioSesion>>('/api/usuarios', payload);
    return data.data;
  },

  /**
   * Actualiza datos, rol o estado activo de un usuario existente (requiere rol `admin`).
   *
   * @param id - ID del usuario.
   * @param payload - Campos a modificar.
   * @returns Perfil `UsuarioSesion` modificado.
   */
  async actualizar(id: string, payload: ActualizarUsuarioAdminDto): Promise<UsuarioSesion> {
    const { data } = await apiClient.put<ApiResponse<UsuarioSesion>>(
      `/api/usuarios/${encodeURIComponent(id)}`,
      payload,
    );
    return data.data;
  },

  /**
   * Elimina un usuario del sistema (requiere rol `admin`).
   *
   * @param id - ID del usuario a eliminar.
   */
  async eliminar(id: string): Promise<void> {
    await apiClient.delete(`/api/usuarios/${encodeURIComponent(id)}`);
  },

  /**
   * Restaura todos los datos de demostración a su semilla inicial (requiere rol `admin`).
   */
  async restaurarDatosDemo(): Promise<void> {
    await apiClient.post('/api/admin/reset-demo');
  },
};
