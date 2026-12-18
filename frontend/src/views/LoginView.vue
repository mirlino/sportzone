<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { toTypedSchema } from '@vee-validate/zod';
import { KeyRound, ShieldCheck, UserPlus } from 'lucide-vue-next';
import { useForm } from 'vee-validate';
import { toast } from 'vue-sonner';
import type { UsuarioSesion } from '@/interfaces/auth.interface';
import { useCrearReservaMutation } from '@/queries/useReservasQuery';
import { loginSchema, registroSchema } from '@/schemas/auth.schema';
import { extraerErrorApi } from '@/services/http/apiClient';
import { useAuthStore } from '@/stores/useAuthStore';
import { useReservaPendienteStore } from '@/stores/useReservaPendienteStore';
import {
  MOTION_CABECERA_PAGINA,
  MOTION_CONTENIDO_PAGINA,
} from '@/utils/animaciones';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const reservaPendienteStore = useReservaPendienteStore();
const crearReservaMutation = useCrearReservaMutation();

const pestanaActiva = ref<'login' | 'registro'>(
  reservaPendienteStore.tieneSolicitudPendiente ? 'registro' : 'login',
);
const enviando = ref(false);

// Formulario Login
const loginForm = useForm({
  validationSchema: toTypedSchema(loginSchema),
  initialValues: {
    email: '',
    password: '',
  },
});

const [loginEmail, loginEmailAttrs] = loginForm.defineField('email');
const [loginPassword, loginPasswordAttrs] = loginForm.defineField('password');

// Formulario Registro
const registroForm = useForm({
  validationSchema: toTypedSchema(registroSchema),
  initialValues: {
    nombre: reservaPendienteStore.solicitudPendiente?.nombreCliente ?? '',
    email: '',
    telefono: reservaPendienteStore.solicitudPendiente?.telefonoCliente ?? '',
    password: '',
    confirmarPassword: '',
  },
});

const [regNombre, regNombreAttrs] = registroForm.defineField('nombre');
const [regEmail, regEmailAttrs] = registroForm.defineField('email');
const [regTelefono, regTelefonoAttrs] = registroForm.defineField('telefono');
const [regPassword, regPasswordAttrs] = registroForm.defineField('password');
const [regConfirmar, regConfirmarAttrs] = registroForm.defineField('confirmarPassword');

const completarReservaPendienteSiExiste = async (usuario: UsuarioSesion): Promise<boolean> => {
  const borrador = reservaPendienteStore.solicitudPendiente;
  if (!borrador) return false;

  try {
    const creada = await crearReservaMutation.mutateAsync({
      usuarioId: usuario.id,
      nombreCliente: usuario.nombre || borrador.nombreCliente,
      telefonoCliente: usuario.telefono || borrador.telefonoCliente,
      emailCliente: usuario.email,
      disciplinaId: borrador.disciplinaId,
      canchaId: borrador.canchaId,
      fecha: borrador.fecha,
      horaInicio: borrador.horaInicio,
      cantidadHoras: borrador.cantidadHoras,
      estado: 'Pendiente',
    });

    reservaPendienteStore.limpiarSolicitudPendiente();
    reservaPendienteStore.establecerReservaRecienCreada(creada);

    toast.success(`¡Reserva ${creada.id} registrada automáticamente!`, {
      description: `${creada.canchaNombre} · ${creada.fecha} (${creada.horarioTexto}) quedó en estado Pendiente.`,
    });

    await router.push({ name: 'mi-cuenta' });
    return true;
  } catch (err) {
    reservaPendienteStore.limpiarSolicitudPendiente();
    toast.error('Tu sesión inició, pero no se pudo registrar la reserva guardada', {
      description: extraerErrorApi(err).message,
    });
    return false;
  }
};

