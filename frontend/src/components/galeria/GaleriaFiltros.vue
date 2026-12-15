<script setup lang="ts">
import { ref } from 'vue';
import { Search } from 'lucide-vue-next';
import { useGaleriaStore } from '@/stores/useGaleriaStore';
import { MOTION_BARRA_SECUNDARIA } from '@/utils/animaciones';

const galeriaStore = useGaleriaStore();
const inputRef = ref<HTMLInputElement | null>(null);

const manejarLimpiar = (): void => {
  galeriaStore.limpiarBusqueda();
  inputRef.value?.focus();
};

defineExpose({
  enfocarBuscador: () => inputRef.value?.focus(),
});
</script>

<template>
  <div
    v-motion="MOTION_BARRA_SECUNDARIA"
    class="galeria-herramientas"
    role="search"
    aria-label="Buscar imágenes en la galería"
  >
    <div class="galeria-buscador-grupo">
      <label for="buscador-galeria" class="galeria-buscador-etiqueta">
        Buscar por deporte, partido o palabra clave
      </label>
      <div class="galeria-buscador-control">
        <span class="galeria-buscador-icono" aria-hidden="true">
          <Search :size="20" />
        </span>
        <input
          id="buscador-galeria"
          ref="inputRef"
          v-model="galeriaStore.consulta"
          type="search"
          class="galeria-buscador-input"
          placeholder="Ej. fútbol, partido, baloncesto, arena, golf, noche..."
          autocomplete="off"
        />
        <button
          v-if="galeriaStore.tieneBusquedaActiva"
          type="button"
          class="galeria-buscador-limpiar"
          aria-label="Limpiar búsqueda"
          @click="manejarLimpiar"
        >
          Limpiar
        </button>
      </div>
    </div>

    <div class="galeria-filtros" role="group" aria-label="Filtrar por categoría">
      <button
        v-for="cat in galeriaStore.categorias"
        :key="cat.id"
        type="button"
        class="filtro-chip"
        :class="{ activo: galeriaStore.categoriaActiva === cat.id }"
        :aria-pressed="galeriaStore.categoriaActiva === cat.id"
        @click="galeriaStore.setCategoria(cat.id)"
      >
        {{ cat.etiqueta }}
      </button>
    </div>
  </div>
</template>
