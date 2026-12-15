<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { toTypedSchema } from '@vee-validate/zod';
import { CalendarCheck2, KeyRound, UserPlus, X } from 'lucide-vue-next';
import { useForm } from 'vee-validate';
import { toast } from 'vue-sonner';
import type { UsuarioSesion } from '@/interfaces/auth.interface';
import type { ReservaItem } from '@/interfaces/reserva.interface';
import { useCrearReservaMutation } from '@/queries/useReservasQuery';
import { loginSchema, registroSchema } from '@/schemas/auth.schema';
import { extraerErrorApi } from '@/services/http/apiClient';
import { useAuthStore } from '@/stores/useAuthStore';
import {
  type BorradorReservaPendiente,
  useReservaPendienteStore,
} from '@/stores/useReservaPendienteStore';
import { formatearMoneda } from '@/utils/formato';

const props = defineProps<{
  abierto: boolean;
  solicitud: BorradorReservaPendiente | null;
}>();

const emit = defineEmits<{
  cerrar: [];
  reservaCompletada: [reserva: ReservaItem];
  errorReservaPostAuth: [mensaje: string];
}>();

const router = useRouter();
const authStore = useAuthStore();
const reservaPendienteStore = useReservaPendienteStore();
const crearReservaMutation = useCrearReservaMutation();

const dialogRef = ref<HTMLDialogElement | null>(null);
const emailRegistroRef = ref<HTMLInputElement | null>(null);
const pestanaActiva = ref<'registro' | 'login'>('registro');
const etapaProceso = ref<'inactivo' | 'autenticando' | 'reservando'>('inactivo');
const mensajeErrorModal = ref('');

const procesando = computed(() => etapaProceso.value !== 'inactivo');

const attrsClosedBy = computed(
  () => ({ closedby: procesando.value ? 'none' : 'any' }) as Record<string, string>,
);

const configTextoEager = (state: { errors: string[] }) => ({
  validateOnModelUpdate: state.errors.length > 0,
});

// Formulario Crear Cuenta (coincide con LoginView.vue)
const registroForm = useForm({
  validationSchema: toTypedSchema(registroSchema),
  initialValues: {
    nombre: '',
    email: '',
    telefono: '',
    password: '',
    confirmarPassword: '',
  },
});

const [regNombre, regNombreAttrs] = registroForm.defineField('nombre', configTextoEager);
const [regEmail, regEmailAttrs] = registroForm.defineField('email', configTextoEager);
const [regTelefono, regTelefonoAttrs] = registroForm.defineField('telefono', configTextoEager);
const [regPassword, regPasswordAttrs] = registroForm.defineField('password', configTextoEager);
const [regConfirmar, regConfirmarAttrs] = registroForm.defineField(
  'confirmarPassword',
  configTextoEager,
);

// Formulario Iniciar Sesión (para clientes que ya posean cuenta)
const loginForm = useForm({
  validationSchema: toTypedSchema(loginSchema),
  initialValues: {
    email: '',
    password: '',
  },
});

const [loginEmail, loginEmailAttrs] = loginForm.defineField('email', configTextoEager);
const [loginPassword, loginPasswordAttrs] = loginForm.defineField('password', configTextoEager);

