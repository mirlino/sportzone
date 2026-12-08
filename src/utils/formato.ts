import { HORA_CIERRE, MAX_HORAS, MIN_HORAS } from '@/data/deportes';
import type { HoraParseada } from '@/types/sportzone';

export const formatearMoneda = (monto: number): string =>
  `RD$${Math.round(monto).toLocaleString('en-US')}`;

export const parsearHora = (valor: string | undefined | null): HoraParseada | null => {
  const coincidencia = /^(\d{2}):(\d{2})$/.exec(String(valor ?? '').trim());
  if (!coincidencia) return null;

  const horas = Number(coincidencia[1]);
  const minutos = Number(coincidencia[2]);
  if (horas < 0 || horas > 23 || minutos < 0 || minutos > 59) return null;

  return {
    horas,
    minutos,
    totalMinutos: horas * 60 + minutos,
  };
};

export const formatearHora12h = (hora24: number): string => {
  const horaNormalizada = ((hora24 % 24) + 24) % 24;
  const periodo = horaNormalizada >= 12 ? 'p. m.' : 'a. m.';
  const hora12 = horaNormalizada % 12 === 0 ? 12 : horaNormalizada % 12;
  return `${hora12}:00 ${periodo}`;
};

export const obtenerMaxHorasPermitidas = (horaInicio: HoraParseada | null): number => {
  if (!horaInicio) return MAX_HORAS;
  const disponiblesHastaCierre = Math.floor((HORA_CIERRE * 60 - horaInicio.totalMinutos) / 60);
  return Math.max(0, Math.min(MAX_HORAS, disponiblesHastaCierre));
};

export const esHoraDentroDeRango = (
  horaInicio: HoraParseada | null,
  apertura: number,
  ultimoInicio: number,
): horaInicio is HoraParseada =>
  Boolean(
    horaInicio &&
      horaInicio.minutos === 0 &&
      horaInicio.horas >= apertura &&
      horaInicio.horas <= ultimoInicio,
  );

export const esDuracionValida = (horas: number): boolean =>
  Number.isInteger(horas) && horas >= MIN_HORAS && horas <= MAX_HORAS;

export const obtenerFechaHoyISO = (): string => {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
};

export const normalizarTexto = (texto: string): string =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
