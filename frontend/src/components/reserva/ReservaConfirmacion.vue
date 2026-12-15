<script setup lang="ts">
import { CreditCard } from 'lucide-vue-next';
import type { ReservaItem } from '@/interfaces/reserva.interface';
import { MOTION_POP_SUAVE } from '@/utils/animaciones';
import { formatearMoneda } from '@/utils/formato';

defineProps<{
  ultimaReserva: ReservaItem | null;
  mensajeError: string;
}>();

const emit = defineEmits<{
  pagar: [reserva: ReservaItem];
}>();
</script>

<template>
  <div
    v-if="mensajeError"
    id="estado-reserva"
    :key="`error-${mensajeError}`"
    v-motion="MOTION_POP_SUAVE"
    class="estado-reserva estado-error"
    aria-live="polite"
  >
    <h3>No se pudo completar la solicitud</h3>
    <p>{{ mensajeError }}</p>
  </div>

  <div
    v-else-if="ultimaReserva"
    id="estado-reserva"
    :key="`${ultimaReserva.id}-${ultimaReserva.estado}`"
    v-motion="MOTION_POP_SUAVE"
    class="estado-reserva"
    aria-live="polite"
  >
    <div class="confirmacion-cabecera-flex">
      <div>
        <h3>
          Solicitud de turno registrada ({{ ultimaReserva.id }}) ·
          <span
            class="badge-estado"
            :class="ultimaReserva.estado === 'Pagada' ? 'badge-exito' : 'badge-alerta'"
          >
            {{ ultimaReserva.estado }}
          </span>
        </h3>
        <p>
          {{
            ultimaReserva.estado === 'Pagada'
              ? `Pago confirmado con comprobante ${ultimaReserva.referenciaPago}. ¡Te esperamos en la cancha!`
              : 'Tu turno quedó reservado. Puedes completar el pago en línea ahora mismo en nuestra pasarela simulada.'
          }}
        </p>
      </div>

      <button
        v-if="ultimaReserva.estado !== 'Pagada' && ultimaReserva.estado !== 'Cancelada'"
        type="button"
        class="btn-reserva"
        @click="emit('pagar', ultimaReserva)"
      >
        <CreditCard :size="18" aria-hidden="true" />
        <span>Pagar reserva ahora</span>
      </button>
    </div>

    <ul class="estado-resumen">
      <li>Responsable: {{ ultimaReserva.nombreCliente }}</li>
      <li>Teléfono: {{ ultimaReserva.telefonoCliente }}</li>
      <li>Disciplina: {{ ultimaReserva.disciplinaNombre }}</li>
      <li>Cancha o área: {{ ultimaReserva.canchaNombre }}</li>
      <li>Fecha y horario: {{ ultimaReserva.fecha }} · {{ ultimaReserva.horarioTexto }}</li>
      <li>
        Duración solicitada: {{ ultimaReserva.cantidadHoras }}
        {{ ultimaReserva.cantidadHoras === 1 ? 'hora' : 'horas' }}
      </li>
      <li>
        Total a pagar: {{ formatearMoneda(ultimaReserva.montoTotal) }} ({{
          formatearMoneda(ultimaReserva.precioHora)
        }}/h × {{ ultimaReserva.cantidadHoras }}
        {{ ultimaReserva.cantidadHoras === 1 ? 'hora' : 'horas' }})
      </li>
    </ul>
  </div>
</template>
