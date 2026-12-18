import { createApp } from 'vue';
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { createPinia } from 'pinia';
import { toast } from 'vue-sonner';
import App from '@/App.vue';
import router from '@/router';
import { apiClient } from '@/services/http/apiClient';
import { configurarInterceptorJwt } from '@/services/http/jwtInterceptor';
import { useAuthStore } from '@/stores/useAuthStore';
import { SafeMotionPlugin } from '@/utils/animaciones';
import '@/assets/styles/main.css';

const app = createApp(App);
const pinia = createPinia();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 300_000,
      retry: 0,
      refetchOnWindowFocus: false,
    },
  },
});

app.use(pinia);

configurarInterceptorJwt(apiClient, {
  onSesionExpirada: () => {
    const authStore = useAuthStore(pinia);
    authStore.usuario = null;
    authStore.tokens = null;
    toast.error('Tu sesión ha expirado', {
      description: 'Inicia sesión nuevamente para continuar.',
    });
    if (router.currentRoute.value.meta.requiresAuth) {
      void router.push({
        name: 'login',
        query: { redirect: router.currentRoute.value.fullPath },
      });
    }
  },
});

app.use(VueQueryPlugin, { queryClient });
app.use(router);
app.use(SafeMotionPlugin);

// Hidratar sesión almacenada sin bloquear el render inicial
void useAuthStore(pinia).hidratarSesion();

app.mount('#app');
