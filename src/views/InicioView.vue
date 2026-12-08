<script setup lang="ts">
import AmenidadesList from '@/components/inicio/AmenidadesList.vue';
import DisciplinaCard from '@/components/inicio/DisciplinaCard.vue';
import HeroSection from '@/components/inicio/HeroSection.vue';
import { AMENIDADES, DISCIPLINAS_CATALOGO } from '@/data/deportes';
import { MOTION_BLOQUE_LISTA, MOTION_SECCION_TITULO } from '@/utils/animaciones';
</script>

<template>
  <div>
    <HeroSection />

    <div class="contenedor">
      <section class="bloque-seccion" aria-labelledby="titulo-disciplinas">
        <div v-motion="MOTION_SECCION_TITULO" class="encabezado-bloque">
          <h2 id="titulo-disciplinas">Elige tu deporte</h2>
        </div>

        <div v-motion="MOTION_BLOQUE_LISTA" class="catalogo-cuadricula">
          <DisciplinaCard
            v-for="disciplina in DISCIPLINAS_CATALOGO"
            :key="disciplina.id"
            :disciplina="disciplina"
          />
        </div>
      </section>

      <section class="bloque-seccion" aria-labelledby="titulo-amenidades">
        <div v-motion="MOTION_SECCION_TITULO" class="encabezado-bloque">
          <h2 id="titulo-amenidades">Todo para disfrutar tu turno</h2>
        </div>

        <AmenidadesList :amenidades="AMENIDADES" />
      </section>
    </div>
  </div>
</template>
