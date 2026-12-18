<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { toTypedSchema } from '@vee-validate/zod';
import { useForm } from 'vee-validate';
import { toast } from 'vue-sonner';
import PasarelaPagoModal from '@/components/pagos/PasarelaPagoModal.vue';
import RegistroReservaModal from '@/components/reserva/RegistroReservaModal.vue';
import ReservaConfirmacion from '@/components/reserva/ReservaConfirmacion.vue';
import ResumenCosto from '@/components/reserva/ResumenCosto.vue';
import {
  DISCIPLINAS_OPCIONES,
  HORA_APERTURA,
  HORA_ULTIMO_INICIO,
  HORARIOS_INICIO,
  MAX_HORAS,
  OPCIONES_HORAS,
  TARIFAS_CANCHA,
} from '@/data/deportes';
import type { CanchaTarifa } from '@/interfaces/cancha.interface';
import type { TransaccionPago } from '@/interfaces/pago.interface';
import type { ReservaItem } from '@/interfaces/reserva.interface';
import { useCanchasQuery } from '@/queries/useCanchasQuery';
import { useCrearReservaMutation } from '@/queries/useReservasQuery';
import { reservaSchema } from '@/schemas/reserva.schema';
import { extraerErrorApi } from '@/services/http/apiClient';
import { useAuthStore } from '@/stores/useAuthStore';
import { useReservaPendienteStore } from '@/stores/useReservaPendienteStore';
import type { DisciplinaId } from '@/types/sportzone';
import {
  MOTION_BARRA_SECUNDARIA,
  MOTION_CABECERA_PAGINA,
  MOTION_CONTENIDO_PAGINA,
} from '@/utils/animaciones';
import {
  esHoraDentroDeRango,
  formatearHora12h,
  formatearMoneda,
  obtenerFechaHoyISO,
  obtenerMaxHorasPermitidas,
  parsearHora,
} from '@/utils/formato';

const authStore = useAuthStore();
const reservaPendienteStore = useReservaPendienteStore();
const canchasQuery = useCanchasQuery();
const crearReservaMutation = useCrearReservaMutation();

const fechaMinima = obtenerFechaHoyISO();
const mensajeErrorGuardado = ref('');
const ultimaReservaGuardada = ref<ReservaItem | null>(null);
const modalPagoAbierto = ref(false);
const modalRegistroAbierto = ref(false);

const canchasActivas = computed<CanchaTarifa[]>(() => {
  const remotas = canchasQuery.data.value;
  if (remotas && remotas.length > 0) {
    return remotas.filter((c) => c.activa);
  }
  return TARIFAS_CANCHA.map((t) => ({
    id: t.id,
    disciplinaId: t.disciplinaId,
    disciplinaNombre: t.nombre,
    nombre: t.nombre,
    precioHora: t.precioHora,
    activa: true,
    descripcion: '',
    actualizadoEn: '',
  }));
});

const borradorInicial = !authStore.estaAutenticado
  ? reservaPendienteStore.solicitudPendiente
  : null;

const { errors, handleSubmit, defineField, setFieldValue, setValues, validateField } = useForm({
  validationSchema: toTypedSchema(reservaSchema),
  initialValues: {
    nombre: authStore.usuario?.nombre ?? borradorInicial?.nombreCliente ?? '',
    telefono: authStore.usuario?.telefono ?? borradorInicial?.telefonoCliente ?? '',
    disciplina: borradorInicial?.disciplinaId ?? '',
    cancha: borradorInicial?.canchaId ?? '',
    fecha:
      borradorInicial?.fecha && borradorInicial.fecha >= fechaMinima
        ? borradorInicial.fecha
        : fechaMinima,
    hora: borradorInicial?.horaInicio ?? '',
    horas: borradorInicial?.cantidadHoras ?? 1,
  },
});

const configTextoEager = (state: { errors: string[] }) => ({
  validateOnModelUpdate: state.errors.length > 0,
});

