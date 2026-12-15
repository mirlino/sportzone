<script setup lang="ts">
import { computed, h, ref } from 'vue';
import { useRouter } from 'vue-router';
import { toTypedSchema } from '@vee-validate/zod';
import {
  CalendarCheck2,
  CreditCard,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserCog,
  X,
  XCircle,
} from 'lucide-vue-next';
import { useForm } from 'vee-validate';
import { toast } from 'vue-sonner';
import ReservaFormModal from '@/components/admin/ReservaFormModal.vue';
import PasarelaPagoModal from '@/components/pagos/PasarelaPagoModal.vue';
import DataTable from '@/components/ui/DataTable.vue';
import type { SportzoneColumnDef } from '@/components/ui/tableFeatures';
import type { TransaccionPago } from '@/interfaces/pago.interface';
import type { EstadoReserva, ReservaItem } from '@/interfaces/reserva.interface';
import { useCanchasQuery } from '@/queries/useCanchasQuery';
import {
  useCancelarReservaMutation,
  useMisReservasQuery,
} from '@/queries/useReservasQuery';
import { perfilSchema } from '@/schemas/auth.schema';
import { extraerErrorApi } from '@/services/http/apiClient';
import { useAuthStore } from '@/stores/useAuthStore';
import { useReservaPendienteStore } from '@/stores/useReservaPendienteStore';
import {
  MOTION_CABECERA_PAGINA,
  MOTION_CONTENIDO_PAGINA,
  MOTION_POP_SUAVE,
} from '@/utils/animaciones';
import { formatearMoneda } from '@/utils/formato';

const router = useRouter();
const authStore = useAuthStore();
const reservaPendienteStore = useReservaPendienteStore();

const canchasQuery = useCanchasQuery();
const misReservasQuery = useMisReservasQuery(() => authStore.usuario?.id);
const cancelarMutation = useCancelarReservaMutation();

const editandoPerfil = ref(false);
const renovandoJwt = ref(false);
const modalReservaAbierto = ref(false);
const reservaEnEdicion = ref<ReservaItem | null>(null);
const modalPagoAbierto = ref(false);
const reservaParaPago = ref<ReservaItem | null>(null);

const perfilForm = useForm({
  validationSchema: toTypedSchema(perfilSchema),
  initialValues: {
    nombre: authStore.usuario?.nombre ?? '',
    telefono: authStore.usuario?.telefono ?? '',
  },
});

const [perfilNombre, perfilNombreAttrs] = perfilForm.defineField('nombre');
const [perfilTelefono, perfilTelefonoAttrs] = perfilForm.defineField('telefono');

const abrirEdicionPerfil = (): void => {
  perfilForm.resetForm({
    values: {
      nombre: authStore.usuario?.nombre ?? '',
      telefono: authStore.usuario?.telefono ?? '',
    },
  });
  editandoPerfil.value = true;
};

const guardarPerfil = perfilForm.handleSubmit(async (valores) => {
  try {
    await authStore.actualizarPerfil(valores);
    editandoPerfil.value = false;
    toast.success('Datos de perfil actualizados');
  } catch (err) {
    toast.error('No se pudo actualizar el perfil', {
      description: extraerErrorApi(err).message,
    });
  }
});

const probarRefreshJwt = async (): Promise<void> => {
  renovandoJwt.value = true;
  try {
    await authStore.renovarTokenManual();
    toast.success('Token JWT renovado correctamente', {
      description: 'Se emitió un nuevo Bearer accessToken mediante /api/auth/refresh.',
    });
  } catch (err) {
    toast.error('Error al renovar JWT', {
      description: extraerErrorApi(err).message,
    });
  } finally {
    renovandoJwt.value = false;
  }
};

const manejarLogout = async (): Promise<void> => {
  await authStore.cerrarSesion();
  toast.info('Sesión cerrada correctamente');
  await router.push({ name: 'login' });
};

const misReservas = computed(() => misReservasQuery.data.value ?? []);

const reservaRecienRegistrada = computed<ReservaItem | null>(() => {
  const destacada = reservaPendienteStore.reservaRecienCreada;
  if (!destacada) return null;
  // Mantener sincronizada con la lista viva de TanStack Query (ej. si cambia a Pagada o Cancelada)
  return misReservas.value.find((r) => r.id === destacada.id) ?? destacada;
});

