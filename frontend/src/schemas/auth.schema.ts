import { z } from 'zod';

const validarTelefono = (val: string): boolean => {
  const digitos = val.replace(/\D/g, '');
  return digitos.length >= 7 && digitos.length <= 15;
};

/**
 * Esquema Zod para el formulario de inicio de sesión.
 */
export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Ingresa tu correo electrónico.' })
    .trim()
    .email('Ingresa un correo electrónico válido.'),
  password: z
    .string({ required_error: 'Ingresa tu contraseña.' })
    .min(6, 'La contraseña debe tener al menos 6 caracteres.'),
});

/**
 * Esquema Zod para el registro de nuevos clientes con confirmación de contraseña.
 */
export const registroSchema = z
  .object({
    nombre: z
      .string({ required_error: 'Ingresa tu nombre completo.' })
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(80, 'Máximo 80 caracteres.'),
    email: z
      .string({ required_error: 'Ingresa tu correo electrónico.' })
      .trim()
      .email('Ingresa un correo electrónico válido.'),
    telefono: z
      .string({ required_error: 'Ingresa tu teléfono.' })
      .trim()
      .refine(validarTelefono, 'Ingresa un teléfono válido (mínimo 7 dígitos).'),
    password: z
      .string({ required_error: 'Crea una contraseña.' })
      .min(6, 'La contraseña debe tener al menos 6 caracteres.'),
    confirmarPassword: z.string({ required_error: 'Confirma tu contraseña.' }),
  })
  .refine((data) => data.password === data.confirmarPassword, {
    path: ['confirmarPassword'],
    message: 'Las contraseñas no coinciden.',
  });

/**
 * Esquema Zod para actualización de perfil del usuario en sesión.
 */
export const perfilSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre es obligatorio.' })
    .trim()
    .min(2, 'Ingresa al menos 2 caracteres.')
    .max(80, 'Máximo 80 caracteres.'),
  telefono: z
    .string({ required_error: 'El teléfono es obligatorio.' })
    .trim()
    .refine(validarTelefono, 'Ingresa un teléfono válido (mínimo 7 dígitos).'),
});