const [nombre, nombreAttrs] = defineField('nombre', configTextoEager);
const [telefono, telefonoAttrs] = defineField('telefono', configTextoEager);
const [disciplina, disciplinaAttrs] = defineField('disciplina');
const [cancha, canchaAttrs] = defineField('cancha');
const [fecha, fechaAttrs] = defineField('fecha');
const [hora, horaAttrs] = defineField('hora');
const [horas, horasAttrs] = defineField('horas');

// Pre-rellenar cuando se hidrate o inicie sesión
watch(
  () => authStore.usuario,
  (usr) => {
    if (usr) {
      if (!nombre.value) setFieldValue('nombre', usr.nombre);
      if (!telefono.value) setFieldValue('telefono', usr.telefono);
    }
  },
);

const canchaObjetoSeleccionado = computed<CanchaTarifa | null>(
  () => canchasActivas.value.find((c) => c.id === cancha.value) ?? null,
);

watch(disciplina, (nuevaDisciplina) => {
  if (!nuevaDisciplina) return;
  if (!canchaObjetoSeleccionado.value || canchaObjetoSeleccionado.value.disciplinaId !== nuevaDisciplina) {
    const primeraCompatible = canchasActivas.value.find((item) => item.disciplinaId === nuevaDisciplina);
    if (primeraCompatible && cancha.value !== primeraCompatible.id) {
      setFieldValue('cancha', primeraCompatible.id);
    }
  }
});

watch(cancha, (nuevaCancha) => {
  if (!nuevaCancha) return;
  const encontrada = canchasActivas.value.find((item) => item.id === nuevaCancha);
  if (encontrada && disciplina.value !== encontrada.disciplinaId) {
    setFieldValue('disciplina', encontrada.disciplinaId);
  }
});

watch([hora, horas], async ([nuevaHora]) => {
  if (mensajeErrorGuardado.value) {
    mensajeErrorGuardado.value = '';
  }
  if (nuevaHora) {
    await validateField('horas');
  }
});

const textoAyudaHoras = computed(() => {
  const horaParseada = parsearHora(hora.value);
  if (esHoraDentroDeRango(horaParseada, HORA_APERTURA, HORA_ULTIMO_INICIO)) {
    const maxDisponible = obtenerMaxHorasPermitidas(horaParseada);
    if (maxDisponible < MAX_HORAS) {
      return `Al iniciar a las ${formatearHora12h(horaParseada.horas)}, el máximo permitido es ${maxDisponible} ${maxDisponible === 1 ? 'hora' : 'horas'} (hasta las 10:00 p. m.).`;
    }
  }
  return 'Máximo 4 horas por solicitud, sin exceder las 10:00 p. m.';
});

const ORDEN_CAMPOS = ['nombre', 'telefono', 'disciplina', 'cancha', 'fecha', 'hora', 'horas'] as const;

