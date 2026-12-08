<script setup lang="ts">
import { ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { Menu, X } from 'lucide-vue-next';

const route = useRoute();
const menuMovilAbierto = ref(false);

const enlaces = [
  { to: '/', nombre: 'inicio', etiqueta: 'Inicio' },
  { to: '/galeria', nombre: 'galeria', etiqueta: 'Galería' },
  { to: '/reservar', nombre: 'reservar', etiqueta: 'Reservar cancha' },
] as const;

const alternarMenu = (): void => {
  menuMovilAbierto.value = !menuMovilAbierto.value;
};

const cerrarMenu = (): void => {
  menuMovilAbierto.value = false;
};

watch(
  () => route.fullPath,
  () => {
    cerrarMenu();
  },
);
</script>

<template>
  <header class="encabezado-sitio">
    <div class="contenedor encabezado-contenido">
      <RouterLink to="/" class="logo-zona" @click="cerrarMenu">
        <img
          src="/assets/sportzone-logo.svg"
          alt="SportZone, complejo multideportivo"
          class="logo-imagen"
        />
      </RouterLink>

      <button
        type="button"
        class="btn-menu-movil"
        :aria-expanded="menuMovilAbierto"
        aria-controls="menu-navegacion-principal"
        :aria-label="menuMovilAbierto ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'"
        @click="alternarMenu"
      >
        <X v-if="menuMovilAbierto" :size="24" aria-hidden="true" />
        <Menu v-else :size="24" aria-hidden="true" />
      </button>

      <nav
        id="menu-navegacion-principal"
        class="nav-principal"
        :class="{ 'nav-abierta': menuMovilAbierto }"
        aria-label="Navegación principal"
      >
        <RouterLink
          v-for="enlace in enlaces"
          :key="enlace.nombre"
          :to="enlace.to"
          class="nav-enlace"
          active-class="activo"
          :aria-current="route.name === enlace.nombre ? 'page' : undefined"
          @click="cerrarMenu"
        >
          {{ enlace.etiqueta }}
        </RouterLink>
      </nav>
    </div>
  </header>
</template>
