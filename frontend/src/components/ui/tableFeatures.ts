import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  type ColumnDef,
  type RowData,
} from '@tanstack/vue-table';

/**
 * Conjunto estático y tree-shakeable de características TanStack Table v9 utilizadas en SportZone:
 * filtrado global/por columna, ordenamiento alfanumérico/básico y paginación en cliente.
 */
export const sportzoneTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
  },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
  },
});

export type SportzoneTableFeatures = typeof sportzoneTableFeatures;

/**
 * Alias conveniente para definir arreglos de columnas tipadas sobre `SportzoneTableFeatures`.
 */
export type SportzoneColumnDef<TData extends RowData> = ColumnDef<
  SportzoneTableFeatures,
  TData,
  unknown
>;
