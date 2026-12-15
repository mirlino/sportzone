import type { RolUsuario, UsuarioSesion } from '@/interfaces/auth.interface';

/**
 *Registro interno de usuario que extiende el perfil público con hash/clave simulada.
 */
export interface UsuarioRegistroInterno extends UsuarioSesion {
  /** Contraseña almacenada únicamente en la capa mock para validación de credenciales. */
  passwordHash: string;
}

/**
 * DTO para crear un usuario desde el CRUD administrativo.
 */
export interface CrearUsuarioAdminDto {
  /** Nombre completo del usuario. */
  nombre: string;
  /** Correo electrónico único. */
  email: string;
  /** Teléfono de contacto. */
  telefono: string;
  /** Rol asignado (`admin` o `cliente`). */
  rol: RolUsuario;
  /** Estado de activación inicial. */
  activo: boolean;
  /** Contraseña inicial de acceso. */
  password: string;
}

/**
 * DTO para actualizar un usuario existente desde el CRUD administrativo.
 */
export interface ActualizarUsuarioAdminDto {
  /** Nombre completo actualizado. */
  nombre?: string;
  /** Correo electrónico actualizado. */
  email?: string;
  /** Teléfono actualizado. */
  telefono?: string;
  /** Rol actualizado. */
  rol?: RolUsuario;
  /** Estado activo/suspendido. */
  activo?: boolean;
  /** Nueva contraseña opcional (si se omite, conserva la actual). */
  password?: string;
}
