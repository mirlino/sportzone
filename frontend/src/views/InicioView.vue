<script setup lang="ts">
import { computed } from 'vue';
import AmenidadesList from '@/components/inicio/AmenidadesList.vue';
import DisciplinaCard from '@/components/inicio/DisciplinaCard.vue';
import HeroSection from '@/components/inicio/HeroSection.vue';
import { AMENIDADES, DISCIPLINAS_CATALOGO } from '@/data/deportes';
import { useCanchasQuery } from '@/queries/useCanchasQuery';
import type { DisciplinaCatalogo } from '@/types/sportzone';
import { MOTION_BLOQUE_LISTA, MOTION_SECCION_TITULO } from '@/utils/animaciones';
import { formatearMoneda } from '@/utils/formato';

const canchasQuery = useCanchasQuery();

/**
 * Sincroniza dinámicamente las tarifas mostradas en portada con los precios vigentes del CRUD administrativo.
 */
const disciplinasSincronizadas = computed<DisciplinaCatalogo[]>(() => {
  const canchas = canchasQuery.data.value;
  if (!canchas || canchas.length === 0) {
    return DISCIPLINAS_CATALOGO;
  }

  return DISCIPLINAS_CATALOGO.map((disc) => {
    const asociadas = canchas.filter((c) => c.disciplinaId === disc.id && c.activa);
    if (asociadas.length === 0) return disc;

    const tarifas =
      asociadas.length === 1 && asociadas[0] && asociadas[0].nombre.toLowerCase() === disc.nombre.toLowerCase()
        ? [`${formatearMoneda(asociadas[0].precioHora)}/h`]
        : asociadas.map((c) => `${c.nombre} · ${formatearMoneda(c.precioHora)}/h`);

    return {
      ...disc,
      tarifas,
    };
  });
});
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
            v-for="disciplina in disciplinasSincronizadas"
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
