<script setup lang="ts">
import { Clock, MapPin } from 'lucide-vue-next';
</script>

<template>
  <footer class="pie-sitio">
    <div class="contenedor pie-contenido">
      <span class="pie-marca">SportZone</span>
      <div class="pie-datos">
        <span class="pie-dato">
          <MapPin :size="16" aria-hidden="true" />
          Av. Charles de Gaulle, Santo Domingo Este
        </span>
        <span class="pie-dato cifra-tabular">
          <Clock :size="16" aria-hidden="true" />
          Lunes a domingo, 7:00 a. m. a 10:00 p. m.
        </span>
        <span class="pie-dato">© 2026 SportZone</span>
      </div>
    </div>
  </footer>
</template>
