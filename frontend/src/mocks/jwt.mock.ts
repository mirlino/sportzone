import type { ApiErrorPayload } from '@/interfaces/api.interface';
import type { AuthTokens, JwtClaims, RolUsuario, UsuarioSesion } from '@/interfaces/auth.interface';

const ACCESS_TTL_SECONDS = 15 * 60; // 15 minutos
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 días
const MOCK_SIGNATURE = 'sportzone-hs256-mock-sig';

/**
 * Codifica una cadena UTF-8 en formato Base64URL estándar para segmentos JWT.
 *
 * @param input - Texto JSON a codificar.
 * @returns Cadena codificada en Base64URL sin relleno `=`.
 */
const encodeBase64Url = (input: string): string => {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/**
 * Decodifica un segmento Base64URL de un token JWT a texto UTF-8.
 *
 * @param segment - Segmento Base64URL del token.
 * @returns Texto JSON decodificado.
 */
const decodeBase64Url = (segment: string): string => {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padding = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + padding);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

/**
 * Construye un token JWT simulado con estructura real `header.payload.signature`.
 *
 * @param usuario - Usuario autenticado para quien se emite el token.
 * @param type - Tipo de token (`access` o `refresh`).
 * @param ttlSeconds - Tiempo de vida del token en segundos.
 * @returns Cadena JWT firmada de forma simulada.
 */
export const firmarJwtMock = (
  usuario: UsuarioSesion,
  type: 'access' | 'refresh',
  ttlSeconds: number,
): string => {
  const ahora = Math.floor(Date.now() / 1000);
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const claims: JwtClaims = {
    sub: usuario.id,
    email: usuario.email,
    nombre: usuario.nombre,
    rol: usuario.rol,
    type,
    iat: ahora,
    exp: ahora + ttlSeconds,
  };
  const payload = encodeBase64Url(JSON.stringify(claims));
  const signature = encodeBase64Url(`${MOCK_SIGNATURE}:${usuario.id}:${type}:${claims.exp}`);
  return `${header}.${payload}.${signature}`;
};

/**
 * Emite un par completo de tokens (`accessToken` y `refreshToken`) para una sesión.
 *
 * @param usuario - Perfil del usuario autenticado.
 * @returns Objeto `AuthTokens` con ambos JWT y marca `expiresAt` en milisegundos.
 */
export const emitirParTokensMock = (usuario: UsuarioSesion): AuthTokens => {
  const accessToken = firmarJwtMock(usuario, 'access', ACCESS_TTL_SECONDS);
  const refreshToken = firmarJwtMock(usuario, 'refresh', REFRESH_TTL_SECONDS);
  return {
    accessToken,
    refreshToken,
    expiresAt: Date.now() + ACCESS_TTL_SECONDS * 1000,
  };
};

/**
 * Decodifica el payload de un token JWT sin lanzar excepciones no controladas.
 *
 * @param token - Cadena JWT `header.payload.signature`.
 * @returns Claims decodificados o `null` si el formato es inválido.
 */
export const decodificarJwtMock = (token: string | null | undefined): JwtClaims | null => {
  if (!token) return null;
  const partes = token.split('.');
  if (partes.length !== 3 || !partes[1]) return null;
  try {
    return JSON.parse(decodeBase64Url(partes[1])) as JwtClaims;
  } catch {
    return null;
  }
};

/**
 * Error tipado lanzado internamente por los endpoints simulados para producir respuestas HTTP.
 */
export class MockHttpException extends Error {
  public readonly payload: ApiErrorPayload;

  /**
   * @param status - Código de estado HTTP.
   * @param code - Identificador interno del error.
   * @param message - Mensaje descriptivo para el cliente.
   */
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'MockHttpException';
    this.payload = { ok: false, status, code, message };
  }
}

/**
 * Extrae y valida el token Bearer de las cabeceras HTTP de una petición simulada.
 *
 * @param headers - Mapa de cabeceras enviadas en la solicitud.
 * @param rolesPermitidos - Lista opcional de roles autorizados para el endpoint.
 * @returns Claims verificados del usuario autenticado.
 * @throws {MockHttpException} `401` si falta el token o expiró; `403` si el rol no tiene permisos.
 */
export const verificarAutorizacionMock = (
  headers: Record<string, string | undefined>,
  rolesPermitidos?: RolUsuario[],
): JwtClaims => {
  const authHeader = headers.authorization ?? headers.Authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new MockHttpException(
      401,
      'MISSING_TOKEN',
      'Debes iniciar sesión para acceder a este recurso protegido.',
    );
  }

  const token = authHeader.slice(7).trim();
  const claims = decodificarJwtMock(token);
  if (!claims || claims.type !== 'access') {
    throw new MockHttpException(401, 'INVALID_TOKEN', 'El token de sesión no es válido.');
  }

  const ahora = Math.floor(Date.now() / 1000);
  if (claims.exp <= ahora) {
    throw new MockHttpException(401, 'TOKEN_EXPIRED', 'El token de acceso ha expirado.');
  }

  if (rolesPermitidos && rolesPermitidos.length > 0 && !rolesPermitidos.includes(claims.rol)) {
    throw new MockHttpException(
      403,
      'FORBIDDEN_ROLE',
      'No cuentas con permisos suficientes para realizar esta operación.',
    );
  }

  return claims;
};
