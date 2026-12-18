/**
 * Roles de acceso soportados dentro de la plataforma SportZone.
 * - `admin`: acceso total al Dashboard Administrativo y gestión propia.
 * - `cliente`: acceso al módulo de sesión personal y gestión de sus reservaciones.
 */
export type RolUsuario = 'admin' | 'cliente';

/**
 * Representación pública y segura del usuario autenticado en sesión (sin contraseña).
 */
export interface UsuarioSesion {
  /** Identificador único del usuario. */
  id: string;
  /** Nombre completo del usuario o responsable. */
  nombre: string;
  /** Correo electrónico único utilizado para autenticación. */
  email: string;
  /** Número telefónico de contacto. */
  telefono: string;
  /** Rol asignado para control de autorización en rutas y endpoints. */
  rol: RolUsuario;
  /** Indica si la cuenta se encuentra habilitada para operar. */
  activo: boolean;
  /** Fecha de registro en formato ISO-8601. */
  creadoEn: string;
}

/**
 * Claims estándar contenidos dentro del payload codificado del JWT.
 */
export interface JwtClaims {
  /** Subject: identificador único del usuario (`UsuarioSesion.id`). */
  sub: string;
  /** Correo electrónico del titular del token. */
  email: string;
  /** Nombre para visualización rápida. */
  nombre: string;
  /** Rol de autorización embebido en el token. */
  rol: RolUsuario;
  /** Tipo de token emitido (`access` o `refresh`). */
  type: 'access' | 'refresh';
  /** Issued At: instante de emisión en segundos UNIX. */
  iat: number;
  /** Expiration Time: instante de expiración en segundos UNIX. */
  exp: number;
}

/**
 * Par de tokens JWT emitidos al autenticar o refrescar la sesión.
 */
export interface AuthTokens {
  /** Token de corta duración enviado en el encabezado `Authorization: Bearer`. */
  accessToken: string;
  /** Token de renovación utilizado por el interceptor ante respuestas `401`. */
  refreshToken: string;
  /** Fecha/hora de expiración del `accessToken` en milisegundos UNIX. */
  expiresAt: number;
}

/**
 * Credenciales requeridas para iniciar sesión.
 */
export interface LoginDto {
  /** Correo electrónico registrado. */
  email: string;
  /** Contraseña en texto plano para validación. */
  password: string;
}

/**
 * Datos requeridos para registrar una nueva cuenta de cliente.
 */
export interface RegistroUsuarioDto {
  /** Nombre completo del cliente. */
  nombre: string;
  /** Correo electrónico único. */
  email: string;
  /** Teléfono de contacto (mínimo 7 dígitos). */
  telefono: string;
  /** Contraseña elegida por el usuario. */
  password: string;
}

/**
 * Datos editables desde el módulo de perfil del usuario autenticado.
 */
export interface ActualizarPerfilDto {
  /** Nombre actualizado del titular. */
  nombre: string;
  /** Teléfono actualizado del titular. */
  telefono: string;
}

/**
 * Respuesta completa devuelta tras login, registro o renovación de sesión.
 */
export interface AuthSessionResponse {
  /** Perfil público del usuario autenticado. */
  usuario: UsuarioSesion;
  /** Par de tokens JWT vigentes. */
  tokens: AuthTokens;
}
