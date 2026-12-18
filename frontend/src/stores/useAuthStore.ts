import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import type {
  ActualizarPerfilDto,
  AuthTokens,
  JwtClaims,
  LoginDto,
  RegistroUsuarioDto,
  UsuarioSesion,
} from '@/interfaces/auth.interface';
import { authService } from '@/services/auth.service';
import { tokenStorage } from '@/services/http/tokenStorage';

/**
 * Store Pinia encargado del estado global de sesión de usuario y ciclo de vida del JWT.
 */
export const useAuthStore = defineStore('auth', () => {
  const usuario = ref<UsuarioSesion | null>(null);
  const tokens = ref<AuthTokens | null>(tokenStorage.obtenerTokens());
  const hidratado = ref(false);
  let promesaHidratacion: Promise<void> | null = null;

  // Sincronizar automáticamente cuando el interceptor JWT renueva o limpia los tokens
  tokenStorage.suscribir((nuevosTokens) => {
    tokens.value = nuevosTokens;
    if (!nuevosTokens) {
      usuario.value = null;
    }
  });

  const estaAutenticado = computed(() => Boolean(usuario.value && tokens.value?.accessToken));
  const esAdmin = computed(() => usuario.value?.rol === 'admin');
  const esCliente = computed(() => usuario.value?.rol === 'cliente');

  const claimsJwt = computed<JwtClaims | null>(() =>
    tokenStorage.obtenerClaimsActuales(),
  );

  /**
   * Hidrata la sesión al cargar la aplicación o antes de evaluar un guard de ruta protegida.
   */
  const hidratarSesion = async (): Promise<void> => {
    if (hidratado.value) return;
    if (promesaHidratacion) return promesaHidratacion;

    promesaHidratacion = (async () => {
      const almacenados = tokenStorage.obtenerTokens();
      if (!almacenados?.accessToken) {
        usuario.value = null;
        hidratado.value = true;
        return;
      }

      try {
        const perfil = await authService.obtenerPerfilActual();
        usuario.value = perfil;
        tokens.value = tokenStorage.obtenerTokens();
      } catch {
        tokenStorage.limpiarTokens();
        usuario.value = null;
        tokens.value = null;
      } finally {
        hidratado.value = true;
        promesaHidratacion = null;
      }
    })();

    return promesaHidratacion;
  };

  /**
   * Autentica un usuario mediante correo y contraseña.
   *
   * @param credenciales - Datos de acceso.
   * @returns Perfil del usuario autenticado.
   */
  const iniciarSesion = async (credenciales: LoginDto): Promise<UsuarioSesion> => {
    const respuesta = await authService.login(credenciales);
    tokenStorage.guardarTokens(respuesta.tokens);
    usuario.value = respuesta.usuario;
    tokens.value = respuesta.tokens;
    hidratado.value = true;
    return respuesta.usuario;
  };

  /**
   * Registra un nuevo cliente e inicia su sesión automáticamente.
   *
   * @param datos - Formulario de registro.
   * @returns Perfil del cliente creado.
   */
  const registrarCuenta = async (datos: RegistroUsuarioDto): Promise<UsuarioSesion> => {
    const respuesta = await authService.registrar(datos);
    tokenStorage.guardarTokens(respuesta.tokens);
    usuario.value = respuesta.usuario;
    tokens.value = respuesta.tokens;
    hidratado.value = true;
    return respuesta.usuario;
  };

  /**
   * Actualiza los datos de perfil del usuario en sesión.
   *
   * @param datos - Nombre y teléfono actualizados.
   * @returns Perfil actualizado.
   */
  const actualizarPerfil = async (datos: ActualizarPerfilDto): Promise<UsuarioSesion> => {
    const actualizado = await authService.actualizarPerfil(datos);
    usuario.value = actualizado;
    return actualizado;
  };

  /**
   * Renueva manualmente el par de tokens JWT utilizando el `refreshToken` actual.
   *
   * @returns Nuevos tokens emitidos.
   */
  const renovarTokenManual = async (): Promise<AuthTokens> => {
    const refreshActual = tokens.value?.refreshToken;
    if (!refreshActual) {
      throw new Error('No hay refresh token disponible en la sesión actual.');
    }
    const nuevos = await authService.refrescarTokens(refreshActual);
    tokenStorage.guardarTokens(nuevos);
    tokens.value = nuevos;
    return nuevos;
  };

  /**
   * Cierra la sesión actual limpiando tokens JWT y estado en memoria.
   */
  const cerrarSesion = async (): Promise<void> => {
    try {
      if (tokens.value?.accessToken) {
        await authService.logout();
      }
    } catch {
      // Continuar limpieza local aunque falle el aviso de logout
    } finally {
      tokenStorage.limpiarTokens();
      usuario.value = null;
      tokens.value = null;
    }
  };

  return {
    usuario,
    tokens,
    hidratado,
    estaAutenticado,
    esAdmin,
    esCliente,
    claimsJwt,
    hidratarSesion,
    iniciarSesion,
    registrarCuenta,
    actualizarPerfil,
    renovarTokenManual,
    cerrarSesion,
  };
});
