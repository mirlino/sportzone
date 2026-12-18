import type { NavigationGuardReturn, RouteLocationNormalized } from 'vue-router';
import { toast } from 'vue-sonner';
import type { RolUsuario } from '@/interfaces/auth.interface';
import { useAuthStore } from '@/stores/useAuthStore';

/**
 * Guard de autorización basado en roles (`RBAC`).
 * Valida que el rol del usuario en sesión pertenezca a `to.meta.roles`.
 * Impide que cuentas de `cliente` entren al Dashboard Administrativo (`/admin`).
 *
 * @param to - Ruta destino solicitada.
 * @returns `true` si el rol está autorizado, o redirección segura a la sección correspondiente.
 */
export const roleGuard = (to: RouteLocationNormalized): NavigationGuardReturn => {
  const rolesPermitidos = to.meta.roles as RolUsuario[] | undefined;
  if (!rolesPermitidos || rolesPermitidos.length === 0) {
    return true;
  }

  const authStore = useAuthStore();
  const rolActual = authStore.usuario?.rol;

  if (!rolActual || !rolesPermitidos.includes(rolActual)) {
    toast.error('Permisos insuficientes', {
      description: 'Esta sección requiere privilegios de Administrador.',
    });
    return {
      name: authStore.estaAutenticado ? 'mi-cuenta' : 'login',
    };
  }

  return true;
};