const descartarAvisoReservaReciente = (): void => {
  reservaPendienteStore.establecerReservaRecienCreada(null);
};

const manejarPagoCompletado = (comprobante: TransaccionPago): void => {
  const destacada = reservaPendienteStore.reservaRecienCreada;
  if (destacada && reservaParaPago.value?.id === destacada.id) {
    reservaPendienteStore.establecerReservaRecienCreada({
      ...destacada,
      estado: 'Pagada',
      referenciaPago: comprobante.id,
    });
  }
};

const metricasUsuario = computed(() => {
  const lista = misReservas.value;
  const pendientesPago = lista.filter(
    (r) => r.estado === 'Pendiente' || r.estado === 'Confirmada',
  );
  const pagadas = lista.filter((r) => r.estado === 'Pagada');
  const totalPagado = pagadas.reduce((acc, r) => acc + r.montoTotal, 0);

  return {
    total: lista.length,
    pendientes: pendientesPago.length,
    pagadas: pagadas.length,
    invertido: totalPagado,
  };
});

const expiracionLegible = computed(() => {
  const exp = authStore.claimsJwt?.exp;
  if (!exp) return 'Sin token';
  return new Date(exp * 1000).toLocaleTimeString('es-DO', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
});

const abrirNuevaReserva = (): void => {
  reservaEnEdicion.value = null;
  modalReservaAbierto.value = true;
};

const abrirEditarReserva = (item: ReservaItem): void => {
  reservaEnEdicion.value = item;
  modalReservaAbierto.value = true;
};

const abrirPago = (item: ReservaItem): void => {
  reservaParaPago.value = item;
  modalPagoAbierto.value = true;
};

const cancelarTurno = async (item: ReservaItem): Promise<void> => {
  try {
    await cancelarMutation.mutateAsync(item.id);
    toast.info(`Reservación ${item.id} cancelada`);
  } catch (err) {
    toast.error('No se pudo cancelar la reservación', {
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

const columnasUsuario: SportzoneColumnDef<ReservaItem>[] = [
  {
    accessorKey: 'id',
    header: 'Código',
    cell: ({ row }) =>
      h('strong', { class: 'cifra-tabular codigo-resaltado' }, row.original.id),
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
    header: 'Total',
    cell: ({ row }) =>
      h(
        'strong',
        { class: 'cifra-tabular monto-tabla' },
        formatearMoneda(row.original.montoTotal),
      ),
  },
  {
    accessorKey: 'estado',
    header: 'Estado / Pago',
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
    header: 'Gestión',
    enableSorting: false,
    cell: ({ row }) => {
      const item = row.original;
      const puedePagar = item.estado === 'Pendiente' || item.estado === 'Confirmada';
      const puedeEditar = item.estado === 'Pendiente' || item.estado === 'Confirmada';

      return h('div', { class: 'acciones-celda' }, [
        puedePagar
          ? h(
              'button',
              {
                type: 'button',
                class: 'btn-tabla btn-tabla-cobrar',
                onClick: () => abrirPago(item),
              },
              [h(CreditCard, { size: 15 }), h('span', 'Pagar ahora')],
            )
          : null,
        puedeEditar
          ? h(
              'button',
              {
                type: 'button',
                class: 'btn-tabla',
                onClick: () => abrirEditarReserva(item),
              },
              [h(Pencil, { size: 15 }), h('span', 'Reprogramar')],
            )
          : null,
        puedeEditar
          ? h(
              'button',
              {
                type: 'button',
                class: 'btn-tabla btn-tabla-peligro',
                title: 'Cancelar reservación',
                onClick: () => cancelarTurno(item),
              },
              [h(XCircle, { size: 15 }), h('span', 'Cancelar')],
            )
          : null,
      ]);
    },
  },
];
</script>

<template>
  <div class="contenedor">
    <section class="bloque-seccion" aria-labelledby="titulo-mi-cuenta">
      <div v-motion="MOTION_CABECERA_PAGINA" class="panel-cabecera-flex">
        <div>
          <h1 id="titulo-mi-cuenta">Mi Sesión y Reservaciones</h1>
          <p class="reserva-subtitulo">
            Administra tus turnos deportivos, realiza pagos en línea y gestiona tu sesión activa.
          </p>
        </div>

        <div class="panel-cabecera-acciones">
          <button
            type="button"
            class="btn-secundario"
            :disabled="renovandoJwt"
            @click="probarRefreshJwt"
          >
            <RefreshCw :size="16" aria-hidden="true" />
            <span>{{ renovandoJwt ? 'Renovando...' : 'Renovar JWT' }}</span>
          </button>
          <button type="button" class="btn-peligro-suave" @click="manejarLogout">
            <LogOut :size="16" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>

      <!-- Tarjeta de sesión activa y perfil -->
      <div v-if="authStore.usuario" v-motion="MOTION_CONTENIDO_PAGINA" class="perfil-sesion-card">
        <div class="perfil-datos-principales">
          <div class="perfil-titulo-linea">
            <h2>{{ authStore.usuario.nombre }}</h2>
            <span
              class="badge-estado"
              :class="authStore.esAdmin ? 'badge-admin' : 'badge-info'"
            >
              <ShieldCheck :size="13" aria-hidden="true" />
              {{ authStore.esAdmin ? 'Administrador' : 'Cliente Verificado' }}
            </span>
          </div>
          <p class="texto-auxiliar cifra-tabular">
            {{ authStore.usuario.email }} · Tel: {{ authStore.usuario.telefono }} · JWT expira:
            <strong>{{ expiracionLegible }}</strong>
          </p>
        </div>

        <button
          v-if="!editandoPerfil"
          type="button"
          class="btn-secundario"
          @click="abrirEdicionPerfil"
        >
          <UserCog :size="17" aria-hidden="true" />
          <span>Editar mis datos</span>
        </button>

        <form v-else class="perfil-form-inline" novalidate @submit.prevent="guardarPerfil">
          <div class="campo-control">
            <label for="perf-nombre">Nombre</label>
            <input id="perf-nombre" v-model="perfilNombre" v-bind="perfilNombreAttrs" type="text" />
            <span class="campo-error">{{ perfilForm.errors.value.nombre }}</span>
          </div>
          <div class="campo-control">
            <label for="perf-tel">Teléfono</label>
            <input
              id="perf-tel"
              v-model="perfilTelefono"
              v-bind="perfilTelefonoAttrs"
              type="tel"
            />
            <span class="campo-error">{{ perfilForm.errors.value.telefono }}</span>
          </div>
          <div class="perfil-form-botones">
            <button type="submit" class="btn-reserva btn-compacto">Guardar</button>
            <button
              type="button"
              class="btn-secundario"
              @click="editandoPerfil = false"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>

      <!-- Aviso destacado cuando se acaba de registrar la cuenta con una solicitud de reserva automática -->
      <div
        v-if="reservaRecienRegistrada"
        v-motion="MOTION_POP_SUAVE"
        class="estado-reserva reserva-automatica-card"
        aria-live="polite"
      >
        <div class="confirmacion-cabecera-flex">
          <div>
            <div class="reserva-retenida-encabezado">
              <span class="badge-estado badge-exito">
                <CalendarCheck2 :size="13" aria-hidden="true" />
                Reserva registrada automáticamente al crear tu cuenta
              </span>
            </div>
            <h3>
              Turno {{ reservaRecienRegistrada.id }} ·
              <span :class="claseBadgeEstado(reservaRecienRegistrada.estado)">
                {{ reservaRecienRegistrada.estado }}
              </span>
            </h3>
            <p>
              {{
                reservaRecienRegistrada.estado === 'Pagada'
                  ? `Pago confirmado (${reservaRecienRegistrada.referenciaPago}). ¡Tu cancha ya está lista!`
                  : 'Tu solicitud fue asociada a tu nueva cuenta en estado Pendiente. Puedes completarla con pago en línea cuando gustes.'
              }}
            </p>
          </div>

          <div class="reserva-automatica-acciones">
            <button
              v-if="
                reservaRecienRegistrada.estado === 'Pendiente' ||
                reservaRecienRegistrada.estado === 'Confirmada'
              "
              type="button"
              class="btn-reserva btn-compacto"
              @click="abrirPago(reservaRecienRegistrada)"
            >
              <CreditCard :size="17" aria-hidden="true" />
              <span>Pagar ahora</span>
            </button>
            <button
              type="button"
              class="btn-secundario"
              aria-label="Ocultar resumen de reserva reciente"
              @click="descartarAvisoReservaReciente"
            >
              <X :size="16" aria-hidden="true" />
              <span>Ocultar</span>
            </button>
          </div>
        </div>

        <ul class="estado-resumen">
          <li>
            <strong>Cancha y disciplina:</strong> {{ reservaRecienRegistrada.canchaNombre }} ({{
              reservaRecienRegistrada.disciplinaNombre
            }})
          </li>
          <li>
            <strong>Fecha y horario:</strong> {{ reservaRecienRegistrada.fecha }} ·
            {{ reservaRecienRegistrada.horarioTexto }} ({{
              reservaRecienRegistrada.cantidadHoras
            }}
            {{ reservaRecienRegistrada.cantidadHoras === 1 ? 'hora' : 'horas' }})
          </li>
          <li>
            <strong>Responsable:</strong> {{ reservaRecienRegistrada.nombreCliente }} · Tel:
            {{ reservaRecienRegistrada.telefonoCliente }}
          </li>
          <li>
            <strong>Total:</strong> {{ formatearMoneda(reservaRecienRegistrada.montoTotal) }} ({{
              formatearMoneda(reservaRecienRegistrada.precioHora)
            }}/h)
          </li>
        </ul>
      </div>

      <!-- KPIs personales -->
      <div class="kpi-cuadricula">
        <article class="kpi-card">
          <span class="kpi-etiqueta">Mis reservaciones</span>
          <strong class="kpi-valor cifra-tabular">{{ metricasUsuario.total }}</strong>
        </article>
        <article class="kpi-card">
          <span class="kpi-etiqueta">Pendientes de pago</span>
          <strong class="kpi-valor cifra-tabular">{{ metricasUsuario.pendientes }}</strong>
        </article>
        <article class="kpi-card">
          <span class="kpi-etiqueta">Turnos pagados</span>
          <strong class="kpi-valor cifra-tabular">{{ metricasUsuario.pagadas }}</strong>
        </article>
        <article class="kpi-card">
          <span class="kpi-etiqueta">Total pagado</span>
          <strong class="kpi-valor cifra-tabular">
            {{ formatearMoneda(metricasUsuario.invertido) }}
          </strong>
        </article>
      </div>

      <!-- Tabla TanStack de Mis Reservaciones -->
      <div class="encabezado-bloque">
        <h2>Historial y gestión de mis turnos</h2>
      </div>

      <DataTable
        :data="misReservas"
        :columns="columnasUsuario"
        :cargando="misReservasQuery.isLoading.value"
        placeholder-busqueda="Buscar en mis reservaciones por código, cancha o fecha..."
        mensaje-vacio="Aún no tienes reservaciones asociadas a tu cuenta."
        aria-label="Tabla de mis reservaciones"
      >
        <template #toolbar>
          <button type="button" class="btn-reserva btn-compacto" @click="abrirNuevaReserva">
            <Plus :size="18" aria-hidden="true" />
            <span>Reservar nueva cancha</span>
          </button>
        </template>
      </DataTable>
    </section>

    <ReservaFormModal
      :abierto="modalReservaAbierto"
      :reserva-editar="reservaEnEdicion"
      :canchas="canchasQuery.data.value ?? []"
      :datos-usuario-defecto="
        authStore.usuario
          ? {
              id: authStore.usuario.id,
              nombre: authStore.usuario.nombre,
              telefono: authStore.usuario.telefono,
              email: authStore.usuario.email,
            }
          : null
      "
      @cerrar="modalReservaAbierto = false"
    />

    <PasarelaPagoModal
      :abierto="modalPagoAbierto"
      :reserva="reservaParaPago"
      @cerrar="modalPagoAbierto = false"
      @pagado="manejarPagoCompletado"
    />
  </div>
</template>
