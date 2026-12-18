import { computed, type MaybeRefOrGetter, toValue } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import type { ProcesarPagoDto } from '@/interfaces/pago.interface';
import { queryKeys } from '@/queries/queryKeys';
import { pagosService } from '@/services/pagos.service';

/**
 * Query para consultar los comprobantes de pago registrados.
 *
 * @param habilitado - Bandera reactiva que indica si existe sesión activa.
 */
export const usePagosQuery = (habilitado: MaybeRefOrGetter<boolean> = true) =>
  useQuery({
    queryKey: queryKeys.pagos.all,
    queryFn: () => pagosService.listar(),
    enabled: computed(() => toValue(habilitado)),
  });

/**
 * Mutación para procesar un pago en la pasarela simulada.
 * Al completarse (o fallar, registrando el intento rechazado), sincroniza `pagos` y `reservas`.
 */
export const useProcesarPagoMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProcesarPagoDto) => pagosService.procesarPago(payload),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.pagos.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.reservas.all });
    },
  });
};
