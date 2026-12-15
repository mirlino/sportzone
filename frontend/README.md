# SportZone · Complejo Multideportivo

Aplicación web SPA desarrollada con **Vue 3 + Vue Router + Pinia + TypeScript + TanStack Query + TanStack Table** para **SportZone**, complejo multideportivo ubicado en Santo Domingo Este. Incluye catálogo dinámico de disciplinas y tarifas, galería fotográfica interactiva, sistema de reservaciones en línea, autenticación JWT con Interceptor HTTP, Authentication Guards por rol, panel personal de usuario, Dashboard Administrativo CRUD y pasarela de pago simulada.

**Demo en vivo (Vercel):** [SportZone · Complejo Multideportivo en Santo Domingo Este](https://sportzones.vercel.app/)

---

## Stack tecnológico

- **Vue 3** (`<script setup lang="ts">` / Composition API)
- **TypeScript** (tipado estricto validado con `vue-tsc` y documentado con **TSDoc**)
- **Vue Router 4** (navegación SPA con lazy-loading y **Authentication Guards** por rol)
- **Pinia** (gestión reactiva de sesión de usuario y galería)
- **TanStack Query v5** (`@tanstack/vue-query` para caché reactiva, mutaciones e invalidación cruzada)
- **TanStack Table v9** (`@tanstack/vue-table` para tablas CRUD con búsqueda, ordenamiento y paginación)
- **Axios + Interceptor JWT** (inyección automática `Bearer <token>` y renovación transparente ante `401`)
- **Zod + Vee-Validate** (`@vee-validate/zod` para validación declarativa de formularios y modales)
- **Vue Sonner** (notificaciones toast de éxito, error y estado de sesión)
- **@vueuse/motion** (animaciones declarativas optimizadas con `effectScope` sin fugas de memoria)

---

## Cuentas de demostración precargadas

En la ruta `/login` dispones de acceso en 1 clic o ingreso manual con las siguientes credenciales semilla:

| Rol | Correo electrónico | Contraseña | Secciones habilitadas |
| :--- | :--- | :--- | :--- |
| **Administrador** | `admin@sportzone.do` | `Administrator01!` | `/admin` (CRUD completo) y `/mi-cuenta` |
| **Cliente** | `luis@sportzone.do` | `Cliente123*` | `/mi-cuenta` (gestión y pago de sus reservas) |

---

## Módulos principales

- **Inicio (`/`) y Galería (`/galeria`)**:
  - Catálogo de disciplinas con tarifas sincronizadas en tiempo real desde el CRUD administrativo.
  - Galería interactiva con buscador sin sensibilidad a tildes, chips de categoría y visor `<dialog>` ampliado.
- **Autenticación, JWT Interceptor y Guards (`/login`, `src/guards/`, `src/services/http/`)**:
  - Inicio de sesión y registro de nuevos clientes con emisión de `accessToken` y `refreshToken` firmados en formato JWT.
  - **Interceptor JWT (`jwtInterceptor.ts`)**: adjunta `Authorization: Bearer <token>` en cada solicitud y ejecuta refresh único en cola contra `/api/auth/refresh` ante respuestas `401`.
  - **Authentication Guards (`auth.guard.ts`, `role.guard.ts`, `guest.guard.ts`)**: protegen `/admin` (exclusivo rol `admin`) y `/mi-cuenta` (usuarios autenticados).
- **Módulo de Sesión de Usuario (`/mi-cuenta`)**:
  - Edición de datos de perfil, visualización de expiración y renovación manual de JWT.
  - Tabla **TanStack Table** de **Mis Reservaciones** para crear nuevos turnos, reprogramar pendientes, cancelar o pagar en línea.
- **Dashboard Administrativo (`/admin`)**:
  - KPIs ejecutivos en vivo (Ingresos cobrados `RD$`, por cobrar, reservaciones activas, canchas operativas y usuarios).
  - **CRUD de Reservaciones**: búsqueda, filtro por estado, creación, edición, cobro directo en pasarela y eliminación.
  - **CRUD de Precios y Canchas**: creación, edición de tarifa por hora (`RD$/h`), pausa por mantenimiento y eliminación validada.
  - **CRUD de Usuarios**: alta, edición de rol (`admin` / `cliente`), activación/suspensión y eliminación con protección de cuenta propia.
- **Pasarela de Pago Simulada (`PasarelaPagoModal.vue`)**:
  - Modal accesible con tarjeta bancaria visual, soporte de tarjeta (16 dígitos, `MM/AA`, `CVV`) o transferencia bancaria, simulación de pagos aprobados o rechazados y emisión de comprobante `PAY-XXXXXX` cambiando la reserva a `Pagada`.

---

## Estructura del proyecto

```text
sportzone/
├── index.html                        # Punto de entrada SPA (#app)
├── vercel.json                       # Rewrites SPA para Vercel
└── src/
    ├── main.ts                       # Bootstrap (Pinia + VueQuery + Router + JWT Interceptor)
    ├── App.vue                       # Layout raíz + Vue Sonner <Toaster />
    ├── interfaces/                   # Contratos TypeScript con TSDoc (api, auth, cancha, reserva, usuario, pago)
    ├── mocks/                        # APIs simuladas separadas (db, jwt, auth, reservas, precios, usuarios, pagos, mockAdapter)
    ├── services/                     # Servicios HTTP con TSDoc + http/ (apiClient, jwtInterceptor, tokenStorage)
    ├── guards/                       # Authentication Guards (auth.guard, role.guard, guest.guard, index)
    ├── queries/                      # Hooks de TanStack Query (queryKeys, canchas, reservas, usuarios, pagos)
    ├── schemas/                      # Esquemas Zod (auth, reserva, admin, pago)
    ├── stores/                       # Pinia Stores (useAuthStore, useGaleriaStore)
    ├── components/
    │   ├── ui/                       # DataTable.vue + tableFeatures.ts (TanStack Table v9)
    │   ├── pagos/                    # PasarelaPagoModal.vue
    │   ├── admin/                    # Tabs CRUD y modales (Reservas, Precios, Usuarios)
    │   ├── layout/                   # AppHeader.vue, AppFooter.vue
    │   ├── inicio/                   # HeroSection, DisciplinaCard, AmenidadesList
    │   ├── galeria/                  # GaleriaFiltros, GaleriaCard, GaleriaLightbox
    │   └── reserva/                  # ResumenCosto, ReservaConfirmacion
    └── views/                        # InicioView, GaleriaView, ReservaView, LoginView, MiCuentaView, AdminDashboardView
```

---

## Instalación y comandos

```bash
pnpm install
pnpm dev          # Servidor de desarrollo en http://localhost:3000
pnpm type-check   # Verificación estricta TypeScript + Vue (vue-tsc --noEmit)
pnpm build        # Compilación optimizada de producción
```
