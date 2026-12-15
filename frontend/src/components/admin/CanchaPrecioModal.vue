<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { X } from 'lucide-vue-next';
import { useForm } from 'vee-validate';
import { toast } from 'vue-sonner';
import { DISCIPLINAS_OPCIONES } from '@/data/deportes';
import type { CanchaTarifa } from '@/interfaces/cancha.interface';
import {
  useActualizarCanchaMutation,
  useCrearCanchaMutation,
} from '@/queries/useCanchasQuery';
import { canchaPrecioSchema } from '@/schemas/admin.schema';
import { extraerErrorApi } from '@/services/http/apiClient';
import type { DisciplinaId } from '@/types/sportzone';

const props = defineProps<{
  abierto: boolean;
  canchaEditar: CanchaTarifa | null;
}>();

const emit = defineEmits<{
  cerrar: [];
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const crearMutation = useCrearCanchaMutation();
const actualizarMutation = useActualizarCanchaMutation();

const { errors, handleSubmit, defineField, resetForm } = useForm({
  validationSchema: toTypedSchema(canchaPrecioSchema),
  initialValues: {
    disciplinaId: 'futbol-sintetico',
    nombre: '',
    precioHora: 2000,
    activa: true,
    descripcion: '',
  },
});

const [disciplinaId, disciplinaAttrs] = defineField('disciplinaId');
const [nombre, nombreAttrs] = defineField('nombre');
const [precioHora, precioAttrs] = defineField('precioHora');
const [activa, activaAttrs] = defineField('activa');
const [descripcion, descripcionAttrs] = defineField('descripcion');

watch(
  () => props.abierto,
  (abierto) => {
    const dialog = dialogRef.value;
    if (!dialog) return;

    if (abierto) {
      if (props.canchaEditar) {
        resetForm({
          values: {
            disciplinaId: props.canchaEditar.disciplinaId,
            nombre: props.canchaEditar.nombre,
            precioHora: props.canchaEditar.precioHora,
            activa: props.canchaEditar.activa,
            descripcion: props.canchaEditar.descripcion,
          },
        });
      } else {
        resetForm({
          values: {
            disciplinaId: 'futbol-sintetico',
            nombre: '',
            precioHora: 2000,
            activa: true,
            descripcion: '',
          },
        });
      }
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  },
);

const procesando = computed(
  () => crearMutation.isPending.value || actualizarMutation.isPending.value,
);

const guardar = handleSubmit(
  async (valores) => {
    try {
      if (props.canchaEditar) {
        const res = await actualizarMutation.mutateAsync({
          id: props.canchaEditar.id,
          payload: {
            disciplinaId: valores.disciplinaId as DisciplinaId,
            nombre: valores.nombre,
            precioHora: valores.precioHora,
            activa: valores.activa,
            descripcion: valores.descripcion,
          },
        });
        toast.success(`Tarifa de "${res.nombre}" actualizada`);
      } else {
        const res = await crearMutation.mutateAsync({
          disciplinaId: valores.disciplinaId as DisciplinaId,
          nombre: valores.nombre,
          precioHora: valores.precioHora,
          activa: valores.activa,
          descripcion: valores.descripcion,
        });
        toast.success(`Cancha "${res.nombre}" creada con éxito`);
      }
      emit('cerrar');
    } catch (err) {
      toast.error('No se pudo guardar la cancha', {
        description: extraerErrorApi(err).message,
      });
    }
  },
  () => {
    toast.error('Verifica los datos de la cancha');
  },
);
</script>

<template>
  <dialog
    ref="dialogRef"
    class="modal-sistema"
    aria-labelledby="modal-cancha-titulo"
    @close="emit('cerrar')"
    @click="(e) => e.target === dialogRef && !procesando && emit('cerrar')"
  >
    <div v-if="abierto" class="modal-cuerpo">
      <div class="modal-encabezado">
        <h2 id="modal-cancha-titulo">
          {{ canchaEditar ? `Editar cancha y tarifa · ${canchaEditar.nombre}` : 'Nueva cancha y tarifa' }}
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
            <label for="m-can-disc">Disciplina <span class="marca-obligatorio">*</span></label>
            <select
              id="m-can-disc"
              v-model="disciplinaId"
              v-bind="disciplinaAttrs"
              :aria-invalid="Boolean(errors.disciplinaId) || undefined"
            >
              <option v-for="d in DISCIPLINAS_OPCIONES" :key="d.id" :value="d.id">
                {{ d.nombre }}
              </option>
            </select>
            <span class="campo-error" role="alert">{{ errors.disciplinaId }}</span>
          </div>

          <div class="campo-control">
            <label for="m-can-nombre">
              Nombre de la cancha <span class="marca-obligatorio">*</span>
            </label>
            <input
              id="m-can-nombre"
              v-model="nombre"
              v-bind="nombreAttrs"
              type="text"
              placeholder="Ej. Fútbol 5 Norte"
              :aria-invalid="Boolean(errors.nombre) || undefined"
            />
            <span class="campo-error" role="alert">{{ errors.nombre }}</span>
          </div>

          <div class="campo-control">
            <label for="m-can-precio">
              Tarifa por hora (RD$) <span class="marca-obligatorio">*</span>
            </label>
            <input
              id="m-can-precio"
              v-model.number="precioHora"
              v-bind="precioAttrs"
              type="number"
              min="200"
              step="50"
              :aria-invalid="Boolean(errors.precioHora) || undefined"
            />
            <span class="campo-error" role="alert">{{ errors.precioHora }}</span>
          </div>

          <div class="campo-control">
            <label for="m-can-estado">Disponibilidad</label>
            <label class="checkbox-fila" for="m-can-estado">
              <input id="m-can-estado" v-model="activa" v-bind="activaAttrs" type="checkbox" />
              <span>Cancha habilitada para reservaciones</span>
            </label>
          </div>

          <div class="campo-control campo-span-2">
            <label for="m-can-desc">Descripción <span class="marca-obligatorio">*</span></label>
            <input
              id="m-can-desc"
              v-model="descripcion"
              v-bind="descripcionAttrs"
              type="text"
              placeholder="Ej. Superficie sintética certificada con iluminación LED"
              :aria-invalid="Boolean(errors.descripcion) || undefined"
            />
            <span class="campo-error" role="alert">{{ errors.descripcion }}</span>
          </div>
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
            {{ procesando ? 'Guardando...' : 'Guardar tarifa' }}
          </button>
        </div>
      </form>
    </div>
  </dialog>
</template>
