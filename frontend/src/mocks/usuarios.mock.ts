import type { UsuarioSesion } from '@/interfaces/auth.interface';
import type {
  ActualizarUsuarioAdminDto,
  CrearUsuarioAdminDto,
} from '@/interfaces/usuario.interface';
import { guardarMockDb, leerMockDb, sanitizarUsuario } from '@/mocks/db.mock';
import { MockHttpException, verificarAutorizacionMock } from '@/mocks/jwt.mock';

/**
 * Lista todos los usuarios registrados en el sistema (exclusivo `admin`).
 *
 * @param headers - Cabeceras HTTP con token de administrador.
 * @returns Arreglo de perfiles `UsuarioSesion` sin contraseñas.
 */
export const mockListarUsuarios = (
  headers: Record<string, string | undefined>,
): UsuarioSesion[] => {
  verificarAutorizacionMock(headers, ['admin']);
  const db = leerMockDb();
  return db.usuarios.map(sanitizarUsuario);
};

/**
 * Crea un nuevo usuario (administrador o cliente) desde el Dashboard Admin.
 *
 * @param headers - Cabeceras HTTP con token de administrador.
 * @param dto - Datos del usuario a crear.
 * @returns Perfil `UsuarioSesion` recién creado.
 */
export const mockCrearUsuario = (
  headers: Record<string, string | undefined>,
  dto: CrearUsuarioAdminDto,
): UsuarioSesion => {
  verificarAutorizacionMock(headers, ['admin']);
  const db = leerMockDb();
  const emailNormalizado = dto.email.trim().toLowerCase();

  if (db.usuarios.some((u) => u.email.toLowerCase() === emailNormalizado)) {
    throw new MockHttpException(
      409,
      'EMAIL_ALREADY_EXISTS',
      'Ya existe otro usuario con ese correo electrónico.',
    );
  }

  const prefijo = dto.rol === 'admin' ? 'USR-ADM' : 'USR-CLI';
  const nuevo = {
    id: `${prefijo}-${Date.now().toString(36).toUpperCase().slice(-5)}`,
    nombre: dto.nombre.trim(),
    email: emailNormalizado,
    telefono: dto.telefono.trim(),
    rol: dto.rol,
    activo: dto.activo,
    creadoEn: new Date().toISOString(),
    passwordHash: dto.password,
  };

  db.usuarios.unshift(nuevo);
  guardarMockDb(db);
  return sanitizarUsuario(nuevo);
};

/**
 * Actualiza un usuario existente en el sistema (exclusivo `admin`).
 *
 * @param headers - Cabeceras HTTP con token de administrador.
 * @param id - ID del usuario a modificar.
 * @param dto - Campos actualizados.
 * @returns Perfil `UsuarioSesion` actualizado.
 */
export const mockActualizarUsuario = (
  headers: Record<string, string | undefined>,
  id: string,
  dto: ActualizarUsuarioAdminDto,
): UsuarioSesion => {
  const adminClaims = verificarAutorizacionMock(headers, ['admin']);
  const db = leerMockDb();
  const usuario = db.usuarios.find((u) => u.id === id);

  if (!usuario) {
    throw new MockHttpException(404, 'USER_NOT_FOUND', 'El usuario indicado no existe.');
  }

  if (usuario.id === adminClaims.sub) {
    if (dto.activo === false) {
      throw new MockHttpException(
        400,
        'SELF_DISABLE_FORBIDDEN',
        'No puedes suspender tu propia cuenta de administrador en sesión.',
      );
    }
    if (dto.rol && dto.rol !== 'admin') {
      throw new MockHttpException(
        400,
        'SELF_DEMOTE_FORBIDDEN',
        'No puedes quitarte el rol de administrador mientras estás en sesión.',
      );
    }
  }

  if (dto.email !== undefined) {
    const emailNorm = dto.email.trim().toLowerCase();
    const duplicado = db.usuarios.some(
      (u) => u.id !== id && u.email.toLowerCase() === emailNorm,
    );
    if (duplicado) {
      throw new MockHttpException(
        409,
        'EMAIL_ALREADY_EXISTS',
        'Otro usuario ya tiene asignado ese correo electrónico.',
      );
    }
    usuario.email = emailNorm;
  }

  if (dto.nombre !== undefined) usuario.nombre = dto.nombre.trim();
  if (dto.telefono !== undefined) usuario.telefono = dto.telefono.trim();
  if (dto.rol !== undefined) usuario.rol = dto.rol;
  if (dto.activo !== undefined) usuario.activo = dto.activo;
  if (dto.password && dto.password.trim().length >= 6) {
    usuario.passwordHash = dto.password;
  }

  guardarMockDb(db);
  return sanitizarUsuario(usuario);
};

/**
 * Elimina un usuario del sistema validando que no sea el administrador activo.
 *
 * @param headers - Cabeceras HTTP con token de administrador.
 * @param id - ID del usuario a eliminar.
 */
export const mockEliminarUsuario = (
  headers: Record<string, string | undefined>,
  id: string,
): void => {
  const adminClaims = verificarAutorizacionMock(headers, ['admin']);
  if (adminClaims.sub === id) {
    throw new MockHttpException(
      400,
      'SELF_DELETE_FORBIDDEN',
      'No puedes eliminar tu propia cuenta activa.',
    );
  }

  const db = leerMockDb();
  const indice = db.usuarios.findIndex((u) => u.id === id);
  if (indice === -1) {
    throw new MockHttpException(404, 'USER_NOT_FOUND', 'El usuario no fue encontrado.');
  }

  db.usuarios.splice(indice, 1);
  guardarMockDb(db);
};
