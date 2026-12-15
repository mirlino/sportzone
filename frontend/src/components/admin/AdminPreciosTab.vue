<script setup lang="ts">
import { h, ref } from 'vue';
import { Pencil, Plus, Power, Trash2 } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import CanchaPrecioModal from '@/components/admin/CanchaPrecioModal.vue';
import DataTable from '@/components/ui/DataTable.vue';
import type { SportzoneColumnDef } from '@/components/ui/tableFeatures';
import type { CanchaTarifa } from '@/interfaces/cancha.interface';
import {
  useActualizarCanchaMutation,
  useEliminarCanchaMutation,
} from '@/queries/useCanchasQuery';
import { extraerErrorApi } from '@/services/http/apiClient';
import { formatearMoneda } from '@/utils/formato';

defineProps<{
  canchas: CanchaTarifa[];
  cargando: boolean;
}>();

const actualizarMutation = useActualizarCanchaMutation();
const eliminarMutation = useEliminarCanchaMutation();

const modalAbierto = ref(false);
const canchaEnEdicion = ref<CanchaTarifa | null>(null);

const abrirNueva = (): void => {
  canchaEnEdicion.value = null;
  modalAbierto.value = true;
};

const abrirEditar = (item: CanchaTarifa): void => {
  canchaEnEdicion.value = item;
  modalAbierto.value = true;
};

const alternarDisponibilidad = async (item: CanchaTarifa): Promise<void> => {
  try {
    const actualizada = await actualizarMutation.mutateAsync({
      id: item.id,
      payload: { activa: !item.activa },
    });
    toast.info(
      actualizada.activa
        ? `"${actualizada.nombre}" habilitada nuevamente`
        : `"${actualizada.nombre}" marcada en mantenimiento`,
    );
  } catch (err) {
    toast.error('No se pudo actualizar el estado', {
      description: extraerErrorApi(err).message,
    });
  }
};

const eliminarCancha = async (item: CanchaTarifa): Promise<void> => {
  try {
    await eliminarMutation.mutateAsync(item.id);
    toast.success(`Cancha "${item.nombre}" eliminada`);
  } catch (err) {
    toast.error('No se puede eliminar esta cancha', {
      description: extraerErrorApi(err).message,
    });
  }
};

const columnas: SportzoneColumnDef<CanchaTarifa>[] = [
  {
    accessorKey: 'nombre',
    header: 'Cancha / Área',
    cell: ({ row }) =>
      h('div', { class: 'celda-doble' }, [
        h('strong', row.original.nombre),
        h('span', { class: 'texto-auxiliar' }, row.original.descripcion),
      ]),
  },
  {
    accessorKey: 'disciplinaNombre',
    header: 'Disciplina',
  },
  {
    accessorKey: 'precioHora',
    header: 'Tarifa / Hora',
    cell: ({ row }) =>
      h(
        'strong',
        { class: 'cifra-tabular monto-tabla' },
        `${formatearMoneda(row.original.precioHora)}/h`,
      ),
  },
  {
    accessorKey: 'activa',
    header: 'Estado',
    cell: ({ row }) =>
      h(
        'span',
        {
          class: row.original.activa
            ? 'badge-estado badge-exito'
            : 'badge-estado badge-error',
        },
        row.original.activa ? 'Activa' : 'Mantenimiento',
      ),
  },
  {
    id: 'acciones',
    header: 'Acciones',
    enableSorting: false,
    cell: ({ row }) => {
      const item = row.original;
      return h('div', { class: 'acciones-celda' }, [
        h(
          'button',
          {
            type: 'button',
            class: 'btn-tabla',
            onClick: () => abrirEditar(item),
          },
          [h(Pencil, { size: 15 }), h('span', 'Editar tarifa')],
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'btn-tabla',
            title: item.activa ? 'Poner en mantenimiento' : 'Activar cancha',
            onClick: () => alternarDisponibilidad(item),
          },
          [h(Power, { size: 15 }), h('span', item.activa ? 'Pausar' : 'Activar')],
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'btn-tabla btn-tabla-icono btn-tabla-peligro',
            title: 'Eliminar cancha',
            'aria-label': `Eliminar cancha ${item.nombre}`,
            onClick: () => eliminarCancha(item),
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
      :data="canchas"
      :columns="columnas"
      :cargando="cargando"
      placeholder-busqueda="Buscar por cancha, disciplina o tarifa..."
      mensaje-vacio="No hay canchas registradas."
      aria-label="Tabla administrativa de canchas y precios"
    >
      <template #toolbar>
        <button type="button" class="btn-reserva btn-compacto" @click="abrirNueva">
          <Plus :size="18" aria-hidden="true" />
          <span>Nueva cancha / tarifa</span>
        </button>
      </template>
    </DataTable>

    <CanchaPrecioModal
      :abierto="modalAbierto"
      :cancha-editar="canchaEnEdicion"
      @cerrar="modalAbierto = false"
    />
  </div>
</template>
