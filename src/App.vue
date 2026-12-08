<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import { Toaster } from 'vue-sonner';
import AppFooter from '@/components/layout/AppFooter.vue';
import AppHeader from '@/components/layout/AppHeader.vue';

const route = useRoute();

const textoSkipLink = computed(() =>
  typeof route.meta.skipLabel === 'string' ? route.meta.skipLabel : 'Ir al contenido principal',
);
</script>

<template>
  <a class="skip-link" href="#contenido">{{ textoSkipLink }}</a>

  <AppHeader />

  <main id="contenido" class="contenido-principal">
    <RouterView v-slot="{ Component }">
      <Transition name="vista-fade" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </main>

  <AppFooter />

  <Toaster position="top-right" rich-colors close-button />
</template>
