<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { ChevronLeft, ChevronRight, X } from 'lucide-vue-next';
import { useGaleriaStore } from '@/stores/useGaleriaStore';
import { MOTION_POP_SUAVE } from '@/utils/animaciones';

const props = defineProps<{
  elementoDisparador: HTMLElement | null;
}>();

const galeriaStore = useGaleriaStore();
const dialogRef = ref<HTMLDialogElement | null>(null);
const btnCerrarRef = ref<HTMLButtonElement | null>(null);

watch(
  () => galeriaStore.visorAbierto,
  async (abierto) => {
    const dialog = dialogRef.value;
    if (!dialog) return;

    if (abierto) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
      await nextTick();
      btnCerrarRef.value?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  },
);

const manejarCierreNativo = (): void => {
  galeriaStore.cerrarVisor();
  props.elementoDisparador?.focus();
};

const manejarClickFondo = (event: MouseEvent): void => {
  if (event.target === dialogRef.value) {
    galeriaStore.cerrarVisor();
  }
};

const manejarTeclado = (event: KeyboardEvent): void => {
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    galeriaStore.navegarVisor(1);
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    galeriaStore.navegarVisor(-1);
  }
};
</script>

<template>
  <dialog
    ref="dialogRef"
    class="visor-galeria"
    aria-labelledby="visor-titulo"
    aria-describedby="visor-descripcion"
    @close="manejarCierreNativo"
    @click="manejarClickFondo"
    @keydown="manejarTeclado"
  >
    <div
      v-if="galeriaStore.visorAbierto && galeriaStore.imagenActualVisor"
      v-motion="MOTION_POP_SUAVE"
      class="visor-contenido"
    >
      <div class="visor-barra-superior">
        <div class="visor-meta-superior">
          <span class="visor-etiqueta">{{ galeriaStore.imagenActualVisor.disciplina }}</span>
          <span class="visor-posicion cifra-tabular">
            {{ galeriaStore.indiceVisor + 1 }} / {{ galeriaStore.imagenesFiltradas.length }}
          </span>
        </div>
        <button
          ref="btnCerrarRef"
          type="button"
          class="visor-btn-cerrar"
          aria-label="Cerrar imagen ampliada"
          @click="galeriaStore.cerrarVisor()"
        >
          <X :size="22" :stroke-width="2.2" aria-hidden="true" />
        </button>
      </div>

      <div class="visor-escenario">
        <button
          v-if="galeriaStore.tieneNavegacionVisor"
          type="button"
          class="visor-nav visor-nav-anterior"
          aria-label="Imagen anterior"
          @click="galeriaStore.navegarVisor(-1)"
        >
          <ChevronLeft :size="24" :stroke-width="2.4" aria-hidden="true" />
        </button>

        <figure class="visor-figura">
          <img
            :src="galeriaStore.imagenActualVisor.src"
            :alt="galeriaStore.imagenActualVisor.alt"
            width="960"
            height="717"
            decoding="async"
          />
        </figure>

        <button
          v-if="galeriaStore.tieneNavegacionVisor"
          type="button"
          class="visor-nav visor-nav-siguiente"
          aria-label="Imagen siguiente"
          @click="galeriaStore.navegarVisor(1)"
        >
          <ChevronRight :size="24" :stroke-width="2.4" aria-hidden="true" />
        </button>
      </div>

      <div class="visor-pie">
        <h2 id="visor-titulo" class="visor-titulo">
          {{ galeriaStore.imagenActualVisor.titulo }}
        </h2>
        <p id="visor-descripcion" class="visor-descripcion">
          {{ galeriaStore.imagenActualVisor.descripcion }}
        </p>
      </div>
    </div>
  </dialog>
</template>
