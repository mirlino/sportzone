<script setup lang="ts">
import { Car, Coffee, ShowerHead, Sun, Trophy } from 'lucide-vue-next';
import type { AmenidadItem, IconoAmenidad } from '@/types/sportzone';
import { MOTION_BLOQUE_LISTA } from '@/utils/animaciones';

defineProps<{
  amenidades: AmenidadItem[];
}>();

const mapaIconos: Record<IconoAmenidad, typeof Sun> = {
  sun: Sun,
  car: Car,
  coffee: Coffee,
  shower: ShowerHead,
  ball: Trophy,
};
</script>

<template>
  <ul v-motion="MOTION_BLOQUE_LISTA" class="lista-amenidades">
    <li v-for="item in amenidades" :key="item.id" class="amenidad-item">
      <span class="amenidad-icono" aria-hidden="true">
        <component :is="mapaIconos[item.icono]" :size="28" :stroke-width="2" />
      </span>
      <span class="amenidad-texto">{{ item.texto }}</span>
    </li>
  </ul>
</template>
