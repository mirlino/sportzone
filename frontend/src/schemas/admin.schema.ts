import { z } from 'zod';
import { reservaSchema } from '@/schemas/reserva.schema';

const DISCIPLINAS_VALIDAS = ['futbol-sintetico', 'baloncesto', 'voleibol', 'golf'] as const;
const ESTADOS_RESERVA = ['Pendiente', 'Confirmada', 'Pagada', 'Cancelada'] as const;
const ROLES_USUARIO = ['admin', 'cliente'] as const;

/**
 * Esquema Zod para crear o editar canchas y sus tarifas horarias en el Dashboard Admin.
 */
export const canchaPrecioSchema = z.object({
  disciplinaId: z
    .string({ required_error: 'Selecciona una disciplina.' })
    .refine(
      (v): v is (typeof DISCIPLINAS_VALIDAS)[number] =>
        (DISCIPLINAS_VALIDAS as readonly string[]).includes(v),
      'Selecciona una disciplina válida.',
    ),
  nombre: z
    .string({ required_error: 'Ingresa el nombre de la cancha.' })
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(60, 'Máximo 60 caracteres.'),
  precioHora: z.coerce
    .number({
      required_error: 'Ingresa la tarifa por hora.',
      invalid_type_error: 'Ingresa un monto numérico válido.',
    })
    .int('Usa montos enteros en RD$.')
    .min(200, 'La tarifa mínima permitida es RD$200/h.')
    .max(50000, 'La tarifa máxima permitida es RD$50,000/h.'),
  activa: z.boolean(),
  descripcion: z
    .string({ required_error: 'Agrega una breve descripción.' })
    .trim()
    .min(5, 'Describe brevemente la cancha (mínimo 5 caracteres).')
    .max(180, 'Máximo 180 caracteres.'),
});

/**
 * Esquema Zod para crear o actualizar usuarios desde el CRUD Administrativo.
 */
export const crearEsquemaUsuarioAdmin = (esEdicion: boolean) =>
  z.object({
    nombre: z
      .string({ required_error: 'Ingresa el nombre completo.' })
      .trim()
      .min(2, 'Mínimo 2 caracteres.')
      .max(80, 'Máximo 80 caracteres.'),
    email: z
      .string({ required_error: 'Ingresa el correo electrónico.' })
      .trim()
      .email('Correo electrónico inválido.'),
    telefono: z
      .string({ required_error: 'Ingresa el teléfono.' })
      .trim()
      .refine((val) => {
        const d = val.replace(/\D/g, '');
        return d.length >= 7 && d.length <= 15;
      }, 'Teléfono inválido (mínimo 7 dígitos).'),
    rol: z
      .string({ required_error: 'Selecciona un rol.' })
      .refine(
        (v): v is (typeof ROLES_USUARIO)[number] =>
          (ROLES_USUARIO as readonly string[]).includes(v),
        'Rol inválido.',
      ),
    activo: z.boolean(),
    password: esEdicion
      ? z
          .string()
          .optional()
          .refine((val) => !val || val.length >= 6, 'Si cambias la clave, usa mínimo 6 caracteres.')
      : z
          .string({ required_error: 'Asigna una contraseña inicial.' })
          .min(6, 'Mínimo 6 caracteres.'),
  });

/**
 * Esquema Zod para creación/edición administrativa de reservaciones (añade selector de estado).
 */
export const reservaAdminSchema = reservaSchema.and(
  z.object({
    estado: z
      .string()
      .refine(
        (v): v is (typeof ESTADOS_RESERVA)[number] =>
          (ESTADOS_RESERVA as readonly string[]).includes(v),
        'Estado inválido.',
      ),
  }),
);
