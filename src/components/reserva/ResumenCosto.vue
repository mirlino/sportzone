<script setup lang="ts">
import { computed } from 'vue';
import {
  HORA_APERTURA,
  HORA_CIERRE,
  HORA_ULTIMO_INICIO,
  MAPA_TARIFAS_CANCHA,
} from '@/data/deportes';
import type { CanchaId } from '@/types/sportzone';
import {
  esDuracionValida,
  esHoraDentroDeRango,
  formatearHora12h,
  formatearMoneda,
  obtenerMaxHorasPermitidas,
  parsearHora,
} from '@/utils/formato';

const props = defineProps<{
  cancha: string | undefined;
  hora: string | undefined;
  horas: number | string | undefined;
}>();

const tarifaSeleccionada = computed(() => {
  if (!props.cancha || !(props.cancha in MAPA_TARIFAS_CANCHA)) return null;
  return MAPA_TARIFAS_CANCHA[props.cancha as CanchaId];
});

const cantidadHoras = computed(() => Number(props.horas ?? 0));
const horasValidas = computed(() => esDuracionValida(cantidadHoras.value));

const horaParseada = computed(() => parsearHora(props.hora));
const horaValida = computed(() =>
  esHoraDentroDeRango(horaParseada.value, HORA_APERTURA, HORA_ULTIMO_INICIO),
);

const excedeCierre = computed(() => {
  if (!horaValida.value || !horaParseada.value || !horasValidas.value) return false;
  return horaParseada.value.totalMinutos + cantidadHoras.value * 60 > HORA_CIERRE * 60;
});

const estadoCalculo = computed(() => {
  if (excedeCierre.value && horaParseada.value) {
    const maxDisponible = obtenerMaxHorasPermitidas(horaParseada.value);
    return {
      invalido: true,
      detalle: `Horario no disponible: desde las ${formatearHora12h(horaParseada.value.horas)} solo puedes reservar hasta ${maxDisponible} ${maxDisponible === 1 ? 'hora' : 'horas'} (cierre a las 10:00 p. m.).`,
      monto: 'No disponible',
    };
  }

  if (!tarifaSeleccionada.value) {
    return {
      invalido: false,
      detalle: 'Selecciona una cancha o área para calcular el total.',
      monto: formatearMoneda(0),
    };
  }

  if (!horasValidas.value) {
    return {
      invalido: false,
      detalle: 'Selecciona una duración válida entre 1 y 4 horas.',
      monto: formatearMoneda(0),
    };
  }

  const total = tarifaSeleccionada.value.precioHora * cantidadHoras.value;
  const etiquetaHoras = `${cantidadHoras.value} ${cantidadHoras.value === 1 ? 'hora' : 'horas'}`;
  const rangoHorario =
    horaValida.value && horaParseada.value
      ? ` · ${formatearHora12h(horaParseada.value.horas)} a ${formatearHora12h(horaParseada.value.horas + cantidadHoras.value)}`
      : '';

  return {
    invalido: false,
    detalle: `${tarifaSeleccionada.value.nombre} (${formatearMoneda(tarifaSeleccionada.value.precioHora)}/h × ${etiquetaHoras})${rangoHorario}`,
    monto: formatearMoneda(total),
  };
});
</script>

<template>
  <div
    id="resumen-costo"
    class="resumen-costo"
    :class="{ 'resumen-costo-invalido': estadoCalculo.invalido }"
    aria-live="polite"
  >
    <div class="resumen-costo-info">
      <span class="resumen-costo-etiqueta">Total estimado de la reserva</span>
      <p id="costo-detalle" class="resumen-costo-detalle">
        {{ estadoCalculo.detalle }}
      </p>
    </div>
    <output id="costo-total" class="resumen-costo-monto cifra-tabular" for="cancha hora horas">
      {{ estadoCalculo.monto }}
    </output>
  </div>
</template>
