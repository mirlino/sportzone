import { z } from 'zod';

/**
 * Esquema Zod condicional para el modal simulado de Pasarela de Pago.
 * Valida datos de tarjeta (16 dígitos, vencimiento `MM/AA`, `CVV`) o comprobante de transferencia.
 */
export const pagoPasarelaSchema = z
  .object({
    metodo: z.enum(['tarjeta', 'transferencia'], {
      required_error: 'Selecciona un método de pago.',
    }),
    titular: z
      .string({ required_error: 'Ingresa el nombre del titular.' })
      .trim()
      .min(3, 'Ingresa el nombre completo del titular.'),
    numeroTarjeta: z.string().optional(),
    vencimiento: z.string().optional(),
    cvv: z.string().optional(),
    numeroReferenciaBanco: z.string().optional(),
  })
  .superRefine((datos, ctx) => {
    if (datos.metodo === 'tarjeta') {
      const digitos = (datos.numeroTarjeta ?? '').replace(/\D/g, '');
      if (digitos.length !== 16) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['numeroTarjeta'],
          message: 'Ingresa los 16 dígitos de la tarjeta.',
        });
      }

      const expMatch = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec((datos.vencimiento ?? '').trim());
      if (!expMatch) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['vencimiento'],
          message: 'Usa el formato MM/AA (ej. 08/29).',
        });
      }

      if (!/^\d{3,4}$/.test((datos.cvv ?? '').trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cvv'],
          message: 'CVV de 3 o 4 dígitos.',
        });
      }
    } else {
      const ref = (datos.numeroReferenciaBanco ?? '').trim();
      if (ref.length < 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['numeroReferenciaBanco'],
          message: 'Ingresa el número de comprobante o referencia (mínimo 4 caracteres).',
        });
      }
    }
  });
