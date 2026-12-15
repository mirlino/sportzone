<script setup lang="ts" generic="TData extends RowData">
import { computed, ref, watch } from 'vue';
import {
  FlexRender,
  useTable,
  type PaginationState,
  type RowData,
  type SortingState,
  type Updater,
} from '@tanstack/vue-table';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-vue-next';
import {
  sportzoneTableFeatures,
  type SportzoneColumnDef,
  type SportzoneTableFeatures,
} from '@/components/ui/tableFeatures';

const props = withDefaults(
  defineProps<{
    /** Filas reactivas provenientes de TanStack Query. */
    data: readonly TData[];
    /** Definición de columnas TanStack Table. */
    columns: SportzoneColumnDef<TData>[];
    /** Indica si la consulta asociada está cargando inicialmente. */
    cargando?: boolean;
    /** Placeholder del buscador global integrado. */
    placeholderBusqueda?: string;
    /** Mensaje mostrado cuando no existen registros que coincidan. */
    mensajeVacio?: string;
    /** Cantidad inicial de filas por página. */
    tamanoPaginaInicial?: number;
    /** Etiqueta accesible para la tabla. */
    ariaLabel?: string;
  }>(),
  {
    cargando: false,
    placeholderBusqueda: 'Buscar en la tabla...',
    mensajeVacio: 'No se encontraron registros para mostrar.',
    tamanoPaginaInicial: 6,
    ariaLabel: 'Tabla de datos',
  },
);

const globalFilter = ref('');
const sorting = ref<SortingState>([]);
const pagination = ref<PaginationState>({
  pageIndex: 0,
  pageSize: props.tamanoPaginaInicial,
});

// Reiniciar a la primera página cuando cambian los datos filtrados o la búsqueda
watch(
  () => [globalFilter.value, props.data.length],
  () => {
    pagination.value = { ...pagination.value, pageIndex: 0 };
  },
);

const datosReactivos = computed(() => props.data);
const estadoTabla = computed(() => ({
  globalFilter: globalFilter.value,
  sorting: sorting.value,
  pagination: pagination.value,
}));

const table = useTable<SportzoneTableFeatures, TData>({
  features: sportzoneTableFeatures,
  data: datosReactivos,
  columns: props.columns,
  globalFilterFn: 'includesString',
  state: estadoTabla,
  onGlobalFilterChange: (updater: Updater<string>) => {
    globalFilter.value =
      typeof updater === 'function' ? updater(globalFilter.value) : String(updater ?? '');
  },
  onSortingChange: (updater: Updater<SortingState>) => {
    sorting.value = typeof updater === 'function' ? updater(sorting.value) : updater;
  },
  onPaginationChange: (updater: Updater<PaginationState>) => {
    pagination.value = typeof updater === 'function' ? updater(pagination.value) : updater;
  },
});

const totalFiltrados = computed(() => table.getPrePaginatedRowModel().rows.length);
const totalPaginas = computed(() => Math.max(1, table.getPageCount()));
const paginaActual = computed(() => pagination.value.pageIndex + 1);

const rangoMostrado = computed(() => {
  if (totalFiltrados.value === 0) return '0 registros';
  const inicio = pagination.value.pageIndex * pagination.value.pageSize + 1;
  const fin = Math.min(inicio + pagination.value.pageSize - 1, totalFiltrados.value);
  return `Mostrando ${inicio}–${fin} de ${totalFiltrados.value}`;
});

const cambiarTamanoPagina = (event: Event): void => {
  const nuevoTamano = Number((event.target as HTMLSelectElement).value) || 6;
  table.setPageSize(nuevoTamano);
};
</script>

<template>
  <div class="tabla-contenedor-raiz">
    <div class="tabla-barra-controles">
      <div class="tabla-buscador-wrap">
        <Search :size="18" class="tabla-buscador-icono" aria-hidden="true" />
        <input
          v-model="globalFilter"
          type="search"
          class="tabla-buscador-input"
          :placeholder="placeholderBusqueda"
          :aria-label="placeholderBusqueda"
        />
      </div>

      <div class="tabla-acciones-extra">
        <slot name="toolbar" />
      </div>
    </div>

    <div class="tabla-scroll-wrap">
      <table class="tabla-datos" :aria-label="ariaLabel">
        <thead>
          <tr v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
            <th
              v-for="header in headerGroup.headers"
              :key="header.id"
              scope="col"
              :class="{
                'th-ordenable': header.column.getCanSort(),
                'th-acciones': header.column.id === 'acciones',
              }"
            >
              <button
                v-if="!header.isPlaceholder && header.column.getCanSort()"
                type="button"
                class="th-boton-orden"
                @click="header.column.toggleSorting()"
              >
                <span>
                  <FlexRender :header="header" />
                </span>
                <ArrowUp
                  v-if="header.column.getIsSorted() === 'asc'"
                  :size="15"
                  aria-hidden="true"
                />
                <ArrowDown
                  v-else-if="header.column.getIsSorted() === 'desc'"
                  :size="15"
                  aria-hidden="true"
                />
                <ArrowUpDown v-else :size="14" class="icono-orden-neutro" aria-hidden="true" />
              </button>
              <span v-else-if="!header.isPlaceholder">
                <FlexRender :header="header" />
              </span>
            </th>
          </tr>
        </thead>

        <tbody v-if="cargando">
          <tr v-for="fila in 4" :key="fila">
            <td :colspan="columns.length" class="tabla-celda-estado">
              <div class="skeleton-barra"></div>
            </td>
          </tr>
        </tbody>

        <tbody v-else-if="table.getRowModel().rows.length > 0">
          <tr v-for="row in table.getRowModel().rows" :key="row.id">
            <td
              v-for="cell in row.getAllCells()"
              :key="cell.id"
              :class="{ 'td-acciones': cell.column.id === 'acciones' }"
            >
              <FlexRender :cell="cell" />
            </td>
          </tr>
        </tbody>

        <tbody v-else>
          <tr>
            <td :colspan="columns.length" class="tabla-celda-vacia">
              {{ mensajeVacio }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="tabla-paginacion">
      <span class="tabla-resumen cifra-tabular" aria-live="polite">
        {{ rangoMostrado }}
      </span>

      <div class="tabla-paginacion-controles">
        <label class="tabla-tamano-label">
          <span>Filas:</span>
          <select
            :value="pagination.pageSize"
            class="tabla-tamano-select"
            aria-label="Filas por página"
            @change="cambiarTamanoPagina"
          >
            <option :value="6">6</option>
            <option :value="10">10</option>
            <option :value="20">20</option>
          </select>
        </label>

        <span class="tabla-pagina-actual cifra-tabular">
          Pág. {{ paginaActual }} / {{ totalPaginas }}
        </span>

        <button
          type="button"
          class="btn-paginacion"
          :disabled="!table.getCanPreviousPage()"
          aria-label="Página anterior"
          @click="table.previousPage()"
        >
          <ChevronLeft :size="18" aria-hidden="true" />
        </button>

        <button
          type="button"
          class="btn-paginacion"
          :disabled="!table.getCanNextPage()"
          aria-label="Página siguiente"
          @click="table.nextPage()"
        >
          <ChevronRight :size="18" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>
