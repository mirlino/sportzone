import { createRouter, createWebHistory } from 'vue-router';
import { registrarAuthenticationGuards } from '@/guards';
import InicioView from '@/views/InicioView.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'inicio',
      component: InicioView,
      meta: {
        title: 'SportZone · Complejo Multideportivo en Santo Domingo Este',
        skipLabel: 'Ir al contenido principal',
      },
    },
    {
      path: '/galeria',
      name: 'galeria',
      component: () => import('@/views/GaleriaView.vue'),
      meta: {
        title: 'Galería · SportZone Complejo Multideportivo',
        skipLabel: 'Ir a la galería de imágenes',
      },
    },
    {
      path: '/reservar',
      name: 'reservar',
      component: () => import('@/views/ReservaView.vue'),
      meta: {
        title: 'Reservar cancha · SportZone Complejo Multideportivo',
        skipLabel: 'Ir al formulario de reserva',
      },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: {
        title: 'Iniciar sesión · SportZone',
        skipLabel: 'Ir al formulario de acceso',
        guestOnly: true,
      },
    },
    {
      path: '/mi-cuenta',
      name: 'mi-cuenta',
      component: () => import('@/views/MiCuentaView.vue'),
      meta: {
        title: 'Mi Sesión y Reservaciones · SportZone',
        skipLabel: 'Ir a mis reservaciones',
        requiresAuth: true,
        roles: ['cliente', 'admin'],
      },
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('@/views/AdminDashboardView.vue'),
      meta: {
        title: 'Dashboard Administrativo · SportZone',
        skipLabel: 'Ir al panel administrativo',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    // Redirecciones de retrocompatibilidad con los antiguos archivos HTML
    { path: '/index.html', redirect: { name: 'inicio' } },
    { path: '/galeria.html', redirect: { name: 'galeria' } },
    { path: '/reserva.html', redirect: { name: 'reservar' } },
    { path: '/:pathMatch(.*)*', redirect: { name: 'inicio' } },
  ],
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    return { top: 0, behavior: 'smooth' };
  },
});

registrarAuthenticationGuards(router);

router.afterEach((to) => {
  const titulo =
    typeof to.meta.title === 'string'
      ? to.meta.title
      : 'SportZone · Complejo Multideportivo';
  document.title = titulo;
});

export default router;
