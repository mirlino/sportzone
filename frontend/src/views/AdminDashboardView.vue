<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  CalendarCheck2,
  DollarSign,
  RotateCcw,
  Tag,
  Users,
} from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import AdminPreciosTab from '@/components/admin/AdminPreciosTab.vue';
import AdminReservasTab from '@/components/admin/AdminReservasTab.vue';
import AdminUsuariosTab from '@/components/admin/AdminUsuariosTab.vue';
import { useCanchasQuery } from '@/queries/useCanchasQuery';
import { useTodasReservasQuery } from '@/queries/useReservasQuery';
import {
  useRestaurarDemoMutation,
  useUsuariosQuery,
} from '@/queries/useUsuariosQuery';
import { extraerErrorApi } from '@/services/http/apiClient';
import {
  MOTION_CABECERA_PAGINA,
  MOTION_CONTENIDO_PAGINA,
} from '@/utils/animaciones';
import { formatearMoneda } from '@/utils/formato';

type ModuloAdmin = 'reservas' | 'precios' | 'usuarios';

const moduloActivo = ref<ModuloAdmin>('reservas');

const canchasQuery = useCanchasQuery();
const reservasQuery = useTodasReservasQuery();
const usuariosQuery = useUsuariosQuery();
const restaurarDemoMutation = useRestaurarDemoMutation();

const kpis = computed(() => {
  const reservas = reservasQuery.data.value ?? [];
  const canchas = canchasQuery.data.value ?? [];
  const usuarios = usuariosQuery.data.value ?? [];

  const ingresosPagados = reservas
    .filter((r) => r.estado === 'Pagada')
    .reduce((acc, r) => acc + r.montoTotal, 0);

  const porCobrar = reservas
    .filter((r) => r.estado === 'Pendiente' || r.estado === 'Confirmada')
    .reduce((acc, r) => acc + r.montoTotal, 0);

  const reservasActivas = reservas.filter((r) => r.estado !== 'Cancelada').length;
  const canchasActivas = canchas.filter((c) => c.activa).length;

  return {
    ingresosPagados,
    porCobrar,
    reservasActivas,
    totalReservas: reservas.length,
    canchasActivas,
    totalCanchas: canchas.length,
    totalUsuarios: usuarios.length,
  };
});

const restaurarDatosSemilla = async (): Promise<void> => {
  try {
    await restaurarDemoMutation.mutateAsync();
    toast.success('Datos de demostración restaurados', {
      description: 'Se restablecieron las reservaciones, tarifas y usuarios iniciales.',
    });
  } catch (err) {
    toast.error('No se pudieron restaurar los datos', {
      description: extraerErrorApi(err).message,
    });
  }
};
</script>

<template>
  <div class="contenedor">
    <section class="bloque-seccion" aria-labelledby="titulo-dashboard-admin">
      <div v-motion="MOTION_CABECERA_PAGINA" class="panel-cabecera-flex">
        <div>
          <h1 id="titulo-dashboard-admin">Dashboard Administrativo</h1>
          <p class="reserva-subtitulo">
            Control centralizado de reservaciones, tarifas de canchas, usuarios y cobros en tiempo real.
          </p>
        </div>

        <button
          type="button"
          class="btn-secundario"
          :disabled="restaurarDemoMutation.isPending.value"
          @click="restaurarDatosSemilla"
        >
          <RotateCcw :size="16" aria-hidden="true" />
          <span>
            {{
              restaurarDemoMutation.isPending.value
                ? 'Restaurando...'
                : 'Restaurar datos demo'
            }}
          </span>
        </button>
      </div>

      <!-- KPIs Ejecutivos -->
      <div v-motion="MOTION_CONTENIDO_PAGINA" class="kpi-cuadricula">
        <article class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-etiqueta">Ingresos cobrados</span>
            <DollarSign :size="20" class="kpi-icono" aria-hidden="true" />
          </div>
          <strong class="kpi-valor cifra-tabular">
            {{ formatearMoneda(kpis.ingresosPagados) }}
          </strong>
          <span class="texto-auxiliar cifra-tabular">
            Por cobrar: {{ formatearMoneda(kpis.porCobrar) }}
          </span>
        </article>

        <article class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-etiqueta">Reservaciones activas</span>
            <CalendarCheck2 :size="20" class="kpi-icono" aria-hidden="true" />
          </div>
          <strong class="kpi-valor cifra-tabular">
            {{ kpis.reservasActivas }} / {{ kpis.totalReservas }}
          </strong>
          <span class="texto-auxiliar">Turnos vigentes en calendario</span>
        </article>

        <article class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-etiqueta">Canchas operativas</span>
            <Tag :size="20" class="kpi-icono" aria-hidden="true" />
          </div>
          <strong class="kpi-valor cifra-tabular">
            {{ kpis.canchasActivas }} / {{ kpis.totalCanchas }}
          </strong>
          <span class="texto-auxiliar">Tarifas sincronizadas en vivo</span>
        </article>

        <article class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-etiqueta">Usuarios registrados</span>
            <Users :size="20" class="kpi-icono" aria-hidden="true" />
          </div>
          <strong class="kpi-valor cifra-tabular">{{ kpis.totalUsuarios }}</strong>
          <span class="texto-auxiliar">Administradores y clientes</span>
        </article>
      </div>

      <!-- Selector de módulos CRUD -->
      <div class="tabs-barra admin-tabs" role="tablist" aria-label="Módulos administrativos">
        <button
          type="button"
          role="tab"
          class="tab-boton"
          :class="{ activo: moduloActivo === 'reservas' }"
          :aria-selected="moduloActivo === 'reservas'"
          @click="moduloActivo = 'reservas'"
        >
          <CalendarCheck2 :size="17" aria-hidden="true" />
          <span>Reservaciones ({{ kpis.totalReservas }})</span>
        </button>

        <button
          type="button"
          role="tab"
          class="tab-boton"
          :class="{ activo: moduloActivo === 'precios' }"
          :aria-selected="moduloActivo === 'precios'"
          @click="moduloActivo = 'precios'"
        >
          <Tag :size="17" aria-hidden="true" />
          <span>Precios y Canchas ({{ kpis.totalCanchas }})</span>
        </button>

        <button
          type="button"
          role="tab"
          class="tab-boton"
          :class="{ activo: moduloActivo === 'usuarios' }"
          :aria-selected="moduloActivo === 'usuarios'"
          @click="moduloActivo = 'usuarios'"
        >
          <Users :size="17" aria-hidden="true" />
          <span>Usuarios ({{ kpis.totalUsuarios }})</span>
        </button>
      </div>

      <AdminReservasTab
        v-if="moduloActivo === 'reservas'"
        :canchas="canchasQuery.data.value ?? []"
      />
      <AdminPreciosTab
        v-else-if="moduloActivo === 'precios'"
        :canchas="canchasQuery.data.value ?? []"
        :cargando="canchasQuery.isLoading.value"
      />
      <AdminUsuariosTab v-else />
    </section>
  </div>
</template>
