import { z } from 'zod';
import {
  HORA_APERTURA,
  HORA_CIERRE,
  HORA_ULTIMO_INICIO,
  MAX_HORAS,
  MIN_HORAS,
} from '@/data/deportes';
import {
  esHoraDentroDeRango,
  formatearHora12h,
  obtenerFechaHoyISO,
  obtenerMaxHorasPermitidas,
  parsearHora,
} from '@/utils/formato';

const DISCIPLINAS_VALIDAS = ['futbol-sintetico', 'baloncesto', 'voleibol', 'golf'] as const;

/**
 * Esquema Zod para validar solicitudes de reservación de canchas.
 * Admite cualquier identificador de cancha activa (incluyendo canchas nuevas creadas desde Admin)
 * y valida la regla cruzada de horario máximo hasta las 10:00 p. m.
 */
export const reservaSchema = z
  .object({
    nombre: z
      .string({ required_error: 'Ingresa el nombre del responsable.' })
      .trim()
      .min(2, 'Ingresa el nombre del responsable (mínimo 2 caracteres).')
      .max(80, 'El nombre no debe exceder 80 caracteres.'),

    telefono: z
      .string({ required_error: 'Ingresa un teléfono de contacto válido.' })
      .trim()
      .min(1, 'Ingresa un teléfono de contacto.')
      .refine((val) => {
        const digitos = val.replace(/\D/g, '');
        return digitos.length >= 7 && digitos.length <= 15;
      }, 'Ingresa un teléfono de contacto válido (mínimo 7 dígitos).'),

    disciplina: z
      .string({ required_error: 'Selecciona una disciplina deportiva.' })
      .refine(
        (val): val is (typeof DISCIPLINAS_VALIDAS)[number] =>
          (DISCIPLINAS_VALIDAS as readonly string[]).includes(val),
        'Selecciona una disciplina deportiva.',
      ),

    cancha: z
      .string({ required_error: 'Selecciona una cancha o área.' })
      .trim()
      .min(1, 'Selecciona una cancha o área.'),

    fecha: z
      .string({ required_error: 'Selecciona la fecha de la reserva.' })
      .min(1, 'Selecciona la fecha de la reserva.')
      .refine(
        (val) => /^\d{4}-\d{2}-\d{2}$/.test(val) && val >= obtenerFechaHoyISO(),
        'Selecciona una fecha igual o posterior a hoy.',
      ),

    hora: z
      .string({ required_error: 'Selecciona la hora de inicio.' })
      .min(1, 'Selecciona la hora de inicio.')
      .refine(
        (val) => esHoraDentroDeRango(parsearHora(val), HORA_APERTURA, HORA_ULTIMO_INICIO),
        'Solo se permiten horarios dentro del rango de 7:00 a. m. a 10:00 p. m. (último inicio: 9:00 p. m.).',
      ),

    horas: z.coerce
      .number({
        required_error: 'Selecciona la cantidad de horas.',
        invalid_type_error: 'Elige una duración válida entre 1 y 4 horas.',
      })
      .int('La cantidad de horas debe ser un número entero.')
      .min(MIN_HORAS, 'La reserva mínima es de 1 hora.')
      .max(
        MAX_HORAS,
        'La reserva no puede exceder el límite de 4 horas (elige entre 1 y 4 horas).',
      ),
  })
  .superRefine((datos, ctx) => {
    const horaInicio = parsearHora(datos.hora);
    if (!esHoraDentroDeRango(horaInicio, HORA_APERTURA, HORA_ULTIMO_INICIO)) {
      return;
    }

    if (
      Number.isInteger(datos.horas) &&
      datos.horas >= MIN_HORAS &&
      datos.horas <= MAX_HORAS &&
      horaInicio.totalMinutos + datos.horas * 60 > HORA_CIERRE * 60
    ) {
      const maxDisponible = obtenerMaxHorasPermitidas(horaInicio);
      const horaFinTexto = formatearHora12h(horaInicio.horas + datos.horas);
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['horas'],
        message: `No puedes exceder la hora máxima permitida (10:00 p. m.): tu reserva terminaría a las ${horaFinTexto}. Para iniciar a las ${formatearHora12h(horaInicio.horas)}, elige máximo ${maxDisponible} ${maxDisponible === 1 ? 'hora' : 'horas'}.`,
      });
    }
  });

export type ReservaSchemaInput = z.input<typeof reservaSchema>;
export type ReservaSchemaOutput = z.output<typeof reservaSchema>;