watch(
  () => props.abierto,
  async (abierto) => {
    const dialog = dialogRef.value;
    if (!dialog) return;

    if (abierto && props.solicitud) {
      pestanaActiva.value = 'registro';
      etapaProceso.value = 'inactivo';
      mensajeErrorModal.value = '';

      registroForm.resetForm({
        values: {
          nombre: props.solicitud.nombreCliente,
          email: '',
          telefono: props.solicitud.telefonoCliente,
          password: '',
          confirmarPassword: '',
        },
      });

      loginForm.resetForm({
        values: {
          email: '',
          password: '',
        },
      });

      if (!dialog.open) {
        dialog.showModal();
      }
      await nextTick();
      emailRegistroRef.value?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  },
);

const cambiarPestana = (nueva: 'registro' | 'login'): void => {
  if (procesando.value) return;
  mensajeErrorModal.value = '';
  pestanaActiva.value = nueva;
};

/**
 * Una vez autenticado con su JWT activo, registra automáticamente la solicitud guardada en estado `Pendiente`
 * y redirige al usuario a su panel de cliente (`/mi-cuenta`).
 */
const registrarReservaGuardadaYRedirigir = async (
  usuario: UsuarioSesion,
  datosContacto?: { nombre: string; telefono: string },
): Promise<void> => {
  const borrador = props.solicitud ?? reservaPendienteStore.solicitudPendiente;
  if (!borrador) {
    emit('cerrar');
    await router.push({ name: 'mi-cuenta' });
    return;
  }

  etapaProceso.value = 'reservando';

  try {
    const reservaCreada = await crearReservaMutation.mutateAsync({
      usuarioId: usuario.id,
      nombreCliente: datosContacto?.nombre.trim() || borrador.nombreCliente,
      telefonoCliente: datosContacto?.telefono.trim() || borrador.telefonoCliente,
      emailCliente: usuario.email,
      disciplinaId: borrador.disciplinaId,
      canchaId: borrador.canchaId,
      fecha: borrador.fecha,
      horaInicio: borrador.horaInicio,
      cantidadHoras: borrador.cantidadHoras,
      estado: 'Pendiente',
    });

    reservaPendienteStore.limpiarSolicitudPendiente();
    reservaPendienteStore.establecerReservaRecienCreada(reservaCreada);

    toast.success(`¡Cuenta lista y reserva ${reservaCreada.id} registrada!`, {
      description: `${reservaCreada.canchaNombre} · ${reservaCreada.fecha} (${reservaCreada.horarioTexto}) quedó en estado Pendiente.`,
    });

    emit('reservaCompletada', reservaCreada);
    emit('cerrar');
    await router.push({ name: 'mi-cuenta' });
  } catch (err) {
    const apiErr = extraerErrorApi(err);
    reservaPendienteStore.limpiarSolicitudPendiente();
    toast.error('Tu cuenta fue iniciada, pero no se pudo completar el turno', {
      description: apiErr.message,
    });
    emit('errorReservaPostAuth', apiErr.message);
    emit('cerrar');
  }
};

const procesarRegistroYReserva = registroForm.handleSubmit(async (valores) => {
  mensajeErrorModal.value = '';
  etapaProceso.value = 'autenticando';

  try {
    const usuario = await authStore.registrarCuenta({
      nombre: valores.nombre,
      email: valores.email,
      telefono: valores.telefono,
      password: valores.password,
    });

    await registrarReservaGuardadaYRedirigir(usuario, {
      nombre: valores.nombre,
      telefono: valores.telefono,
    });
  } catch (err) {
    const apiErr = extraerErrorApi(err);
    mensajeErrorModal.value = apiErr.message;
    toast.error('No se pudo crear la cuenta', {
      description: apiErr.message,
    });
  } finally {
    etapaProceso.value = 'inactivo';
  }
});

const procesarLoginYReserva = loginForm.handleSubmit(async (valores) => {
  mensajeErrorModal.value = '';
  etapaProceso.value = 'autenticando';

  try {
    const usuario = await authStore.iniciarSesion(valores);
    await registrarReservaGuardadaYRedirigir(usuario);
  } catch (err) {
    const apiErr = extraerErrorApi(err);
    mensajeErrorModal.value = apiErr.message;
    toast.error('No se pudo iniciar sesión', {
      description: apiErr.message,
    });
  } finally {
    etapaProceso.value = 'inactivo';
  }
});

const textoBotonRegistro = computed(() => {
  if (etapaProceso.value === 'autenticando') return 'Creando tu cuenta...';
  if (etapaProceso.value === 'reservando') return 'Registrando tu reservación...';
  return 'Crear cuenta y confirmar reserva';
});

const textoBotonLogin = computed(() => {
  if (etapaProceso.value === 'autenticando') return 'Verificando credenciales...';
  if (etapaProceso.value === 'reservando') return 'Registrando tu reservación...';
  return 'Iniciar sesión y confirmar reserva';
});

const manejarCancelDialogo = (event: Event): void => {
  if (procesando.value) {
    event.preventDefault();
  }
};

// Fallback de light-dismiss para navegadores sin soporte nativo de <dialog closedby="any">
const manejarClickFondo = (event: MouseEvent): void => {
  const dialog = dialogRef.value;
  if (!dialog || procesando.value) return;
  if ('closedBy' in HTMLDialogElement.prototype) return;
  if (event.target !== dialog) return;

  const rect = dialog.getBoundingClientRect();
  const dentroDelContenido =
    rect.top <= event.clientY &&
    event.clientY <= rect.top + rect.height &&
    rect.left <= event.clientX &&
    event.clientX <= rect.left + rect.width;

  if (!dentroDelContenido) {
    dialog.close();
  }
};
</script>

<template>
  <dialog
    ref="dialogRef"
    v-bind="attrsClosedBy"
    class="modal-sistema modal-registro-reserva"
    aria-labelledby="modal-registro-titulo"
    @cancel="manejarCancelDialogo"
    @close="emit('cerrar')"
    @click="manejarClickFondo"
  >
    <div v-if="abierto && solicitud" class="modal-cuerpo">
      <div class="modal-encabezado">
        <div class="pasarela-marca">
          <UserPlus :size="19" aria-hidden="true" />
          <h2 id="modal-registro-titulo">Crea tu cuenta para completar la reserva</h2>
        </div>
        <button
          type="button"
          class="modal-btn-cerrar"
          aria-label="Cerrar ventana de registro"
          :disabled="procesando"
          @click="emit('cerrar')"
        >
          <X :size="20" aria-hidden="true" />
        </button>
      </div>

      <div class="modal-auth-contenido">
        <!-- Resumen de la solicitud mantenida en memoria/sesión -->
        <div class="pasarela-resumen-reserva reserva-retenida-banner" aria-live="polite">
          <div>
            <div class="reserva-retenida-encabezado">
              <span class="badge-estado badge-alerta">
                <CalendarCheck2 :size="13" aria-hidden="true" />
                Solicitud guardada · Quedará Pendiente
              </span>
            </div>
            <strong>{{ solicitud.canchaNombre }} · {{ solicitud.disciplinaNombre }}</strong>
            <p class="texto-auxiliar cifra-tabular">
              {{ solicitud.fecha }} · {{ solicitud.horarioTexto }} ({{ solicitud.cantidadHoras }}
              {{ solicitud.cantidadHoras === 1 ? 'hora' : 'horas' }})
            </p>
          </div>
          <div class="pasarela-importe cifra-tabular">
            <span>Total estimado</span>
            <strong>{{ formatearMoneda(solicitud.montoTotal) }}</strong>
          </div>
        </div>

        <p class="modal-auth-aviso">
          Tu solicitud de turno ya está lista. Regístrate a continuación y reservaremos la cancha
          automáticamente en tu panel de cliente.
        </p>

        <!-- Misma estructura y diseño visual que LoginView.vue (.tabs-barra + .auth-formulario) -->
        <div class="auth-tarjeta auth-tarjeta-modal">
          <div class="tabs-barra" role="tablist" aria-label="Opciones de acceso para reservar">
            <button
              type="button"
              role="tab"
              class="tab-boton"
              :class="{ activo: pestanaActiva === 'registro' }"
              :aria-selected="pestanaActiva === 'registro'"
              :disabled="procesando"
              @click="cambiarPestana('registro')"
            >
              <UserPlus :size="17" aria-hidden="true" />
              <span>Crear cuenta</span>
            </button>
            <button
              type="button"
              role="tab"
              class="tab-boton"
              :class="{ activo: pestanaActiva === 'login' }"
              :aria-selected="pestanaActiva === 'login'"
              :disabled="procesando"
              @click="cambiarPestana('login')"
            >
              <KeyRound :size="17" aria-hidden="true" />
              <span>Iniciar sesión</span>
            </button>
          </div>

          <div
            v-if="mensajeErrorModal"
            class="modal-auth-alerta"
            role="alert"
          >
            {{ mensajeErrorModal }}
          </div>

          <form
            v-if="pestanaActiva === 'registro'"
            class="auth-formulario"
            novalidate
            @submit.prevent="procesarRegistroYReserva"
          >
            <div class="campo-control">
              <label for="modal-reg-nombre">
                Nombre completo <span class="marca-obligatorio">*</span>
              </label>
              <input
                id="modal-reg-nombre"
                v-model="regNombre"
                v-bind="regNombreAttrs"
                type="text"
                autocomplete="name"
                placeholder="Ej. Luis Ramírez"
                :aria-invalid="Boolean(registroForm.errors.value.nombre) || undefined"
              />
              <span class="campo-error" role="alert">{{ registroForm.errors.value.nombre }}</span>
            </div>

            <div class="campos-cuadricula">
              <div class="campo-control">
                <label for="modal-reg-email">
                  Correo electrónico <span class="marca-obligatorio">*</span>
                </label>
                <input
                  id="modal-reg-email"
                  ref="emailRegistroRef"
                  v-model="regEmail"
                  v-bind="regEmailAttrs"
                  type="email"
                  autocomplete="email"
                  placeholder="correo@ejemplo.com"
                  autofocus
                  :aria-invalid="Boolean(registroForm.errors.value.email) || undefined"
                />
                <span class="campo-error" role="alert">{{ registroForm.errors.value.email }}</span>
              </div>

              <div class="campo-control">
                <label for="modal-reg-telefono">
                  Teléfono <span class="marca-obligatorio">*</span>
                </label>
                <input
                  id="modal-reg-telefono"
                  v-model="regTelefono"
                  v-bind="regTelefonoAttrs"
                  type="tel"
                  autocomplete="tel"
                  placeholder="809-555-0148"
                  :aria-invalid="Boolean(registroForm.errors.value.telefono) || undefined"
                />
                <span class="campo-error" role="alert">
                  {{ registroForm.errors.value.telefono }}
                </span>
              </div>

              <div class="campo-control">
                <label for="modal-reg-password">
                  Contraseña <span class="marca-obligatorio">*</span>
                </label>
                <input
                  id="modal-reg-password"
                  v-model="regPassword"
                  v-bind="regPasswordAttrs"
                  type="password"
                  autocomplete="new-password"
                  placeholder="Mínimo 6 caracteres"
                  :aria-invalid="Boolean(registroForm.errors.value.password) || undefined"
                />
                <span class="campo-error" role="alert">
                  {{ registroForm.errors.value.password }}
                </span>
              </div>

              <div class="campo-control">
                <label for="modal-reg-confirmar">
                  Confirmar contraseña <span class="marca-obligatorio">*</span>
                </label>
                <input
                  id="modal-reg-confirmar"
                  v-model="regConfirmar"
                  v-bind="regConfirmarAttrs"
                  type="password"
                  autocomplete="new-password"
                  placeholder="Repite la contraseña"
                  :aria-invalid="Boolean(registroForm.errors.value.confirmarPassword) || undefined"
                />
                <span class="campo-error" role="alert">
                  {{ registroForm.errors.value.confirmarPassword }}
                </span>
              </div>
            </div>

            <div class="modal-acciones">
              <button
                type="button"
                class="btn-secundario"
                :disabled="procesando"
                @click="emit('cerrar')"
              >
                Volver al formulario
              </button>
              <button
                type="submit"
                class="btn-reserva"
                :disabled="procesando"
              >
                {{ textoBotonRegistro }}
              </button>
            </div>
          </form>

          <form
            v-else
            class="auth-formulario"
            novalidate
            @submit.prevent="procesarLoginYReserva"
          >
            <div class="campo-control">
              <label for="modal-login-email">
                Correo electrónico <span class="marca-obligatorio">*</span>
              </label>
              <input
                id="modal-login-email"
                v-model="loginEmail"
                v-bind="loginEmailAttrs"
                type="email"
                autocomplete="email"
                placeholder="usuario@sportzone.do"
                :aria-invalid="Boolean(loginForm.errors.value.email) || undefined"
              />
              <span class="campo-error" role="alert">{{ loginForm.errors.value.email }}</span>
            </div>

            <div class="campo-control">
              <label for="modal-login-password">
                Contraseña <span class="marca-obligatorio">*</span>
              </label>
              <input
                id="modal-login-password"
                v-model="loginPassword"
                v-bind="loginPasswordAttrs"
                type="password"
                autocomplete="current-password"
                placeholder="••••••••"
                :aria-invalid="Boolean(loginForm.errors.value.password) || undefined"
              />
              <span class="campo-error" role="alert">{{ loginForm.errors.value.password }}</span>
            </div>

            <div class="modal-acciones">
              <button
                type="button"
                class="btn-secundario"
                :disabled="procesando"
                @click="emit('cerrar')"
              >
                Volver al formulario
              </button>
              <button
                type="submit"
                class="btn-reserva"
                :disabled="procesando"
              >
                {{ textoBotonLogin }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </dialog>
</template>
