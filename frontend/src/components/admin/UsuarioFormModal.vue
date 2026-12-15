<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { X } from 'lucide-vue-next';
import { useForm } from 'vee-validate';
import { toast } from 'vue-sonner';
import type { RolUsuario, UsuarioSesion } from '@/interfaces/auth.interface';
import {
  useActualizarUsuarioMutation,
  useCrearUsuarioMutation,
} from '@/queries/useUsuariosQuery';
import { crearEsquemaUsuarioAdmin } from '@/schemas/admin.schema';
import { extraerErrorApi } from '@/services/http/apiClient';

const props = defineProps<{
  abierto: boolean;
  usuarioEditar: UsuarioSesion | null;
}>();

const emit = defineEmits<{
  cerrar: [];
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const crearMutation = useCrearUsuarioMutation();
const actualizarMutation = useActualizarUsuarioMutation();

const esquemaReactivo = computed(() =>
  toTypedSchema(crearEsquemaUsuarioAdmin(Boolean(props.usuarioEditar))),
);

const { errors, handleSubmit, defineField, resetForm } = useForm({
  validationSchema: esquemaReactivo,
  initialValues: {
    nombre: '',
    email: '',
    telefono: '',
    rol: 'cliente' as RolUsuario,
    activo: true,
    password: '',
  },
});

const [nombre, nombreAttrs] = defineField('nombre');
const [email, emailAttrs] = defineField('email');
const [telefono, telefonoAttrs] = defineField('telefono');
const [rol, rolAttrs] = defineField('rol');
const [activo, activoAttrs] = defineField('activo');
const [password, passwordAttrs] = defineField('password');

watch(
  () => props.abierto,
  (abierto) => {
    const dialog = dialogRef.value;
    if (!dialog) return;

    if (abierto) {
      if (props.usuarioEditar) {
        resetForm({
          values: {
            nombre: props.usuarioEditar.nombre,
            email: props.usuarioEditar.email,
            telefono: props.usuarioEditar.telefono,
            rol: props.usuarioEditar.rol,
            activo: props.usuarioEditar.activo,
            password: '',
          },
        });
      } else {
        resetForm({
          values: {
            nombre: '',
            email: '',
            telefono: '',
            rol: 'cliente',
            activo: true,
            password: '',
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
      if (props.usuarioEditar) {
        const res = await actualizarMutation.mutateAsync({
          id: props.usuarioEditar.id,
          payload: {
            nombre: valores.nombre,
            email: valores.email,
            telefono: valores.telefono,
            rol: valores.rol as RolUsuario,
            activo: valores.activo,
            password: valores.password || undefined,
          },
        });
        toast.success(`Usuario "${res.nombre}" actualizado`);
      } else {
        const res = await crearMutation.mutateAsync({
          nombre: valores.nombre,
          email: valores.email,
          telefono: valores.telefono,
          rol: valores.rol as RolUsuario,
          activo: valores.activo,
          password: valores.password ?? 'Cliente123*',
        });
        toast.success(`Usuario "${res.nombre}" creado con éxito`);
      }
      emit('cerrar');
    } catch (err) {
      toast.error('No se pudo guardar el usuario', {
        description: extraerErrorApi(err).message,
      });
    }
  },
  () => {
    toast.error('Revisa los datos del usuario');
  },
);
</script>

<template>
  <dialog
    ref="dialogRef"
    class="modal-sistema"
    aria-labelledby="modal-usuario-titulo"
    @close="emit('cerrar')"
    @click="(e) => e.target === dialogRef && !procesando && emit('cerrar')"
  >
    <div v-if="abierto" class="modal-cuerpo">
      <div class="modal-encabezado">
        <h2 id="modal-usuario-titulo">
          {{ usuarioEditar ? `Editar usuario · ${usuarioEditar.nombre}` : 'Registrar nuevo usuario' }}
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
            <label for="m-usr-nombre">Nombre completo <span class="marca-obligatorio">*</span></label>
            <input
              id="m-usr-nombre"
              v-model="nombre"
              v-bind="nombreAttrs"
              type="text"
              placeholder="Ej. Ana Lucía Marte"
              :aria-invalid="Boolean(errors.nombre) || undefined"
            />
            <span class="campo-error" role="alert">{{ errors.nombre }}</span>
          </div>

          <div class="campo-control">
            <label for="m-usr-email">
              Correo electrónico <span class="marca-obligatorio">*</span>
            </label>
            <input
              id="m-usr-email"
              v-model="email"
              v-bind="emailAttrs"
              type="email"
              placeholder="ana@sportzone.do"
              :aria-invalid="Boolean(errors.email) || undefined"
            />
            <span class="campo-error" role="alert">{{ errors.email }}</span>
          </div>

          <div class="campo-control">
            <label for="m-usr-tel">Teléfono <span class="marca-obligatorio">*</span></label>
            <input
              id="m-usr-tel"
              v-model="telefono"
              v-bind="telefonoAttrs"
              type="tel"
              placeholder="809-555-0321"
              :aria-invalid="Boolean(errors.telefono) || undefined"
            />
            <span class="campo-error" role="alert">{{ errors.telefono }}</span>
          </div>

          <div class="campo-control">
            <label for="m-usr-rol">Rol de acceso <span class="marca-obligatorio">*</span></label>
            <select id="m-usr-rol" v-model="rol" v-bind="rolAttrs">
              <option value="cliente">Cliente (Módulo Usuario)</option>
              <option value="admin">Administrador (Acceso Total)</option>
            </select>
            <span class="campo-error" role="alert">{{ errors.rol }}</span>
          </div>

          <div class="campo-control">
            <label for="m-usr-pass">
              {{ usuarioEditar ? 'Nueva contraseña (opcional)' : 'Contraseña inicial *' }}
            </label>
            <input
              id="m-usr-pass"
              v-model="password"
              v-bind="passwordAttrs"
              type="password"
              :placeholder="usuarioEditar ? 'Dejar vacío para conservar' : 'Mínimo 6 caracteres'"
              :aria-invalid="Boolean(errors.password) || undefined"
            />
            <span class="campo-error" role="alert">{{ errors.password }}</span>
          </div>

          <div class="campo-control">
            <label for="m-usr-activo">Estado de la cuenta</label>
            <label class="checkbox-fila" for="m-usr-activo">
              <input id="m-usr-activo" v-model="activo" v-bind="activoAttrs" type="checkbox" />
              <span>Cuenta activa para iniciar sesión</span>
            </label>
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
            {{ procesando ? 'Guardando...' : 'Guardar usuario' }}
          </button>
        </div>
      </form>
    </div>
  </dialog>
</template>
