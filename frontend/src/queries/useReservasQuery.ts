import { computed, type MaybeRefOrGetter, toValue } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import type { ActualizarReservaDto, CrearReservaDto } from '@/interfaces/reserva.interface';
import { queryKeys } from '@/queries/queryKeys';
import { reservasService } from '@/services/reservas.service';

/**
 * Query administrativa que consulta todas las reservaciones del complejo.
 *
 * @param habilitado - Bandera reactiva para ejecutar solo cuando el usuario es `admin`.
 */
export const useTodasReservasQuery = (habilitado: MaybeRefOrGetter<boolean> = true) =>
  useQuery({
    queryKey: queryKeys.reservas.adminList(),
    queryFn: () => reservasService.listarTodas(),
    enabled: computed(() => toValue(habilitado)),
  });

/**
 * Query de sesión de usuario que obtiene únicamente las reservaciones del titular autenticado.
 *
 * @param usuarioId - ID reactivo del usuario en sesión.
 */
export const useMisReservasQuery = (usuarioId: MaybeRefOrGetter<string | null | undefined>) =>
  useQuery({
    queryKey: computed(() => queryKeys.reservas.mias(toValue(usuarioId))),
    queryFn: () => reservasService.listarMias(),
    enabled: computed(() => Boolean(toValue(usuarioId))),
  });

const invalidarReservas = async (queryClient: ReturnType<typeof useQueryClient>): Promise<void> => {
  await queryClient.invalidateQueries({ queryKey: queryKeys.reservas.all });
};

/**
 * Mutación para registrar una nueva reservación e invalidar listas de reservas.
 */
export const useCrearReservaMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CrearReservaDto) => reservasService.crear(payload),
    onSuccess: async () => {
      await invalidarReservas(queryClient);
    },
  });
};

/**
 * Mutación para actualizar horario, cancha o estado de una reservación existente.
 */
export const useActualizarReservaMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ActualizarReservaDto }) =>
      reservasService.actualizar(id, payload),
    onSuccess: async () => {
      await invalidarReservas(queryClient);
    },
  });
};

/**
 * Mutación para cancelar una reservación (cliente o administrador).
 */
export const useCancelarReservaMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => reservasService.cancelar(id),
    onSuccess: async () => {
      await invalidarReservas(queryClient);
    },
  });
};

/**
 * Mutación administrativa para eliminar permanentemente una reservación.
 */
export const useEliminarReservaMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => reservasService.eliminar(id),
    onSuccess: async () => {
      await invalidarReservas(queryClient);
    },
  });
};