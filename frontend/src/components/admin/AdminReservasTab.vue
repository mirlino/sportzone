<script setup lang="ts">
import { computed, h, ref } from 'vue';
import { CreditCard, Pencil, Plus, Trash2 } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import ReservaFormModal from '@/components/admin/ReservaFormModal.vue';
import PasarelaPagoModal from '@/components/pagos/PasarelaPagoModal.vue';
import DataTable from '@/components/ui/DataTable.vue';
import type { SportzoneColumnDef } from '@/components/ui/tableFeatures';
import type { CanchaTarifa } from '@/interfaces/cancha.interface';
import type { EstadoReserva, ReservaItem } from '@/interfaces/reserva.interface';
import {
  useEliminarReservaMutation,
  useTodasReservasQuery,
} from '@/queries/useReservasQuery';
import { extraerErrorApi } from '@/services/http/apiClient';
import { formatearMoneda } from '@/utils/formato';

defineProps<{
  canchas: CanchaTarifa[];
}>();

const reservasQuery = useTodasReservasQuery();
const eliminarMutation = useEliminarReservaMutation();

const filtroEstado = ref<'TODOS' | EstadoReserva>('TODOS');
const modalFormAbierto = ref(false);
const reservaEnEdicion = ref<ReservaItem | null>(null);
const reservaParaPago = ref<ReservaItem | null>(null);
const modalPagoAbierto = ref(false);

const listaFiltrada = computed(() => {
  const base = reservasQuery.data.value ?? [];
  if (filtroEstado.value === 'TODOS') return base;
  return base.filter((r) => r.estado === filtroEstado.value);
});

const abrirNueva = (): void => {
  reservaEnEdicion.value = null;
  modalFormAbierto.value = true;
};

const abrirEditar = (item: ReservaItem): void => {
  reservaEnEdicion.value = item;
  modalFormAbierto.value = true;
};

const abrirCobro = (item: ReservaItem): void => {
  reservaParaPago.value = item;
  modalPagoAbierto.value = true;
};

const confirmarEliminar = async (item: ReservaItem): Promise<void> => {
  try {
    await eliminarMutation.mutateAsync(item.id);
    toast.success(`Reservación ${item.id} eliminada`);
  } catch (err) {
    toast.error('Error al eliminar reservación', {
      description: extraerErrorApi(err).message,
    });
  }
};

const claseBadgeEstado = (estado: EstadoReserva): string => {
  switch (estado) {
    case 'Pagada':
      return 'badge-estado badge-exito';
    case 'Confirmada':
      return 'badge-estado badge-info';
    case 'Cancelada':
      return 'badge-estado badge-error';
    default:
      return 'badge-estado badge-alerta';
  }
};

const columnas: SportzoneColumnDef<ReservaItem>[] = [
  {
    accessorKey: 'id',
    header: 'Código',
    cell: ({ row }) =>
      h('strong', { class: 'cifra-tabular codigo-resaltado' }, row.original.id),
  },
  {
    accessorKey: 'nombreCliente',
    header: 'Cliente',
    cell: ({ row }) =>
      h('div', { class: 'celda-doble' }, [
        h('strong', row.original.nombreCliente),
        h('span', { class: 'texto-auxiliar cifra-tabular' }, row.original.telefonoCliente),
      ]),
  },
  {
    accessorKey: 'canchaNombre',
    header: 'Cancha / Deporte',
    cell: ({ row }) =>
      h('div', { class: 'celda-doble' }, [
        h('strong', row.original.canchaNombre),
        h('span', { class: 'texto-auxiliar' }, row.original.disciplinaNombre),
      ]),
  },
  {
    accessorKey: 'fecha',
    header: 'Fecha y Horario',
    cell: ({ row }) =>
      h('div', { class: 'celda-doble cifra-tabular' }, [
        h('strong', row.original.fecha),
        h(
          'span',
          { class: 'texto-auxiliar' },
          `${row.original.horarioTexto} (${row.original.cantidadHoras}h)`,
        ),
      ]),
  },
  {
    accessorKey: 'montoTotal',
    header: 'Monto',
    cell: ({ row }) =>
      h(
        'strong',
        { class: 'cifra-tabular monto-tabla' },
        formatearMoneda(row.original.montoTotal),
      ),
  },
  {
    accessorKey: 'estado',
    header: 'Estado',
    cell: ({ row }) =>
      h('div', { class: 'celda-doble' }, [
        h('span', { class: claseBadgeEstado(row.original.estado) }, row.original.estado),
        row.original.referenciaPago
          ? h('small', { class: 'texto-auxiliar cifra-tabular' }, row.original.referenciaPago)
          : null,
      ]),
  },
  {
    id: 'acciones',
    header: 'Acciones',
    enableSorting: false,
    cell: ({ row }) => {
      const item = row.original;
      const puedeCobrar = item.estado !== 'Pagada' && item.estado !== 'Cancelada';

      return h('div', { class: 'acciones-celda' }, [
        puedeCobrar
          ? h(
              'button',
              {
                type: 'button',
                class: 'btn-tabla btn-tabla-cobrar',
                title: 'Cobrar en pasarela',
                onClick: () => abrirCobro(item),
              },
              [h(CreditCard, { size: 15 }), h('span', 'Cobrar')],
            )
          : null,
        h(
          'button',
          {
            type: 'button',
            class: 'btn-tabla',
            title: 'Editar reservación',
            onClick: () => abrirEditar(item),
          },
          [h(Pencil, { size: 15 }), h('span', 'Editar')],
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'btn-tabla btn-tabla-icono btn-tabla-peligro',
            title: 'Eliminar reservación',
            'aria-label': `Eliminar reservación ${item.id}`,
            onClick: () => confirmarEliminar(item),
          },
          [h(Trash2, { size: 15 })],
        ),
      ]);
    },
  },
];
</script>

<template>
  <div>
    <DataTable
      :data="listaFiltrada"
      :columns="columnas"
      :cargando="reservasQuery.isLoading.value"
      placeholder-busqueda="Buscar por código, cliente, cancha o fecha..."
      mensaje-vacio="No hay reservaciones que coincidan con el filtro seleccionado."
      aria-label="Tabla administrativa de reservaciones"
    >
      <template #toolbar>
        <select
          v-model="filtroEstado"
          class="filtro-select-tabla"
          aria-label="Filtrar reservaciones por estado"
        >
          <option value="TODOS">Todos los estados</option>
          <option value="Pendiente">Pendientes</option>
          <option value="Confirmada">Confirmadas</option>
          <option value="Pagada">Pagadas</option>
          <option value="Cancelada">Canceladas</option>
        </select>

        <button type="button" class="btn-reserva btn-compacto" @click="abrirNueva">
          <Plus :size="18" aria-hidden="true" />
          <span>Nueva reserva</span>
        </button>
      </template>
    </DataTable>

    <ReservaFormModal
      :abierto="modalFormAbierto"
      :reserva-editar="reservaEnEdicion"
      :canchas="canchas"
      modo-admin
      @cerrar="modalFormAbierto = false"
    />

    <PasarelaPagoModal
      :abierto="modalPagoAbierto"
      :reserva="reservaParaPago"
      @cerrar="modalPagoAbierto = false"
    />
  </div>
</template>
