<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { X } from 'lucide-vue-next';
import { useForm } from 'vee-validate';
import { toast } from 'vue-sonner';
import {
  DISCIPLINAS_OPCIONES,
  HORARIOS_INICIO,
  OPCIONES_HORAS,
} from '@/data/deportes';
import type { CanchaTarifa } from '@/interfaces/cancha.interface';
import type { EstadoReserva, ReservaItem } from '@/interfaces/reserva.interface';
import {
  useActualizarReservaMutation,
  useCrearReservaMutation,
} from '@/queries/useReservasQuery';
import { reservaAdminSchema } from '@/schemas/admin.schema';
import { extraerErrorApi } from '@/services/http/apiClient';
import type { DisciplinaId } from '@/types/sportzone';
import { formatearMoneda, obtenerFechaHoyISO } from '@/utils/formato';

const props = withDefaults(
  defineProps<{
    abierto: boolean;
    reservaEditar: ReservaItem | null;
    canchas: CanchaTarifa[];
    modoAdmin?: boolean;
    datosUsuarioDefecto?: {
      id?: string;
      nombre: string;
      telefono: string;
      email?: string;
    } | null;
  }>(),
  {
    modoAdmin: false,
    datosUsuarioDefecto: null,
  },
);

const emit = defineEmits<{
  cerrar: [];
  guardado: [reserva: ReservaItem];
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const fechaMinima = obtenerFechaHoyISO();
const crearMutation = useCrearReservaMutation();
const actualizarMutation = useActualizarReservaMutation();

const ESTADOS: EstadoReserva[] = ['Pendiente', 'Confirmada', 'Pagada', 'Cancelada'];

const { errors, handleSubmit, defineField, resetForm, setFieldValue } = useForm({
  validationSchema: toTypedSchema(reservaAdminSchema),
  initialValues: {
    nombre: '',
    telefono: '',
    disciplina: 'futbol-sintetico',
    cancha: 'futbol-5',
    fecha: fechaMinima,
    hora: '18:00',
    horas: 1,
    estado: 'Pendiente',
  },
});

const [nombre, nombreAttrs] = defineField('nombre');
const [telefono, telefonoAttrs] = defineField('telefono');
const [disciplina, disciplinaAttrs] = defineField('disciplina');
const [cancha, canchaAttrs] = defineField('cancha');
const [fecha, fechaAttrs] = defineField('fecha');
const [hora, horaAttrs] = defineField('hora');
const [horas, horasAttrs] = defineField('horas');
const [estado, estadoAttrs] = defineField('estado');

const canchasDisponibles = computed(() =>
  props.canchas.filter(
    (c) => c.activa || c.id === props.reservaEditar?.canchaId,
  ),
);

watch(disciplina, (nuevaDisc) => {
  if (!nuevaDisc) return;
  const actual = canchasDisponibles.value.find((c) => c.id === cancha.value);
  if (!actual || actual.disciplinaId !== nuevaDisc) {
    const sugerida = canchasDisponibles.value.find((c) => c.disciplinaId === nuevaDisc);
    if (sugerida) {
      setFieldValue('cancha', sugerida.id);
    }
  }
});

watch(cancha, (nuevaCanchaId) => {
  const encontrada = canchasDisponibles.value.find((c) => c.id === nuevaCanchaId);
  if (encontrada && disciplina.value !== encontrada.disciplinaId) {
    setFieldValue('disciplina', encontrada.disciplinaId);
  }
});

watch(
  () => props.abierto,
  (abierto) => {
    const dialog = dialogRef.value;
    if (!dialog) return;

    if (abierto) {
      if (props.reservaEditar) {
        resetForm({
          values: {
            nombre: props.reservaEditar.nombreCliente,
            telefono: props.reservaEditar.telefonoCliente,
            disciplina: props.reservaEditar.disciplinaId,
            cancha: props.reservaEditar.canchaId,
            fecha: props.reservaEditar.fecha >= fechaMinima ? props.reservaEditar.fecha : fechaMinima,
            hora: props.reservaEditar.horaInicio,
            horas: props.reservaEditar.cantidadHoras,
            estado: props.reservaEditar.estado,
          },
        });
      } else {
        const primeraCancha = canchasDisponibles.value[0];
        resetForm({
          values: {
            nombre: props.datosUsuarioDefecto?.nombre ?? '',
            telefono: props.datosUsuarioDefecto?.telefono ?? '',
            disciplina: primeraCancha?.disciplinaId ?? 'futbol-sintetico',
            cancha: primeraCancha?.id ?? 'futbol-5',
            fecha: fechaMinima,
            hora: '18:00',
            horas: 1,
            estado: 'Pendiente',
          },
        });
      }
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  },
);

const totalEstimado = computed(() => {
  const encontrada = props.canchas.find((c) => c.id === cancha.value);
  if (!encontrada) return 0;
  return encontrada.precioHora * Number(horas.value || 1);
});

const procesando = computed(
  () => crearMutation.isPending.value || actualizarMutation.isPending.value,
);

const guardar = handleSubmit(
  async (valores) => {
    try {
      let resultado: ReservaItem;
      if (props.reservaEditar) {
        resultado = await actualizarMutation.mutateAsync({
          id: props.reservaEditar.id,
          payload: {
            nombreCliente: valores.nombre,
            telefonoCliente: valores.telefono,
            disciplinaId: valores.disciplina as DisciplinaId,
            canchaId: valores.cancha,
            fecha: valores.fecha,
            horaInicio: valores.hora,
            cantidadHoras: valores.horas,
            estado: props.modoAdmin ? (valores.estado as EstadoReserva) : undefined,
          },
        });
        toast.success(`Reservación ${resultado.id} actualizada`);
      } else {
        resultado = await crearMutation.mutateAsync({
          usuarioId: props.datosUsuarioDefecto?.id ?? null,
          nombreCliente: valores.nombre,
          telefonoCliente: valores.telefono,
          emailCliente: props.datosUsuarioDefecto?.email,
          disciplinaId: valores.disciplina as DisciplinaId,
          canchaId: valores.cancha,
          fecha: valores.fecha,
          horaInicio: valores.hora,
          cantidadHoras: valores.horas,
          estado: props.modoAdmin ? (valores.estado as EstadoReserva) : 'Pendiente',
        });
        toast.success(`Reservación ${resultado.id} creada`, {
          description: `${resultado.canchaNombre} · ${resultado.fecha} (${resultado.horarioTexto})`,
        });
      }

      emit('guardado', resultado);
      emit('cerrar');
    } catch (err) {
      toast.error('No se pudo guardar la reservación', {
        description: extraerErrorApi(err).message,
      });
    }
  },
  () => {
    toast.error('Formulario con errores', {
      description: 'Revisa los campos resaltados antes de guardar.',
    });
  },
);

const manejarFondo = (e: MouseEvent): void => {
  if (e.target === dialogRef.value && !procesando.value) emit('cerrar');
};
</script>

<template>
  <dialog
    ref="dialogRef"
    class="modal-sistema"
    aria-labelledby="modal-reserva-titulo"
    @close="emit('cerrar')"
    @click="manejarFondo"
  >
    <div v-if="abierto" class="modal-cuerpo">
      <div class="modal-encabezado">
        <h2 id="modal-reserva-titulo">
          {{ reservaEditar ? `Editar reservación ${reservaEditar.id}` : 'Nueva reservación' }}
        </h2>
        <button
          type="button"
          class="modal-btn-cerrar"
          aria-label="Cerrar ventana"
          @click="emit('cerrar')"
        >
          <X :size="20" aria-hidden="true" />
        </button>
      </div>

      <form class="modal-formulario" novalidate @submit.prevent="guardar">
        <div class="campos-cuadricula">
          <div class="campo-control">
            <label for="m-res-nombre">Responsable <span class="marca-obligatorio">*</span></label>
            <input
              id="m-res-nombre"
              v-model="nombre"
              v-bind="nombreAttrs"
              type="text"
              :aria-invalid="Boolean(errors.nombre) || undefined"
            />
            <span class="campo-error" role="alert">{{ errors.nombre }}</span>
          </div>

          <div class="campo-control">
            <label for="m-res-tel">Teléfono <span class="marca-obligatorio">*</span></label>
            <input
              id="m-res-tel"
              v-model="telefono"
              v-bind="telefonoAttrs"
              type="tel"
              :aria-invalid="Boolean(errors.telefono) || undefined"
            />
            <span class="campo-error" role="alert">{{ errors.telefono }}</span>
          </div>

          <div class="campo-control">
            <label for="m-res-disc">Disciplina <span class="marca-obligatorio">*</span></label>
            <select
              id="m-res-disc"
              v-model="disciplina"
              v-bind="disciplinaAttrs"
              :aria-invalid="Boolean(errors.disciplina) || undefined"
            >
              <option v-for="d in DISCIPLINAS_OPCIONES" :key="d.id" :value="d.id">
                {{ d.nombre }}
              </option>
            </select>
            <span class="campo-error" role="alert">{{ errors.disciplina }}</span>
          </div>

          <div class="campo-control">
            <label for="m-res-cancha">Cancha o área <span class="marca-obligatorio">*</span></label>
            <select
              id="m-res-cancha"
              v-model="cancha"
              v-bind="canchaAttrs"
              :aria-invalid="Boolean(errors.cancha) || undefined"
            >
              <option v-for="c in canchasDisponibles" :key="c.id" :value="c.id">
                {{ c.nombre }} — {{ formatearMoneda(c.precioHora) }}/h
              </option>
            </select>
            <span class="campo-error" role="alert">{{ errors.cancha }}</span>
          </div>

          <div class="campo-control">
            <label for="m-res-fecha">Fecha <span class="marca-obligatorio">*</span></label>
            <input
              id="m-res-fecha"
              v-model="fecha"
              v-bind="fechaAttrs"
              type="date"
              :min="fechaMinima"
              :aria-invalid="Boolean(errors.fecha) || undefined"
            />
            <span class="campo-error" role="alert">{{ errors.fecha }}</span>
          </div>

          <div class="campo-control">
            <label for="m-res-hora">Hora de inicio <span class="marca-obligatorio">*</span></label>
            <select
              id="m-res-hora"
              v-model="hora"
              v-bind="horaAttrs"
              :aria-invalid="Boolean(errors.hora) || undefined"
            >
              <option v-for="h in HORARIOS_INICIO" :key="h.valor" :value="h.valor">
                {{ h.etiqueta }}
              </option>
            </select>
            <span class="campo-error" role="alert">{{ errors.hora }}</span>
          </div>

          <div class="campo-control">
            <label for="m-res-horas">Duración <span class="marca-obligatorio">*</span></label>
            <select
              id="m-res-horas"
              v-model.number="horas"
              v-bind="horasAttrs"
              :aria-invalid="Boolean(errors.horas) || undefined"
            >
              <option v-for="cant in OPCIONES_HORAS" :key="cant" :value="cant">
                {{ cant }} {{ cant === 1 ? 'hora' : 'horas' }}
              </option>
            </select>
            <span class="campo-error" role="alert">{{ errors.horas }}</span>
          </div>

          <div v-if="modoAdmin" class="campo-control">
            <label for="m-res-estado">Estado <span class="marca-obligatorio">*</span></label>
            <select id="m-res-estado" v-model="estado" v-bind="estadoAttrs">
              <option v-for="est in ESTADOS" :key="est" :value="est">{{ est }}</option>
            </select>
          </div>
        </div>

        <div class="resumen-costo">
          <div class="resumen-costo-info">
            <span class="resumen-costo-etiqueta">Importe calculado</span>
            <p class="resumen-costo-detalle">Horario permitido: 7:00 a. m. a 10:00 p. m.</p>
          </div>
          <strong class="resumen-costo-monto cifra-tabular">
            {{ formatearMoneda(totalEstimado) }}
          </strong>
        </div>

        <div class="modal-acciones">
          <button
            type="button"
            class="btn-secundario"
            :disabled="procesando"
            @click="emit('cerrar')"
          >
            Cancelar
          </button>
          <button type="submit" class="btn-reserva" :disabled="procesando">
            {{ procesando ? 'Guardando...' : 'Guardar reservación' }}
          </button>
        </div>
      </form>
    </div>
  </dialog>
</template>
