import type { AuthTokens, JwtClaims } from '@/interfaces/auth.interface';

const TOKENS_STORAGE_KEY = 'sportzone_jwt_tokens_v1';

type ListenerCambioTokens = (tokens: AuthTokens | null) => void;
const suscriptores = new Set<ListenerCambioTokens>();

const decodificarJwt = (token: string | null | undefined): JwtClaims | null => {
  if (!token) return null;
  const segment = token.split('.')[1];
  if (!segment) return null;
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padding = '='.repeat((4 - (normalized.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(normalized + padding), (character) => character.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as JwtClaims;
  } catch {
    return null;
  }
};

/**
 * Almacenamiento centralizado de tokens JWT en cliente con notificación reactiva para el Auth Store.
 */
export const tokenStorage = {
  /**
   * Recupera el par de tokens JWT persistidos en `localStorage`.
   *
   * @returns `AuthTokens` vigentes o `null` si no existe sesión almacenada.
   */
  obtenerTokens(): AuthTokens | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(TOKENS_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthTokens;
    } catch {
      return null;
    }
  },

  /**
   * Guarda un nuevo par de tokens JWT y notifica a los observadores suscritos.
   *
   * @param tokens - Par `accessToken` y `refreshToken` emitidos.
   */
  guardarTokens(tokens: AuthTokens): void {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(TOKENS_STORAGE_KEY, JSON.stringify(tokens));
      } catch {
        // Ignorar restricciones de cuota
      }
    }
    suscriptores.forEach((fn) => fn(tokens));
  },

  /**
   * Elimina los tokens JWT almacenados al cerrar sesión o expirar el refresh token.
   */
  limpiarTokens(): void {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(TOKENS_STORAGE_KEY);
      } catch {
        // Ignorar restricciones
      }
    }
    suscriptores.forEach((fn) => fn(null));
  },

  /**
   * Decodifica los claims del `accessToken` actual.
   *
   * @returns `JwtClaims` si existe un token bien formado, o `null`.
   */
  obtenerClaimsActuales(): JwtClaims | null {
    const tokens = this.obtenerTokens();
    return decodificarJwt(tokens?.accessToken);
  },

  /**
   * Registra un listener para reaccionar ante renovaciones o limpiezas de JWT desde el interceptor.
   *
   * @param listener - Callback invocado con los nuevos tokens o `null`.
   * @returns Función para cancelar la suscripción.
   */
  suscribir(listener: ListenerCambioTokens): () => void {
    suscriptores.add(listener);
    return () => {
      suscriptores.delete(listener);
    };
  },
};