const enviarSolicitud = handleSubmit(
  async (valores) => {
    mensajeErrorGuardado.value = '';

    if (!authStore.hidratado) {
      await authStore.hidratarSesion();
    }

    // Si el visitante no ha iniciado sesión, guardar su solicitud y abrir el modal de creación de cuenta
    if (!authStore.estaAutenticado) {
      const canchaInfo = canchasActivas.value.find((c) => c.id === valores.cancha);
      const disciplinaInfo = DISCIPLINAS_OPCIONES.find((d) => d.id === valores.disciplina);
      const horaParseada = parsearHora(valores.hora);
      const horaInicio24 = horaParseada?.horas ?? HORA_APERTURA;
      const precioHora = canchaInfo?.precioHora ?? 0;

      reservaPendienteStore.guardarSolicitudPendiente({
        nombreCliente: valores.nombre.trim(),
        telefonoCliente: valores.telefono.trim(),
        disciplinaId: valores.disciplina as DisciplinaId,
        disciplinaNombre:
          canchaInfo?.disciplinaNombre ?? disciplinaInfo?.nombre ?? valores.disciplina,
        canchaId: valores.cancha,
        canchaNombre: canchaInfo?.nombre ?? valores.cancha,
        fecha: valores.fecha,
        horaInicio: valores.hora,
        cantidadHoras: valores.horas,
        horarioTexto: `${formatearHora12h(horaInicio24)} a ${formatearHora12h(horaInicio24 + valores.horas)}`,
        precioHora,
        montoTotal: precioHora * valores.horas,
      });

      modalRegistroAbierto.value = true;
      toast.info('Crea tu cuenta para confirmar la reserva', {
        description:
          'Guardamos los datos de tu turno para registrarlo automáticamente al crear tu cuenta.',
      });
      return;
    }

    try {
      const creada = await crearReservaMutation.mutateAsync({
        usuarioId: authStore.usuario?.id ?? null,
        nombreCliente: valores.nombre,
        telefonoCliente: valores.telefono,
        emailCliente: authStore.usuario?.email,
        disciplinaId: valores.disciplina as DisciplinaId,
        canchaId: valores.cancha,
        fecha: valores.fecha,
        horaInicio: valores.hora,
        cantidadHoras: valores.horas,
      });

      reservaPendienteStore.limpiarSolicitudPendiente();
      ultimaReservaGuardada.value = creada;

      toast.success('¡Reserva guardada con éxito!', {
        description: `${creada.canchaNombre} · ${creada.fecha} (${creada.horarioTexto}) · Total: ${formatearMoneda(creada.montoTotal)}`,
      });

      await nextTick();
      document.getElementById('estado-reserva')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      const apiErr = extraerErrorApi(err);
      mensajeErrorGuardado.value = apiErr.message;
      toast.error('No se pudo guardar la reserva', {
        description: apiErr.message,
      });
      await nextTick();
      document.getElementById('estado-reserva')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  },
  (contextoInvalido) => {
    const primerCampo = ORDEN_CAMPOS.find((campo) => Boolean(contextoInvalido.errors[campo]));
    const primerMensaje =
      (primerCampo && contextoInvalido.errors[primerCampo]) ||
      'Completa correctamente los campos obligatorios antes de guardar.';

    mensajeErrorGuardado.value =
      'Revisa los campos resaltados en rojo para poder registrar tu solicitud de turno.';

    toast.error('Error de validación al guardar', {
      description: primerMensaje,
    });

    if (primerCampo) {
      document.getElementById(primerCampo)?.focus();
    }
  },
);

const probarEjemploExito = async (): Promise<void> => {
  const primeraCancha = canchasActivas.value[0];
  setValues({
    nombre: authStore.usuario?.nombre || 'Luis Ramírez',
    telefono: authStore.usuario?.telefono || '809-555-0148',
    disciplina: primeraCancha?.disciplinaId ?? 'futbol-sintetico',
    cancha: primeraCancha?.id ?? 'futbol-5',
    fecha: fechaMinima,
    hora: '14:00',
    horas: 2,
  });
  await enviarSolicitud();
};

const probarEjemploFallo = async (): Promise<void> => {
  const primeraCancha = canchasActivas.value[0];
  setValues({
    nombre: authStore.usuario?.nombre || 'María Gómez',
    telefono: authStore.usuario?.telefono || '809-555-0199',
    disciplina: primeraCancha?.disciplinaId ?? 'baloncesto',
    cancha: primeraCancha?.id ?? 'baloncesto',
    fecha: fechaMinima,
    hora: '19:00',
    horas: 4,
  });
  await enviarSolicitud();
};

const manejarPagoCompletado = (comprobante: TransaccionPago): void => {
  if (ultimaReservaGuardada.value) {
    ultimaReservaGuardada.value = {
      ...ultimaReservaGuardada.value,
      estado: 'Pagada',
      referenciaPago: comprobante.id,
    };
  }
};

const manejarErrorReservaPostAuth = async (mensaje: string): Promise<void> => {
  mensajeErrorGuardado.value = mensaje;
  await nextTick();
  document.getElementById('estado-reserva')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};
</script>

<template>
  <div class="contenedor">
    <section class="bloque-seccion" aria-labelledby="titulo-reserva">
      <div v-motion="MOTION_CABECERA_PAGINA" class="panel-cabecera-flex">
        <div>
          <h1 id="titulo-reserva">Solicita tu turno</h1>
          <p class="reserva-subtitulo">Elige tu deporte y planifica tu próxima visita.</p>
        </div>

        <RouterLink
          v-if="authStore.estaAutenticado"
          to="/mi-cuenta"
          class="btn-secundario"
        >
          Ver todas mis reservaciones
        </RouterLink>
      </div>

      <!-- <div
        v-motion="MOTION_BARRA_SECUNDARIA"
        class="ejemplos-barra"
        aria-label="Ejemplos rápidos de prueba"
      >
        <span class="ejemplos-texto">Probar guardado y notificaciones:</span>
        <div class="ejemplos-acciones">
          <button
            type="button"
            class="btn-ejemplo btn-ejemplo-exito"
            :disabled="crearReservaMutation.isPending.value"
            @click="probarEjemploExito"
          >
            Guardar ejemplo válido
          </button>
          <button
            type="button"
            class="btn-ejemplo btn-ejemplo-fallo"
            :disabled="crearReservaMutation.isPending.value"
            @click="probarEjemploFallo"
          >
            Guardar ejemplo con fallo (7 p. m. + 4 h)
          </button>
        </div>
      </div> -->

      <form
        id="formulario-reserva"
        v-motion="MOTION_CONTENIDO_PAGINA"
        novalidate
        @submit.prevent="enviarSolicitud"
      >
        <fieldset class="grupo-campos">
          <legend class="grupo-titulo">Datos de contacto</legend>
          <div class="campos-cuadricula">
            <div class="campo-control">
              <label for="nombre">
                Nombre del responsable <span class="marca-obligatorio" aria-hidden="true">*</span>
              </label>
              <input
                id="nombre"
                v-model="nombre"
                v-bind="nombreAttrs"
                type="text"
                name="nombre"
                placeholder="Ej. Luis Ramírez"
                autocomplete="name"
                :aria-invalid="Boolean(errors.nombre) || undefined"
                aria-describedby="error-nombre"
                required
              />
              <span id="error-nombre" class="campo-error" role="alert">{{ errors.nombre }}</span>
            </div>

            <div class="campo-control">
              <label for="telefono">
                Teléfono de contacto <span class="marca-obligatorio" aria-hidden="true">*</span>
              </label>
              <input
                id="telefono"
                v-model="telefono"
                v-bind="telefonoAttrs"
                type="tel"
                name="telefono"
                placeholder="Ej. 809-555-0148"
                autocomplete="tel"
                :aria-invalid="Boolean(errors.telefono) || undefined"
                aria-describedby="error-telefono"
                required
              />
              <span id="error-telefono" class="campo-error" role="alert">
                {{ errors.telefono }}
              </span>
            </div>
          </div>
        </fieldset>

        <fieldset class="grupo-campos">
          <legend class="grupo-titulo">Datos del turno</legend>
          <div class="campos-cuadricula">
            <div class="campo-control">
              <label for="disciplina">
                Disciplina deportiva <span class="marca-obligatorio" aria-hidden="true">*</span>
              </label>
              <select
                id="disciplina"
                v-model="disciplina"
                v-bind="disciplinaAttrs"
                name="disciplina"
                :aria-invalid="Boolean(errors.disciplina) || undefined"
                aria-describedby="error-disciplina"
                required
              >
                <option value="">Selecciona una disciplina</option>
                <option
                  v-for="item in DISCIPLINAS_OPCIONES"
                  :key="item.id"
                  :value="item.id"
                >
                  {{ item.nombre }}
                </option>
              </select>
              <span id="error-disciplina" class="campo-error" role="alert">
                {{ errors.disciplina }}
              </span>
            </div>

            <div class="campo-control">
              <label for="cancha">
                Cancha o área <span class="marca-obligatorio" aria-hidden="true">*</span>
              </label>
              <select
                id="cancha"
                v-model="cancha"
                v-bind="canchaAttrs"
                name="cancha"
                :aria-invalid="Boolean(errors.cancha) || undefined"
                aria-describedby="error-cancha"
                required
              >
                <option value="">Selecciona una opción</option>
                <option
                  v-for="opcion in canchasActivas"
                  :key="opcion.id"
                  :value="opcion.id"
                >
                  {{ opcion.nombre }} — {{ formatearMoneda(opcion.precioHora) }}/h
                </option>
              </select>
              <span id="error-cancha" class="campo-error" role="alert">{{ errors.cancha }}</span>
            </div>

            <div class="campo-control">
              <label for="fecha">
                Fecha de la reserva <span class="marca-obligatorio" aria-hidden="true">*</span>
              </label>
              <input
                id="fecha"
                v-model="fecha"
                v-bind="fechaAttrs"
                type="date"
                name="fecha"
                :min="fechaMinima"
                :aria-invalid="Boolean(errors.fecha) || undefined"
                aria-describedby="error-fecha"
                required
              />
              <span id="error-fecha" class="campo-error" role="alert">{{ errors.fecha }}</span>
            </div>

            <div class="campo-control">
              <label for="hora">
                Hora de inicio <span class="marca-obligatorio" aria-hidden="true">*</span>
              </label>
              <select
                id="hora"
                v-model="hora"
                v-bind="horaAttrs"
                name="hora"
                :aria-invalid="Boolean(errors.hora) || undefined"
                aria-describedby="ayuda-hora error-hora"
                required
              >
                <option value="">Selecciona una hora de inicio</option>
                <option
                  v-for="horario in HORARIOS_INICIO"
                  :key="horario.valor"
                  :value="horario.valor"
                >
                  {{ horario.etiqueta }}
                </option>
              </select>
              <span id="ayuda-hora" class="campo-ayuda">
                Horario disponible de 7:00 a. m. a 10:00 p. m. (último inicio: 9:00 p. m.).
              </span>
              <span id="error-hora" class="campo-error" role="alert">{{ errors.hora }}</span>
            </div>

            <div class="campo-control">
              <label for="horas">
                Cantidad de horas <span class="marca-obligatorio" aria-hidden="true">*</span>
              </label>
              <select
                id="horas"
                v-model.number="horas"
                v-bind="horasAttrs"
                name="horas"
                :aria-invalid="Boolean(errors.horas) || undefined"
                aria-describedby="ayuda-horas error-horas"
                required
              >
                <option v-for="cantidad in OPCIONES_HORAS" :key="cantidad" :value="cantidad">
                  {{ cantidad }} {{ cantidad === 1 ? 'hora' : 'horas' }}
                </option>
              </select>
              <span id="ayuda-horas" class="campo-ayuda">{{ textoAyudaHoras }}</span>
              <span id="error-horas" class="campo-error" role="alert">{{ errors.horas }}</span>
            </div>
          </div>
        </fieldset>

        <ResumenCosto
          :cancha-seleccionada="canchaObjetoSeleccionado"
          :hora="hora"
          :horas="horas"
        />

        <p class="formulario-nota-obligatorios">Todos los campos son obligatorios.</p>

        <button
          type="submit"
          class="btn-reserva btn-reserva-ancho"
          :disabled="crearReservaMutation.isPending.value"
        >
          {{
            crearReservaMutation.isPending.value
              ? 'Registrando solicitud...'
              : 'Solicitar reserva de cancha'
          }}
        </button>

        <p class="formulario-horario">Horario del complejo: 7:00 a. m. a 10:00 p. m.</p>

        <ReservaConfirmacion
          :ultima-reserva="ultimaReservaGuardada"
          :mensaje-error="mensajeErrorGuardado"
          @pagar="modalPagoAbierto = true"
        />
      </form>
    </section>

    <RegistroReservaModal
      :abierto="modalRegistroAbierto"
      :solicitud="reservaPendienteStore.solicitudPendiente"
      @cerrar="modalRegistroAbierto = false"
      @error-reserva-post-auth="manejarErrorReservaPostAuth"
    />

    <PasarelaPagoModal
      :abierto="modalPagoAbierto"
      :reserva="ultimaReservaGuardada"
      @cerrar="modalPagoAbierto = false"
      @pagado="manejarPagoCompletado"
    />
  </div>
</template>
