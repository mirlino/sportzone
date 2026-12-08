<script setup lang="ts">
import type { ReservaRegistrada } from '@/types/sportzone';
import { MOTION_POP_SUAVE } from '@/utils/animaciones';
import { formatearMoneda } from '@/utils/formato';

defineProps<{
  ultimaReserva: ReservaRegistrada | null;
  mensajeError: string;
  reservas: ReservaRegistrada[];
}>();

const emit = defineEmits<{
  eliminar: [reserva: ReservaRegistrada];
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
    :key="ultimaReserva.id"
    v-motion="MOTION_POP_SUAVE"
    class="estado-reserva"
    aria-live="polite"
  >
    <h3>Solicitud de turno recibida ({{ ultimaReserva.id }})</h3>
    <p>
      Hemos registrado los datos de tu solicitud. Nuestro equipo confirmará tu turno dentro del horario del complejo.
    </p>
    <ul class="estado-resumen">
      <li>Responsable: {{ ultimaReserva.nombre }}</li>
      <li>Teléfono: {{ ultimaReserva.telefono }}</li>
      <li>Disciplina: {{ ultimaReserva.disciplinaNombre }}</li>
      <li>Cancha o área: {{ ultimaReserva.canchaNombre }}</li>
      <li>Fecha y horario: {{ ultimaReserva.fecha }} · {{ ultimaReserva.horarioTexto }}</li>
      <li>
        Duración solicitada: {{ ultimaReserva.horas }}
        {{ ultimaReserva.horas === 1 ? 'hora' : 'horas' }}
      </li>
      <li>
        Total a pagar: {{ formatearMoneda(ultimaReserva.totalPagar) }} ({{
          formatearMoneda(ultimaReserva.precioHora)
        }}/h × {{ ultimaReserva.horas }}
        {{ ultimaReserva.horas === 1 ? 'hora' : 'horas' }})
      </li>
    </ul>
  </div>

  <section
    v-if="reservas.length > 0"
    class="historial-reservas"
    aria-labelledby="titulo-historial-reservas"
  >
    <div class="encabezado-bloque">
      <h2 id="titulo-historial-reservas">Solicitudes registradas en esta sesión</h2>
    </div>

    <ul class="historial-lista">
      <li v-for="item in reservas" :key="item.id" class="historial-tarjeta">
        <div>
          <div class="historial-cabecera">
            <strong>{{ item.canchaNombre.split('—')[0]?.trim() }}</strong>
            <span class="historial-codigo cifra-tabular">{{ item.id }}</span>
          </div>
          <p class="historial-datos cifra-tabular">
            {{ item.fecha }} · {{ item.horarioTexto }} ({{ item.horas }}
            {{ item.horas === 1 ? 'hora' : 'horas' }})
          </p>
          <p class="historial-datos">{{ item.nombre }} · {{ item.telefono }}</p>
        </div>

        <div class="historial-pie">
          <span class="historial-total cifra-tabular">
            {{ formatearMoneda(item.totalPagar) }}
          </span>
          <button
            type="button"
            class="btn-eliminar-reserva"
            :aria-label="`Cancelar solicitud ${item.id}`"
            @click="emit('eliminar', item)"
          >
            Cancelar turno
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>
