/**
 * Fábrica centralizada de claves de caché para TanStack Query.
 * Garantiza invalidaciones predecibles y sin colisiones entre módulos.
 */
export const queryKeys = {
  canchas: {
    all: ['canchas'] as const,
  },
  reservas: {
    all: ['reservas'] as const,
    adminList: () => ['reservas', 'admin'] as const,
    mias: (usuarioId?: string | null) => ['reservas', 'mias', usuarioId ?? 'anon'] as const,
  },
  usuarios: {
    all: ['usuarios'] as const,
  },
  pagos: {
    all: ['pagos'] as const,
  },
};
