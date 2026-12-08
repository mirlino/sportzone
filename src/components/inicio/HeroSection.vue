<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink } from 'vue-router';
import { HERO_INFO } from '@/data/deportes';
import { MOTION_HERO_CTA, MOTION_HERO_MEDIA, MOTION_HERO_TEXTO } from '@/utils/animaciones';

const errorImagen = ref(false);
</script>

<template>
  <section class="bloque-seccion hero-seccion" aria-labelledby="titulo-principal">
    <div class="hero-grid">
      <div class="hero-texto">
        <div v-motion="MOTION_HERO_TEXTO" class="hero-encabezado">
          <h1 id="titulo-principal">{{ HERO_INFO.titulo }}</h1>
          <p class="hero-subtitulo">{{ HERO_INFO.subtitulo }}</p>
        </div>
        <div v-motion="MOTION_HERO_CTA" class="hero-cta-wrap">
          <RouterLink to="/reservar" class="btn-reserva">
            {{ HERO_INFO.ctaTexto }}
          </RouterLink>
        </div>
      </div>

      <div class="hero-media">
        <img
          v-if="!errorImagen"
          v-motion="MOTION_HERO_MEDIA"
          :src="HERO_INFO.imagen"
          :alt="HERO_INFO.alt"
          width="1280"
          height="714"
          fetchpriority="high"
          decoding="async"
          @error="errorImagen = true"
        />
        <div v-else class="media-respaldo" aria-hidden="true">
          <strong>{{ HERO_INFO.respaldoTitulo }}</strong>
          <span>{{ HERO_INFO.respaldoSubtitulo }}</span>
        </div>
      </div>
    </div>
  </section>
</template>
