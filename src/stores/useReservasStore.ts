import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { DISCIPLINAS_OPCIONES, HORA_CIERRE, MAPA_TARIFAS_CANCHA } from '@/data/deportes';
import type {
  ReservaFormValues,
  ReservaRegistrada,
  ResultadoGuardadoReserva,
} from '@/types/sportzone';
import { formatearHora12h, parsearHora } from '@/utils/formato';

const STORAGE_KEY = 'sportzone_reservas_sesion_v1';

const cargarReservasSesion = (): ReservaRegistrada[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ReservaRegistrada[]) : [];
  } catch {
    return [];
  }
};

const persistirReservasSesion = (lista: ReservaRegistrada[]): void => {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
  } catch {
    // Ignorar errores de cuota en almacenamiento de sesión
  }
};

export const useReservasStore = defineStore('reservas', () => {
  const reservas = ref<ReservaRegistrada[]>(cargarReservasSesion());
  const ultimaReserva = ref<ReservaRegistrada | null>(reservas.value[0] ?? null);

  const totalReservas = computed(() => reservas.value.length);

  const guardarReserva = (datos: ReservaFormValues): ResultadoGuardadoReserva => {
    const tarifa = MAPA_TARIFAS_CANCHA[datos.cancha];
    if (!tarifa) {
      return {
        ok: false,
        error: 'La cancha o área seleccionada no es válida.',
      };
    }

    const disciplinaInfo = DISCIPLINAS_OPCIONES.find((item) => item.id === datos.disciplina);
    if (!disciplinaInfo) {
      return {
        ok: false,
        error: 'La disciplina deportiva seleccionada no es válida.',
      };
    }

    if (tarifa.disciplinaId !== datos.disciplina) {
      return {
        ok: false,
        error: `La cancha "${tarifa.nombre}" no corresponde a la disciplina "${disciplinaInfo.nombre}". Ajusta la selección e inténtalo de nuevo.`,
      };
    }

    const horaInicio = parsearHora(datos.hora);
    if (!horaInicio) {
      return {
        ok: false,
        error: 'El formato de la hora de inicio no es válido.',
      };
    }

    const horaInicio24 = horaInicio.horas;
    const horaFin24 = horaInicio24 + datos.horas;

    if (horaFin24 > HORA_CIERRE) {
      return {
        ok: false,
        error: 'El horario solicitado excede la hora máxima permitida (10:00 p. m.).',
      };
    }

    const conflicto = reservas.value.find(
      (existente) =>
        existente.cancha === datos.cancha &&
        existente.fecha === datos.fecha &&
        horaInicio24 < existente.horaFin24 &&
        horaFin24 > existente.horaInicio24,
    );

    if (conflicto) {
      return {
        ok: false,
        error: `${tarifa.nombre} ya tiene un turno registrado el ${datos.fecha} (${conflicto.horarioTexto}) a nombre de ${conflicto.nombre}. Elige otro horario o cancha.`,
      };
    }

    const horarioTexto = `${formatearHora12h(horaInicio24)} a ${formatearHora12h(horaFin24)}`;
    const totalPagar = tarifa.precioHora * datos.horas;

    const nuevaReserva: ReservaRegistrada = {
      ...datos,
      id: `SZ-${Date.now().toString(36).toUpperCase()}`,
      disciplinaNombre: disciplinaInfo.nombre,
      canchaNombre: tarifa.etiquetaOpcion,
      precioHora: tarifa.precioHora,
      totalPagar,
      horaInicio24,
      horaFin24,
      horarioTexto,
      creadaEn: new Date().toISOString(),
    };

    reservas.value = [nuevaReserva, ...reservas.value];
    ultimaReserva.value = nuevaReserva;
    persistirReservasSesion(reservas.value);

    return {
      ok: true,
      reserva: nuevaReserva,
    };
  };

  const eliminarReserva = (id: string): void => {
    reservas.value = reservas.value.filter((item) => item.id !== id);
    if (ultimaReserva.value?.id === id) {
      ultimaReserva.value = reservas.value[0] ?? null;
    }
    persistirReservasSesion(reservas.value);
  };

  return {
    reservas,
    ultimaReserva,
    totalReservas,
    guardarReserva,
    eliminarReserva,
  };
});
