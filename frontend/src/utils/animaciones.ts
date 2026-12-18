import { effectScope, type App, type Directive, type EffectScope } from 'vue';
import { useMotion, type MotionInstance, type MotionVariants } from '@vueuse/motion';

interface ElementoConMotion extends HTMLElement {
  __safeMotion?: {
    scope: EffectScope;
    instance: MotionInstance<string, MotionVariants<string>>;
  };
}

const prefiereMovimientoReducido = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const limpiarMotionElemento = (el: ElementoConMotion): void => {
  const registro = el.__safeMotion;
  if (!registro) return;
  registro.instance.stop();
  registro.scope.stop();
  delete el.__safeMotion;
};

/**
 * Directiva v-motion optimizada sobre useMotion (@vueuse/motion):
 * - Aísla watchers e IntersectionObserver dentro de un EffectScope propio.
 * - Desactiva listeners/observers que el elemento no utiliza.
 * - Libera el 100% de watchers, timers y referencias DOM en beforeUnmount.
 */
export const safeMotionDirective: Directive<ElementoConMotion, MotionVariants<string> | undefined> = {
  mounted(el, binding) {
    if (prefiereMovimientoReducido()) return;

    const variants = binding.value;
    if (!variants) return;

    const usaVisibilidad = Boolean(variants.visible || variants.visibleOnce);
    const usaEventos = Boolean(variants.hovered || variants.tapped || variants.focused);

    const scope = effectScope();
    scope.run(() => {
      const instance = useMotion(el, variants, {
        lifeCycleHooks: true,
        syncVariants: true,
        visibilityHooks: usaVisibilidad,
        eventListeners: usaEventos,
      });
      el.__safeMotion = { scope, instance };
    });
  },
  beforeUnmount(el) {
    limpiarMotionElemento(el);
  },
};

export const SafeMotionPlugin = {
  install(app: App): void {
    app.directive('motion', safeMotionDirective);
  },
};

export const crearFadeSlideUp = (
  delay = 0,
  y = 18,
  duration = 380,
): MotionVariants<string> => ({
  initial: {
    opacity: 0,
    y,
  },
  enter: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'tween',
      duration,
      delay,
      ease: 'easeOut',
    },
  },
});

export const crearFadeSlideX = (
  delay = 0,
  x = -20,
  duration = 400,
): MotionVariants<string> => ({
  initial: {
    opacity: 0,
    x,
  },
  enter: {
    opacity: 1,
    x: 0,
    transition: {
      type: 'tween',
      duration,
      delay,
      ease: 'easeOut',
    },
  },
});

export const crearRevealScroll = (
  delay = 0,
  y = 20,
  duration = 400,
): MotionVariants<string> => ({
  initial: {
    opacity: 0,
    y,
  },
  visibleOnce: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'tween',
      duration,
      delay,
      ease: 'easeOut',
    },
  },
});

export const MOTION_HERO_TEXTO = crearFadeSlideX(0, -24, 440);
export const MOTION_HERO_CTA = crearFadeSlideUp(110, 16, 420);
export const MOTION_HERO_MEDIA: MotionVariants<string> = {
  initial: { opacity: 0, scale: 1.03 },
  enter: {
    opacity: 1,
    scale: 1,
    transition: { type: 'tween', duration: 520, ease: 'easeOut' },
  },
};
export const MOTION_SECCION_TITULO = crearRevealScroll(0, 14, 360);
export const MOTION_BLOQUE_LISTA = crearRevealScroll(60, 18, 420);
export const MOTION_CABECERA_PAGINA = crearFadeSlideUp(0, 14, 360);
export const MOTION_BARRA_SECUNDARIA = crearFadeSlideUp(60, 14, 360);
export const MOTION_CONTENIDO_PAGINA = crearFadeSlideUp(110, 16, 400);
export const MOTION_POP_SUAVE: MotionVariants<string> = {
  initial: { opacity: 0, scale: 0.97 },
  enter: {
    opacity: 1,
    scale: 1,
    transition: { type: 'tween', duration: 240, ease: 'easeOut' },
  },
};
