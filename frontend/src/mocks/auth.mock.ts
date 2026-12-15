import type {
  ActualizarPerfilDto,
  AuthSessionResponse,
  AuthTokens,
  LoginDto,
  RegistroUsuarioDto,
  UsuarioSesion,
} from '@/interfaces/auth.interface';
import { guardarMockDb, leerMockDb, sanitizarUsuario } from '@/mocks/db.mock';
import {
  decodificarJwtMock,
  emitirParTokensMock,
  MockHttpException,
  verificarAutorizacionMock,
} from '@/mocks/jwt.mock';

/**
 * Valida credenciales de usuario y emite un par de tokens JWT.
 *
 * @param dto - Correo y contraseña enviados desde el formulario de Login.
 * @returns Perfil público del usuario y tokens JWT vigentes.
 * @throws {MockHttpException} `401` si las credenciales son incorrectas o `403` si la cuenta está suspendida.
 */
export const mockAuthLogin = (dto: LoginDto): AuthSessionResponse => {
  const db = leerMockDb();
  const emailNormalizado = dto.email.trim().toLowerCase();
  const encontrado = db.usuarios.find((u) => u.email.toLowerCase() === emailNormalizado);

  if (!encontrado || encontrado.passwordHash !== dto.password) {
    throw new MockHttpException(
      401,
      'INVALID_CREDENTIALS',
      'Correo electrónico o contraseña incorrectos.',
    );
  }

  if (!encontrado.activo) {
    throw new MockHttpException(
      403,
      'USER_DISABLED',
      'Esta cuenta se encuentra suspendida. Contacta a la administración de SportZone.',
    );
  }

  const usuario = sanitizarUsuario(encontrado);
  const tokens = emitirParTokensMock(usuario);
  return { usuario, tokens };
};

/**
 * Registra una nueva cuenta de rol `cliente` e inicia sesión automáticamente.
 *
 * @param dto - Datos del nuevo cliente.
 * @returns Perfil creado y tokens JWT emitidos.
 * @throws {MockHttpException} `409` si el correo electrónico ya se encuentra registrado.
 */
export const mockAuthRegister = (dto: RegistroUsuarioDto): AuthSessionResponse => {
  const db = leerMockDb();
  const emailNormalizado = dto.email.trim().toLowerCase();

  if (db.usuarios.some((u) => u.email.toLowerCase() === emailNormalizado)) {
    throw new MockHttpException(
      409,
      'EMAIL_ALREADY_EXISTS',
      'Ya existe una cuenta registrada con ese correo electrónico.',
    );
  }

  const nuevoInterno = {
    id: `USR-CLI-${Date.now().toString(36).toUpperCase()}`,
    nombre: dto.nombre.trim(),
    email: emailNormalizado,
    telefono: dto.telefono.trim(),
    rol: 'cliente' as const,
    activo: true,
    creadoEn: new Date().toISOString(),
    passwordHash: dto.password,
  };

  db.usuarios.unshift(nuevoInterno);
  guardarMockDb(db);

  const usuario = sanitizarUsuario(nuevoInterno);
  const tokens = emitirParTokensMock(usuario);
  return { usuario, tokens };
};

/**
 * Renueva el par de tokens JWT utilizando un `refreshToken` válido.
 *
 * @param refreshToken - Token de refresco almacenado por el cliente.
 * @returns Nuevo par `AuthTokens` actualizado.
 * @throws {MockHttpException} `401` si el `refreshToken` es inválido o expiró.
 */
export const mockAuthRefresh = (refreshToken: string | undefined): AuthTokens => {
  const claims = decodificarJwtMock(refreshToken);
  const ahora = Math.floor(Date.now() / 1000);

  if (!claims || claims.type !== 'refresh' || claims.exp <= ahora) {
    throw new MockHttpException(
      401,
      'REFRESH_EXPIRED',
      'La sesión expiró. Por favor inicia sesión nuevamente.',
    );
  }

  const db = leerMockDb();
  const registro = db.usuarios.find((u) => u.id === claims.sub);
  if (!registro || !registro.activo) {
    throw new MockHttpException(401, 'USER_UNAVAILABLE', 'El usuario ya no está activo.');
  }

  return emitirParTokensMock(sanitizarUsuario(registro));
};

/**
 * Devuelve el perfil actual del usuario a partir del JWT enviado en `Authorization`.
 *
 * @param headers - Cabeceras HTTP de la petición.
 * @returns Perfil actualizado `UsuarioSesion`.
 */
export const mockAuthMe = (headers: Record<string, string | undefined>): UsuarioSesion => {
  const claims = verificarAutorizacionMock(headers);
  const db = leerMockDb();
  const registro = db.usuarios.find((u) => u.id === claims.sub);

  if (!registro || !registro.activo) {
    throw new MockHttpException(401, 'SESSION_INVALID', 'La cuenta asociada ya no está disponible.');
  }

  return sanitizarUsuario(registro);
};

/**
 * Actualiza el nombre y teléfono del usuario autenticado en sesión.
 *
 * @param headers - Cabeceras HTTP con el Bearer token.
 * @param dto - Datos actualizados del perfil.
 * @returns Perfil actualizado `UsuarioSesion`.
 */
export const mockAuthActualizarPerfil = (
  headers: Record<string, string | undefined>,
  dto: ActualizarPerfilDto,
): UsuarioSesion => {
  const claims = verificarAutorizacionMock(headers);
  const db = leerMockDb();
  const indice = db.usuarios.findIndex((u) => u.id === claims.sub);

  if (indice === -1) {
    throw new MockHttpException(404, 'USER_NOT_FOUND', 'Usuario no encontrado.');
  }

  const actual = db.usuarios[indice];
  if (!actual) {
    throw new MockHttpException(404, 'USER_NOT_FOUND', 'Usuario no encontrado.');
  }

  actual.nombre = dto.nombre.trim();
  actual.telefono = dto.telefono.trim();
  guardarMockDb(db);

  return sanitizarUsuario(actual);
};
