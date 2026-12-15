import type { NavigationGuardReturn, RouteLocationNormalized } from 'vue-router';
import { toast } from 'vue-sonner';
import { useAuthStore } from '@/stores/useAuthStore';

/**
 * Guard de autenticación que verifica que exista una sesión JWT activa antes de
 * permitir el acceso a rutas marcadas con `meta.requiresAuth` (`/admin` y `/mi-cuenta`).
 *
 * @param to - Ruta destino solicitada.
 * @returns `true` si la sesión es válida, o redirección a `/login?redirect=...`.
 */
export const authGuard = async (
  to: RouteLocationNormalized,
): Promise<NavigationGuardReturn> => {
  if (!to.meta.requiresAuth) {
    return true;
  }

  const authStore = useAuthStore();
  if (!authStore.hidratado) {
    await authStore.hidratarSesion();
  }

  if (!authStore.estaAutenticado) {
    toast.warning('Acceso protegido', {
      description: 'Inicia sesión para acceder a esta sección.',
    });
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    };
  }

  return true;
};
