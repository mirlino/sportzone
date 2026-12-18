<script setup lang="ts">
import { computed, h, ref } from 'vue';
import { Pencil, Plus, ShieldCheck, Trash2, UserCheck } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import UsuarioFormModal from '@/components/admin/UsuarioFormModal.vue';
import DataTable from '@/components/ui/DataTable.vue';
import type { SportzoneColumnDef } from '@/components/ui/tableFeatures';
import type { RolUsuario, UsuarioSesion } from '@/interfaces/auth.interface';
import {
  useActualizarUsuarioMutation,
  useEliminarUsuarioMutation,
  useUsuariosQuery,
} from '@/queries/useUsuariosQuery';
import { extraerErrorApi } from '@/services/http/apiClient';
import { useAuthStore } from '@/stores/useAuthStore';

const authStore = useAuthStore();
const usuariosQuery = useUsuariosQuery();
const actualizarMutation = useActualizarUsuarioMutation();
const eliminarMutation = useEliminarUsuarioMutation();

const filtroRol = ref<'TODOS' | RolUsuario>('TODOS');
const modalAbierto = ref(false);
const usuarioEnEdicion = ref<UsuarioSesion | null>(null);

const listaFiltrada = computed(() => {
  const base = usuariosQuery.data.value ?? [];
  if (filtroRol.value === 'TODOS') return base;
  return base.filter((u) => u.rol === filtroRol.value);
});

const abrirNuevo = (): void => {
  usuarioEnEdicion.value = null;
  modalAbierto.value = true;
};

const abrirEditar = (u: UsuarioSesion): void => {
  usuarioEnEdicion.value = u;
  modalAbierto.value = true;
};

const alternarEstado = async (u: UsuarioSesion): Promise<void> => {
  try {
    const res = await actualizarMutation.mutateAsync({
      id: u.id,
      payload: { activo: !u.activo },
    });
    toast.info(res.activo ? `Cuenta de ${res.nombre} activada` : `Cuenta de ${res.nombre} suspendida`);
  } catch (err) {
    toast.error('Operación no permitida', {
      description: extraerErrorApi(err).message,
    });
  }
};

const eliminarUsuario = async (u: UsuarioSesion): Promise<void> => {
  try {
    await eliminarMutation.mutateAsync(u.id);
    toast.success(`Usuario "${u.nombre}" eliminado`);
  } catch (err) {
    toast.error('No se pudo eliminar el usuario', {
      description: extraerErrorApi(err).message,
    });
  }
};

const columnas: SportzoneColumnDef<UsuarioSesion>[] = [
  {
    accessorKey: 'nombre',
    header: 'Usuario',
    cell: ({ row }) =>
      h('div', { class: 'celda-doble' }, [
        h('strong', row.original.nombre),
        h('span', { class: 'texto-auxiliar cifra-tabular' }, row.original.id),
      ]),
  },
  {
    accessorKey: 'email',
    header: 'Contacto',
    cell: ({ row }) =>
      h('div', { class: 'celda-doble' }, [
        h('span', row.original.email),
        h('span', { class: 'texto-auxiliar cifra-tabular' }, row.original.telefono),
      ]),
  },
  {
    accessorKey: 'rol',
    header: 'Rol',
    cell: ({ row }) =>
      h(
        'span',
        {
          class:
            row.original.rol === 'admin'
              ? 'badge-estado badge-admin'
              : 'badge-estado badge-info',
        },
        [
          row.original.rol === 'admin'
            ? h(ShieldCheck, { size: 13 })
            : h(UserCheck, { size: 13 }),
          h('span', row.original.rol === 'admin' ? 'Administrador' : 'Cliente'),
        ],
      ),
  },
  {
    accessorKey: 'activo',
    header: 'Estado',
    cell: ({ row }) =>
      h(
        'span',
        {
          class: row.original.activo
            ? 'badge-estado badge-exito'
            : 'badge-estado badge-error',
        },
        row.original.activo ? 'Activo' : 'Suspendido',
      ),
  },
  {
    id: 'acciones',
    header: 'Acciones',
    enableSorting: false,
    cell: ({ row }) => {
      const u = row.original;
      const esMismoUsuario = authStore.usuario?.id === u.id;

      return h('div', { class: 'acciones-celda' }, [
        h(
          'button',
          {
            type: 'button',
            class: 'btn-tabla',
            onClick: () => abrirEditar(u),
          },
          [h(Pencil, { size: 15 }), h('span', 'Editar')],
        ),
        !esMismoUsuario
          ? h(
              'button',
              {
                type: 'button',
                class: 'btn-tabla',
                onClick: () => alternarEstado(u),
              },
              [h('span', u.activo ? 'Suspender' : 'Activar')],
            )
          : null,
        !esMismoUsuario
          ? h(
              'button',
              {
                type: 'button',
                class: 'btn-tabla btn-tabla-icono btn-tabla-peligro',
                title: 'Eliminar usuario',
                'aria-label': `Eliminar usuario ${u.nombre}`,
                onClick: () => eliminarUsuario(u),
              },
              [h(Trash2, { size: 15 })],
            )
          : null,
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
      :cargando="usuariosQuery.isLoading.value"
      placeholder-busqueda="Buscar por nombre, correo, teléfono o ID..."
      mensaje-vacio="No se encontraron usuarios."
      aria-label="Tabla administrativa de usuarios"
    >
      <template #toolbar>
        <select
          v-model="filtroRol"
          class="filtro-select-tabla"
          aria-label="Filtrar usuarios por rol"
        >
          <option value="TODOS">Todos los roles</option>
          <option value="admin">Administradores</option>
          <option value="cliente">Clientes</option>
        </select>

        <button type="button" class="btn-reserva btn-compacto" @click="abrirNuevo">
          <Plus :size="18" aria-hidden="true" />
          <span>Nuevo usuario</span>
        </button>
      </template>
    </DataTable>

    <UsuarioFormModal
      :abierto="modalAbierto"
      :usuario-editar="usuarioEnEdicion"
      @cerrar="modalAbierto = false"
    />
  </div>
</template>
