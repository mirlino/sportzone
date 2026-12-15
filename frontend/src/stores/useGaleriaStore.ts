import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { CATEGORIAS_GALERIA, IMAGENES_GALERIA } from '@/data/galeria';
import type { CategoriaGaleria, ImagenGaleria } from '@/types/sportzone';
import { normalizarTexto } from '@/utils/formato';

// Índice de texto pre-normalizado una sola vez en memoria para evitar re-normalizar en cada tecla
const CATALOGO_INDEXADO = IMAGENES_GALERIA.map((item) => ({
  item,
  textoIndexado: normalizarTexto(
    [item.titulo, item.disciplina, item.descripcion, ...item.etiquetas].join(' '),
  ),
}));

export const useGaleriaStore = defineStore('galeria', () => {
  const consulta = ref('');
  const categoriaActiva = ref<CategoriaGaleria>('todas');
  const visorAbierto = ref(false);
  const indiceVisor = ref(0);

  const categorias = CATEGORIAS_GALERIA;
  const totalImagenes = IMAGENES_GALERIA.length;

  const tieneBusquedaActiva = computed(() => consulta.value.trim().length > 0);

  const imagenesFiltradas = computed<ImagenGaleria[]>(() => {
    const terminos = normalizarTexto(consulta.value)
      .split(/\s+/)
      .filter(Boolean);

    const resultado: ImagenGaleria[] = [];

    for (const entrada of CATALOGO_INDEXADO) {
      if (
        categoriaActiva.value !== 'todas' &&
        entrada.item.categoria !== categoriaActiva.value
      ) {
        continue;
      }

      if (
        terminos.length === 0 ||
        terminos.every((termino) => entrada.textoIndexado.includes(termino))
      ) {
        resultado.push(entrada.item);
      }
    }

    return resultado;
  });

  const textoContador = computed(() => {
    const visibles = imagenesFiltradas.value.length;
    if (visibles === totalImagenes && !tieneBusquedaActiva.value && categoriaActiva.value === 'todas') {
      return `Mostrando todas las fotografías (${totalImagenes})`;
    }
    if (visibles === 1) {
      return `Mostrando 1 fotografía de ${totalImagenes}`;
    }
    return `Mostrando ${visibles} fotografías de ${totalImagenes}`;
  });

  const imagenActualVisor = computed<ImagenGaleria | null>(
    () => imagenesFiltradas.value[indiceVisor.value] ?? null,
  );

  const tieneNavegacionVisor = computed(() => imagenesFiltradas.value.length > 1);

  const setCategoria = (categoria: CategoriaGaleria): void => {
    categoriaActiva.value = categoria;
  };

  const limpiarBusqueda = (): void => {
    consulta.value = '';
  };

  const restablecerFiltros = (): void => {
    consulta.value = '';
    categoriaActiva.value = 'todas';
  };

  const abrirVisor = (indice: number): void => {
    const total = imagenesFiltradas.value.length;
    if (total === 0) return;
    indiceVisor.value = ((indice % total) + total) % total;
    visorAbierto.value = true;
  };

  const cerrarVisor = (): void => {
    visorAbierto.value = false;
  };

  const navegarVisor = (delta: number): void => {
    const total = imagenesFiltradas.value.length;
    if (total <= 1) return;
    indiceVisor.value = ((indiceVisor.value + delta) % total + total) % total;
  };

  return {
    consulta,
    categoriaActiva,
    visorAbierto,
    indiceVisor,
    categorias,
    totalImagenes,
    tieneBusquedaActiva,
    imagenesFiltradas,
    textoContador,
    imagenActualVisor,
    tieneNavegacionVisor,
    setCategoria,
    limpiarBusqueda,
    restablecerFiltros,
    abrirVisor,
    cerrarVisor,
    navegarVisor,
  };
});