const redirigirPostAuth = async (): Promise<void> => {
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '';
  if (redirect && redirect.startsWith('/')) {
    await router.push(redirect);
    return;
  }
  await router.push({ name: authStore.esAdmin ? 'admin' : 'mi-cuenta' });
};

const procesarLogin = loginForm.handleSubmit(async (valores) => {
  enviando.value = true;
  try {
    const usuario = await authStore.iniciarSesion(valores);
    if (await completarReservaPendienteSiExiste(usuario)) {
      return;
    }
    toast.success(`¡Bienvenido, ${usuario.nombre}!`, {
      description:
        usuario.rol === 'admin'
          ? 'Sesión JWT iniciada con privilegios de Administrador.'
          : 'Sesión JWT iniciada. Ya puedes gestionar tus reservaciones.',
    });
    await redirigirPostAuth();
  } catch (err) {
    toast.error('No se pudo iniciar sesión', {
      description: extraerErrorApi(err).message,
    });
  } finally {
    enviando.value = false;
  }
});

const procesarRegistro = registroForm.handleSubmit(async (valores) => {
  enviando.value = true;
  try {
    const usuario = await authStore.registrarCuenta({
      nombre: valores.nombre,
      email: valores.email,
      telefono: valores.telefono,
      password: valores.password,
    });
    if (await completarReservaPendienteSiExiste(usuario)) {
      return;
    }
    toast.success(`¡Cuenta creada para ${usuario.nombre}!`, {
      description: 'Tu sesión se ha iniciado automáticamente.',
    });
    await redirigirPostAuth();
  } catch (err) {
    toast.error('No se pudo crear la cuenta', {
      description: extraerErrorApi(err).message,
    });
  } finally {
    enviando.value = false;
  }
});

const accesoRapidoDemo = async (tipo: 'admin' | 'cliente'): Promise<void> => {
  pestanaActiva.value = 'login';
  loginForm.setValues(
    tipo === 'admin'
      ? { email: 'admin@sportzone.do', password: 'Administrator01!' }
      : { email: 'luis@sportzone.do', password: 'Cliente123*' },
  );
  await procesarLogin();
};
</script>

