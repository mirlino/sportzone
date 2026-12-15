<script setup lang="ts">
import { ref } from 'vue';
import type { DisciplinaCatalogo } from '@/types/sportzone';

defineProps<{
  disciplina: DisciplinaCatalogo;
}>();

const errorImagen = ref(false);
</script>

<template>
  <article class="tarjeta-deporte">
    <div class="tarjeta-media">
      <img
        v-if="!errorImagen"
        :src="disciplina.imagen"
        :alt="disciplina.alt"
        width="960"
        height="717"
        decoding="async"
        @error="errorImagen = true"
      />
      <div v-else class="media-respaldo" aria-hidden="true">
        <strong>{{ disciplina.nombre }}</strong>
      </div>
    </div>
    <div class="tarjeta-cuerpo">
      <h3>{{ disciplina.nombre }}</h3>
      <p
        v-for="tarifa in disciplina.tarifas"
        :key="tarifa"
        class="tarjeta-tarifa"
      >
        {{ tarifa }}
      </p>
    </div>
  </article>
</template>
