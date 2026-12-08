<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { useForm } from 'vee-validate';
import { toast } from 'vue-sonner';
import ReservaConfirmacion from '@/components/reserva/ReservaConfirmacion.vue';
import ResumenCosto from '@/components/reserva/ResumenCosto.vue';
import {
  DISCIPLINAS_OPCIONES,
  HORA_APERTURA,
  HORA_ULTIMO_INICIO,
  HORARIOS_INICIO,
  MAPA_TARIFAS_CANCHA,
  MAX_HORAS,
  OPCIONES_HORAS,
  TARIFAS_CANCHA,
} from '@/data/deportes';
import { reservaSchema } from '@/schemas/reserva.schema';
import { useReservasStore } from '@/stores/useReservasStore';
import type { CanchaId, DisciplinaId, ReservaRegistrada } from '@/types/sportzone';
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

const reservasStore = useReservasStore();
const fechaMinima = obtenerFechaHoyISO();
const mensajeErrorGuardado = ref('');

const { errors, handleSubmit, defineField, setFieldValue, setValues, validateField } = useForm({
  validationSchema: toTypedSchema(reservaSchema),
  initialValues: {
    nombre: '',
    telefono: '',
    disciplina: '',
    cancha: '',
    fecha: fechaMinima,
    hora: '',
    horas: 1,
  },
});

// Validación "eager" en campos de texto: solo revalida en cada tecla si el campo ya mostraba un error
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

// Sincronizar disciplina <-> cancha sin bucles reactivos
watch(disciplina, (nuevaDisciplina) => {
  if (!nuevaDisciplina) return;
  const tarifaActual = cancha.value ? MAPA_TARIFAS_CANCHA[cancha.value as CanchaId] : undefined;
  if (!tarifaActual || tarifaActual.disciplinaId !== nuevaDisciplina) {
    const primeraCompatible = TARIFAS_CANCHA.find((item) => item.disciplinaId === nuevaDisciplina);
    if (primeraCompatible && cancha.value !== primeraCompatible.id) {
      setFieldValue('cancha', primeraCompatible.id);
    }
  }
});

watch(cancha, (nuevaCancha) => {
  if (!nuevaCancha) return;
  const tarifa = MAPA_TARIFAS_CANCHA[nuevaCancha as CanchaId];
  if (tarifa && disciplina.value !== tarifa.disciplinaId) {
    setFieldValue('disciplina', tarifa.disciplinaId);
  }
});

// Revalidar duración en tiempo real únicamente cuando ya existe hora de inicio seleccionada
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

    const resultado = reservasStore.guardarReserva({
      nombre: valores.nombre,
      telefono: valores.telefono,
      disciplina: valores.disciplina as DisciplinaId,
      cancha: valores.cancha as CanchaId,
      fecha: valores.fecha,
      hora: valores.hora,
      horas: valores.horas,
    });

    if (!resultado.ok) {
      mensajeErrorGuardado.value = resultado.error;
      toast.error('No se pudo guardar la reserva', {
        description: resultado.error,
      });
      await nextTick();
      document.getElementById('estado-reserva')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    const canchaCorta = resultado.reserva.canchaNombre.split('—')[0]?.trim() ?? resultado.reserva.canchaNombre;
    toast.success('¡Reserva guardada con éxito!', {
      description: `${canchaCorta} · ${resultado.reserva.fecha} (${resultado.reserva.horarioTexto}) · Total: ${formatearMoneda(resultado.reserva.totalPagar)}`,
    });

    await nextTick();
    document.getElementById('estado-reserva')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
  setValues({
    nombre: 'Luis Ramírez',
    telefono: '809-555-0148',
    disciplina: 'futbol-sintetico',
    cancha: 'futbol-5',
    fecha: fechaMinima,
    hora: '18:00',
    horas: 2,
  });
  await enviarSolicitud();
};

const probarEjemploFallo = async (): Promise<void> => {
  setValues({
    nombre: 'María Gómez',
    telefono: '809-555-0199',
    disciplina: 'baloncesto',
    cancha: 'baloncesto',
    fecha: fechaMinima,
    hora: '19:00',
    horas: 4,
  });
  await enviarSolicitud();
};

const manejarEliminarReserva = (reserva: ReservaRegistrada): void => {
  reservasStore.eliminarReserva(reserva.id);
  toast.info(`Solicitud ${reserva.id} cancelada`, {
    description: `Se liberó el horario ${reserva.horarioTexto} del ${reserva.fecha}.`,
  });
};
</script>

<template>
  <div class="contenedor">
    <section class="bloque-seccion" aria-labelledby="titulo-reserva">
      <div v-motion="MOTION_CABECERA_PAGINA" class="reserva-cabecera">
        <h1 id="titulo-reserva">Solicita tu turno</h1>
        <p class="reserva-subtitulo">Elige tu deporte y planifica tu próxima visita.</p>
      </div>

      <div
        v-motion="MOTION_BARRA_SECUNDARIA"
        class="ejemplos-barra"
        aria-label="Ejemplos rápidos de prueba"
      >
        <span class="ejemplos-texto">Probar guardado y notificaciones:</span>
        <div class="ejemplos-acciones">
          <button
            type="button"
            class="btn-ejemplo btn-ejemplo-exito"
            @click="probarEjemploExito"
          >
            Guardar ejemplo válido
          </button>
          <button
            type="button"
            class="btn-ejemplo btn-ejemplo-fallo"
            @click="probarEjemploFallo"
          >
            Guardar ejemplo con fallo (7 p. m. + 4 h)
          </button>
        </div>
      </div>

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
                  v-for="opcion in TARIFAS_CANCHA"
                  :key="opcion.id"
                  :value="opcion.id"
                >
                  {{ opcion.etiquetaOpcion }}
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

        <ResumenCosto :cancha="cancha" :hora="hora" :horas="horas" />

        <p class="formulario-nota-obligatorios">Todos los campos son obligatorios.</p>

        <button type="submit" class="btn-reserva btn-reserva-ancho">
          Solicitar reserva de cancha
        </button>

        <p class="formulario-horario">Horario del complejo: 7:00 a. m. a 10:00 p. m.</p>

        <ReservaConfirmacion
          :ultima-reserva="reservasStore.ultimaReserva"
          :mensaje-error="mensajeErrorGuardado"
          :reservas="reservasStore.reservas"
          @eliminar="manejarEliminarReserva"
        />
      </form>
    </section>
  </div>
</template>