<template>
  <div class="contenedor">
    <section class="bloque-seccion auth-contenedor" aria-labelledby="titulo-acceso">
      <div v-motion="MOTION_CABECERA_PAGINA" class="reserva-cabecera">
        <h1 id="titulo-acceso">Acceso a SportZone</h1>
        <p class="reserva-subtitulo">
          Inicia sesión para gestionar tus reservaciones, realizar pagos en línea o acceder al panel administrativo.
        </p>
      </div>

      <div v-motion="MOTION_CONTENIDO_PAGINA" class="auth-layout">
        <!-- Tarjeta principal Login / Registro -->
        <div class="auth-tarjeta">
          <div class="tabs-barra" role="tablist" aria-label="Opciones de autenticación">
            <button
              type="button"
              role="tab"
              class="tab-boton"
              :class="{ activo: pestanaActiva === 'login' }"
              :aria-selected="pestanaActiva === 'login'"
              @click="pestanaActiva = 'login'"
            >
              <KeyRound :size="17" aria-hidden="true" />
              <span>Iniciar sesión</span>
            </button>
            <button
              type="button"
              role="tab"
              class="tab-boton"
              :class="{ activo: pestanaActiva === 'registro' }"
              :aria-selected="pestanaActiva === 'registro'"
              @click="pestanaActiva = 'registro'"
            >
              <UserPlus :size="17" aria-hidden="true" />
              <span>Crear cuenta</span>
            </button>
          </div>

          <form
            v-if="pestanaActiva === 'login'"
            class="auth-formulario"
            novalidate
            @submit.prevent="procesarLogin"
          >
            <div class="campo-control">
              <label for="login-email">
                Correo electrónico <span class="marca-obligatorio">*</span>
              </label>
              <input
                id="login-email"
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
              <label for="login-password">
                Contraseña <span class="marca-obligatorio">*</span>
              </label>
              <input
                id="login-password"
                v-model="loginPassword"
                v-bind="loginPasswordAttrs"
                type="password"
                autocomplete="current-password"
                placeholder="••••••••"
                :aria-invalid="Boolean(loginForm.errors.value.password) || undefined"
              />
              <span class="campo-error" role="alert">{{ loginForm.errors.value.password }}</span>
            </div>

            <button
              type="submit"
              class="btn-reserva btn-reserva-ancho"
              :disabled="enviando"
            >
              {{ enviando ? 'Verificando credenciales...' : 'Ingresar a mi cuenta' }}
            </button>
          </form>

          <form
            v-else
            class="auth-formulario"
            novalidate
            @submit.prevent="procesarRegistro"
          >
            <div class="campo-control">
              <label for="reg-nombre">
                Nombre completo <span class="marca-obligatorio">*</span>
              </label>
              <input
                id="reg-nombre"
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
                <label for="reg-email">
                  Correo electrónico <span class="marca-obligatorio">*</span>
                </label>
                <input
                  id="reg-email"
                  v-model="regEmail"
                  v-bind="regEmailAttrs"
                  type="email"
                  autocomplete="email"
                  placeholder="correo@ejemplo.com"
                  :aria-invalid="Boolean(registroForm.errors.value.email) || undefined"
                />
                <span class="campo-error" role="alert">{{ registroForm.errors.value.email }}</span>
              </div>

              <div class="campo-control">
                <label for="reg-telefono">
                  Teléfono <span class="marca-obligatorio">*</span>
                </label>
                <input
                  id="reg-telefono"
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
                <label for="reg-password">
                  Contraseña <span class="marca-obligatorio">*</span>
                </label>
                <input
                  id="reg-password"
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
                <label for="reg-confirmar">
                  Confirmar contraseña <span class="marca-obligatorio">*</span>
                </label>
                <input
                  id="reg-confirmar"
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

            <button
              type="submit"
              class="btn-reserva btn-reserva-ancho"
              :disabled="enviando"
            >
              {{ enviando ? 'Creando cuenta...' : 'Registrarme e iniciar sesión' }}
            </button>
          </form>
        </div>

        <!-- Panel lateral de cuentas de demostración -->
        <aside class="auth-demo-panel" aria-label="Cuentas de prueba rápida">
          <div class="auth-demo-cabecera">
            <ShieldCheck :size="22" aria-hidden="true" />
            <h2>Cuentas de demostración (1 clic)</h2>
          </div>
          <p class="texto-auxiliar">
            Prueba ambos módulos protegidos con autenticación JWT, Guards por rol y datos precargados:
          </p>

          <div class="auth-demo-tarjetas">
            <div class="demo-credencial">
              <div>
                <span class="badge-estado badge-admin">Rol Administrador</span>
                <h3>Dashboard Administrativo</h3>
                <p class="texto-auxiliar cifra-tabular">
                  admin@sportzone.do · Clave: <strong>Administrator01!</strong>
                </p>
              </div>
              <button
                type="button"
                class="btn-ejemplo btn-ejemplo-exito"
                :disabled="enviando"
                @click="accesoRapidoDemo('admin')"
              >
                Entrar como Admin
              </button>
            </div>

            <div class="demo-credencial">
              <div>
                <span class="badge-estado badge-info">Rol Cliente</span>
                <h3>Módulo de Usuario (Mis Reservas)</h3>
                <p class="texto-auxiliar cifra-tabular">
                  luis@sportzone.do · Clave: <strong>Cliente123*</strong>
                </p>
              </div>
              <button
                type="button"
                class="btn-ejemplo btn-ejemplo-exito"
                :disabled="enviando"
                @click="accesoRapidoDemo('cliente')"
              >
                Entrar como Cliente
              </button>
            </div>
          </div>
        </aside>
      </div>
    </section>
  </div>
</template>
