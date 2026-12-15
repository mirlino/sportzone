import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import type { ActualizarCanchaDto, CrearCanchaDto } from '@/interfaces/cancha.interface';
import { queryKeys } from '@/queries/queryKeys';
import { canchasService } from '@/services/canchas.service';

/**
 * Query reactiva que obtiene el catálogo vigente de canchas y precios por hora.
 * Compartida entre Inicio, Formulario de Reservas y Dashboard Administrativo.
 */
export const useCanchasQuery = () =>
  useQuery({
    queryKey: queryKeys.canchas.all,
    queryFn: () => canchasService.listar(),
    staleTime: 30_000,
  });

/**
 * Mutación para crear una nueva cancha o área deportiva e invalidar la caché global.
 */
export const useCrearCanchaMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CrearCanchaDto) => canchasService.crear(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.canchas.all });
    },
  });
};

/**
 * Mutación para editar una cancha o su tarifa horaria e invalidar la caché global.
 */
export const useActualizarCanchaMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ActualizarCanchaDto }) =>
      canchasService.actualizar(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.canchas.all });
    },
  });
};

/**
 * Mutación para eliminar una cancha del catálogo e invalidar la caché global.
 */
export const useEliminarCanchaMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => canchasService.eliminar(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.canchas.all });
    },
  });
};
