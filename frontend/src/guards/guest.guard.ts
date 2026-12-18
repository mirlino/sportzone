import type { NavigationGuardReturn, RouteLocationNormalized } from 'vue-router';
import { useAuthStore } from '@/stores/useAuthStore';

/**
 * Guard para rutas exclusivas de invitados (`meta.guestOnly`, como `/login`).
 * Si el usuario ya tiene sesión JWT activa, lo redirige automáticamente a su panel
 * (`/admin` para administradores o `/mi-cuenta` para clientes).
 *
 * @param to - Ruta destino solicitada.
 * @returns `true` si no hay sesión activa, o redirección al panel correspondiente.
 */
export const guestGuard = async (
  to: RouteLocationNormalized,
): Promise<NavigationGuardReturn> => {
  if (!to.meta.guestOnly) {
    return true;
  }

  const authStore = useAuthStore();
  if (!authStore.hidratado) {
    await authStore.hidratarSesion();
  }

  if (authStore.estaAutenticado) {
    return {
      name: authStore.esAdmin ? 'admin' : 'mi-cuenta',
    };
  }

  return true;
};
