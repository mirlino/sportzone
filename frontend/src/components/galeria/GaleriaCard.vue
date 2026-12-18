<script setup lang="ts">
import { ref } from 'vue';
import { ZoomIn } from 'lucide-vue-next';
import type { ImagenGaleria } from '@/types/sportzone';

defineProps<{
  item: ImagenGaleria;
}>();

const emit = defineEmits<{
  ampliar: [disparador: HTMLButtonElement | null];
}>();

const errorImagen = ref(false);
const botonRef = ref<HTMLButtonElement | null>(null);
</script>

<template>
  <figure class="galeria-item">
    <div class="galeria-media">
      <img
        v-if="!errorImagen"
        :src="item.src"
        :alt="item.alt"
        width="960"
        height="717"
        decoding="async"
        @error="errorImagen = true"
      />
      <div v-else class="media-respaldo" aria-hidden="true">
        <strong>{{ item.titulo }}</strong>
      </div>

      <span class="galeria-insignia">{{ item.disciplina }}</span>
      <span class="galeria-ampliar" aria-hidden="true">
        <ZoomIn :size="18" :stroke-width="2.2" />
      </span>
    </div>

    <figcaption class="galeria-pie">
      <h2 class="galeria-pie-titulo">
        <button
          ref="botonRef"
          type="button"
          class="galeria-boton-enlace"
          :aria-label="`Ver en grande: ${item.titulo}`"
          @click="emit('ampliar', botonRef)"
        >
          {{ item.titulo }}
        </button>
      </h2>
      <p class="galeria-pie-desc">{{ item.descripcion }}</p>
    </figcaption>
  </figure>
</template>
