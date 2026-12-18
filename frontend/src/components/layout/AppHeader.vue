<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { LogIn, LogOut, Menu, Shield, User, X } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import { useAuthStore } from '@/stores/useAuthStore';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const menuMovilAbierto = ref(false);

const enlacesPublicos = [
  { to: '/', nombre: 'inicio', etiqueta: 'Inicio' },
  { to: '/galeria', nombre: 'galeria', etiqueta: 'Galería' },
  { to: '/reservar', nombre: 'reservar', etiqueta: 'Reservar cancha' },
] as const;

const nombreCorto = computed(() => {
  const completo = authStore.usuario?.nombre ?? '';
  return completo.split(' ')[0] || 'Cuenta';
});

const alternarMenu = (): void => {
  menuMovilAbierto.value = !menuMovilAbierto.value;
};

const cerrarMenu = (): void => {
  menuMovilAbierto.value = false;
};

const salir = async (): Promise<void> => {
  cerrarMenu();
  await authStore.cerrarSesion();
  toast.info('Sesión finalizada');
  if (route.meta.requiresAuth) {
    await router.push({ name: 'login' });
  }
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
          v-for="enlace in enlacesPublicos"
          :key="enlace.nombre"
          :to="enlace.to"
          class="nav-enlace"
          active-class="activo"
          :aria-current="route.name === enlace.nombre ? 'page' : undefined"
          @click="cerrarMenu"
        >
          {{ enlace.etiqueta }}
        </RouterLink>

        <template v-if="authStore.estaAutenticado">
          <RouterLink
            v-if="authStore.esAdmin"
            to="/admin"
            class="nav-enlace nav-enlace-icono"
            active-class="activo"
            :aria-current="route.name === 'admin' ? 'page' : undefined"
            @click="cerrarMenu"
          >
            <Shield :size="16" aria-hidden="true" />
            <span>Admin</span>
          </RouterLink>

          <RouterLink
            to="/mi-cuenta"
            class="nav-enlace nav-enlace-icono"
            active-class="activo"
            :aria-current="route.name === 'mi-cuenta' ? 'page' : undefined"
            @click="cerrarMenu"
          >
            <User :size="16" aria-hidden="true" />
            <span>{{ nombreCorto }}</span>
          </RouterLink>

          <button
            type="button"
            class="nav-btn-salir"
            aria-label="Cerrar sesión"
            @click="salir"
          >
            <LogOut :size="15" aria-hidden="true" />
            <span>Salir</span>
          </button>
        </template>

        <RouterLink
          v-else
          to="/login"
          class="nav-enlace nav-enlace-login"
          active-class="activo"
          :aria-current="route.name === 'login' ? 'page' : undefined"
          @click="cerrarMenu"
        >
          <LogIn :size="16" aria-hidden="true" />
          <span>Iniciar sesión</span>
        </RouterLink>
      </nav>
    </div>
  </header>
</template>
