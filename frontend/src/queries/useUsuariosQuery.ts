import { computed, type MaybeRefOrGetter, toValue } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import type {
  ActualizarUsuarioAdminDto,
  CrearUsuarioAdminDto,
} from '@/interfaces/usuario.interface';
import { queryKeys } from '@/queries/queryKeys';
import { usuariosService } from '@/services/usuarios.service';

/**
 * Query administrativa para consultar todos los usuarios registrados.
 *
 * @param habilitado - Bandera reactiva para ejecutar cuando la sesión es `admin`.
 */
export const useUsuariosQuery = (habilitado: MaybeRefOrGetter<boolean> = true) =>
  useQuery({
    queryKey: queryKeys.usuarios.all,
    queryFn: () => usuariosService.listar(),
    enabled: computed(() => toValue(habilitado)),
  });

/**
 * Mutación administrativa para registrar un nuevo usuario.
 */
export const useCrearUsuarioMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CrearUsuarioAdminDto) => usuariosService.crear(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.usuarios.all });
    },
  });
};

/**
 * Mutación administrativa para actualizar datos, rol o estado activo de un usuario.
 */
export const useActualizarUsuarioMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ActualizarUsuarioAdminDto }) =>
      usuariosService.actualizar(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.usuarios.all });
    },
  });
};

/**
 * Mutación administrativa para eliminar un usuario del sistema.
 */
export const useEliminarUsuarioMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => usuariosService.eliminar(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.usuarios.all });
    },
  });
};

/**
 * Mutación administrativa que restaura la base de datos demo completa y refresca todas las cachés.
 */
export const useRestaurarDemoMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => usuariosService.restaurarDatosDemo(),
    onSuccess: () => {
      void queryClient.invalidateQueries();
    },
  });
};
