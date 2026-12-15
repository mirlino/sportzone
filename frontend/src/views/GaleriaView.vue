<script setup lang="ts">
import { ref } from 'vue';
import { SearchX } from 'lucide-vue-next';
import GaleriaCard from '@/components/galeria/GaleriaCard.vue';
import GaleriaFiltros from '@/components/galeria/GaleriaFiltros.vue';
import GaleriaLightbox from '@/components/galeria/GaleriaLightbox.vue';
import { useGaleriaStore } from '@/stores/useGaleriaStore';
import {
  MOTION_CABECERA_PAGINA,
  MOTION_CONTENIDO_PAGINA,
  MOTION_POP_SUAVE,
} from '@/utils/animaciones';

const galeriaStore = useGaleriaStore();
const filtrosRef = ref<InstanceType<typeof GaleriaFiltros> | null>(null);
const elementoDisparador = ref<HTMLElement | null>(null);

const manejarAmpliar = (indice: number, disparador: HTMLButtonElement | null): void => {
  elementoDisparador.value = disparador;
  galeriaStore.abrirVisor(indice);
};

const manejarRestablecer = (): void => {
  galeriaStore.restablecerFiltros();
  filtrosRef.value?.enfocarBuscador();
};
</script>

<template>
  <div class="contenedor">
    <section class="bloque-seccion" aria-labelledby="titulo-galeria">
      <div v-motion="MOTION_CABECERA_PAGINA" class="galeria-cabecera">
        <h1 id="titulo-galeria">Galería de partidos e instalaciones</h1>
        <p class="galeria-subtitulo">
          Revive la acción en nuestras canchas de fútbol, baloncesto, voleibol y golf. Haz clic en cualquier fotografía para verla en grande.
        </p>
      </div>

      <GaleriaFiltros ref="filtrosRef" />

      <div class="galeria-barra-estado">
        <p id="galeria-contador" class="galeria-contador cifra-tabular" aria-live="polite">
          {{ galeriaStore.textoContador }}
        </p>
      </div>

      <div
        v-if="galeriaStore.imagenesFiltradas.length > 0"
        id="galeria-cuadricula"
        v-motion="MOTION_CONTENIDO_PAGINA"
        class="galeria-cuadricula"
        aria-label="Fotografías de SportZone"
      >
        <GaleriaCard
          v-for="(item, index) in galeriaStore.imagenesFiltradas"
          :key="item.id"
          :item="item"
          @ampliar="(btn) => manejarAmpliar(index, btn)"
        />
      </div>

      <div v-else id="galeria-vacia" v-motion="MOTION_POP_SUAVE" class="galeria-vacia">
        <SearchX :size="40" :stroke-width="1.8" aria-hidden="true" />
        <h2>No encontramos imágenes con esa búsqueda</h2>
        <p>Prueba con otra palabra clave como fútbol, baloncesto, voleibol, golf o partido.</p>
        <button type="button" class="btn-reserva" @click="manejarRestablecer">
          Ver todas las imágenes
        </button>
      </div>
    </section>

    <GaleriaLightbox :elemento-disparador="elementoDisparador" />
  </div>
</template>
