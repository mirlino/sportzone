import type { Router } from 'vue-router';
import type { RolUsuario } from '@/interfaces/auth.interface';
import { authGuard } from '@/guards/auth.guard';
import { guestGuard } from '@/guards/guest.guard';
import { roleGuard } from '@/guards/role.guard';

declare module 'vue-router' {
  interface RouteMeta {
    /** Título del documento HTML para la ruta. */
    title?: string;
    /** Etiqueta accesible para el enlace de salto al contenido. */
    skipLabel?: string;
    /** Indica si la ruta exige sesión JWT activa. */
    requiresAuth?: boolean;
    /** Lista de roles autorizados para entrar a la ruta. */
    roles?: RolUsuario[];
    /** Indica si la ruta es exclusiva para visitantes no autenticados. */
    guestOnly?: boolean;
  }
}

/**
 * Registra en cadena los guards de navegación de SportZone:
 * 1. `guestGuard` (evita mostrar `/login` si ya hay sesión activa).
 * 2. `authGuard` (protege `/admin` y `/mi-cuenta` exigiendo JWT válido).
 * 3. `roleGuard` (valida permisos de rol `admin` vs `cliente`).
 *
 * @param router - Instancia principal de Vue Router.
 */
export const registrarAuthenticationGuards = (router: Router): void => {
  router.beforeEach(async (to) => {
    const resGuest = await guestGuard(to);
    if (resGuest !== true) return resGuest;

    const resAuth = await authGuard(to);
    if (resAuth !== true) return resAuth;

    return roleGuard(to);
  });
};
