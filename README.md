# SportZone · Complejo Multideportivo

Aplicación web SPA desarrollada con **Vue 3 + Vue Router + Pinia + TypeScript** para **SportZone**, complejo multideportivo ubicado en Santo Domingo Este. Permite consultar el catálogo de disciplinas deportivas, sus tarifas por hora, explorar la galería fotográfica interactiva y realizar solicitudes de reserva de cancha en línea con validación reactiva y notificaciones en tiempo real.

**Demo en vivo (Vercel):** [SportZone · Complejo Multideportivo en Santo Domingo Este](https://sportzones.vercel.app/)

---

## Stack tecnológico

- **Vue 3** (`<script setup lang="ts">` / Composition API)
- **TypeScript** (tipado estricto validado con `vue-tsc`)
- **Vue Router 4** (navegación SPA con lazy-loading de vistas y retrocompatibilidad con rutas `.html`)
- **Pinia** (gestión de estado reactiva para galería/lightbox y reservas con detección de conflictos)
- **Zod + Vee-Validate** (`@vee-validate/zod` para validación declarativa y reglas cruzadas de negocio)
- **Vue Sonner** (notificaciones toast de éxito, fallo de validación y conflicto de horario)
- **@vueuse/motion** (animaciones declarativas `v-motion` de entrada, scroll reveal e interacciones)
- **Lucide Vue Next** (iconografía vectorial ligera)
- **Vite 6** (empaquetado rápido y code-splitting automático)

---

## Características principales

- **Vista de Inicio (`/`)**:
  - **Bloque Hero a ancho completo**: presentación principal con corte diagonal en verde esmeralda, imagen de las instalaciones iluminadas y CTA hacia `/reservar`.
  - **Catálogo de disciplinas (`DisciplinaCard.vue`)**: cuadrícula `2 × 2` con tarjetas horizontales, divisor diagonal, fotografías por deporte, tarifas por hora y transiciones suaves en `:hover`.
  - **Amenidades del complejo (`AmenidadesList.vue`)**: listado visual con iconografía vectorial.
- **Vista de Galería (`/galeria`)**:
  - **Catálogo tipado de 12 fotografías**: partidos e instalaciones de fútbol 5 y 7, baloncesto, voleibol indoor y de arena, driving range y mini-golf.
  - **Buscador en tiempo real + chips por categoría (`useGaleriaStore`)**: búsqueda insensible a tildes y mayúsculas con contador accesible (`aria-live="polite"`).
  - **Visor ampliado / Lightbox (`GaleriaLightbox.vue`)**: elemento `<dialog>` nativo con navegación anterior/siguiente, soporte de teclado (`←`, `→`, `Esc`) y restauración de foco.
- **Vista de Reservas (`/reservar`)**:
  - **Validación con Zod + Vee-Validate (`reserva.schema.ts`)**: campos obligatorios, teléfono mínimo 7 dígitos, horario restringido de **7:00 a. m. a 10:00 p. m.** (último inicio `9:00 p. m.`), límite de **1 a 4 horas** por solicitud y regla cruzada para impedir que `horaInicio + horas` supere las `10:00 p. m.`.
  - **Cálculo automático de costo (`ResumenCosto.vue`)**: multiplica `tarifa por hora × horas disponibles` en tiempo real y alerta `No disponible` si se excede el horario de cierre.
  - **Notificaciones con Vue Sonner + estado en Pinia (`useReservasStore`)**: notifica con `toast.success` al guardar una reserva válida y con `toast.error` ante errores de validación o conflictos de horario solapado en la misma cancha y fecha. Incluye botones de ejemplo rápido para probar ambos casos (éxito y fallo).
- **Diseño responsive para escritorio, tableta y celular**:
  - Encabezado con menú hamburguesa colapsable accesible en pantallas móviles (`< 768px`), controles táctiles (`>= 44px`) y adaptación fluida hasta celulares estrechos (`<= 420px`) sin desbordamiento horizontal.

---

## Disciplinas y tarifas

| Disciplina | Modalidad / Cancha | Tarifa por hora |
| :--- | :--- | :--- |
| **Fútbol sintético** | Fútbol 5 | RD$2,000/h |
| **Fútbol sintético** | Fútbol 7 | RD$3,200/h |
| **Baloncesto** | Cancha reglamentaria | RD$1,800/h |
| **Voleibol** | Indoor y arena | RD$1,500/h |
| **Golf** | Driving range y mini-golf | RD$1,200/h |

---

## Estructura del proyecto

```text
sportzone/
├── index.html                        # Punto de entrada SPA (#app)
├── vercel.json                       # Rewrites SPA para despliegue en Vercel
├── vite.config.ts                    # Configuración de Vite + Vue 3
├── tsconfig.json                     # Configuración estricta de TypeScript
├── public/
│   └── assets/
│       ├── sportzone-logo.svg        # Logotipo oficial de SportZone
│       └── SportZone_Icono.svg       # Isotipo / favicon
└── src/
    ├── main.ts                       # Bootstrap (Vue + Pinia + Router)
    ├── App.vue                       # Layout raíz + Vue Sonner <Toaster />
    ├── assets/
    │   ├── styles/main.css           # Sistema visual SportZone + responsive móvil
    │   └── images/                   # Fotografías de instalaciones y partidos
    ├── types/sportzone.ts            # Interfaces y tipos TypeScript
    ├── data/
    │   ├── deportes.ts               # Fuente única: disciplinas, tarifas, horarios y amenidades
    │   └── galeria.ts                # Catálogo tipado de las 12 fotografías
    ├── utils/formato.ts              # Utilidades puras de moneda, horas, fechas y texto
    ├── schemas/reserva.schema.ts     # Esquema de validación Zod
    ├── stores/
    │   ├── useGaleriaStore.ts        # Store Pinia de búsqueda, filtros y lightbox
    │   └── useReservasStore.ts       # Store Pinia de reservas y validación de conflictos
    ├── router/index.ts               # Rutas SPA y redirecciones retrocompatibles
    ├── components/
    │   ├── layout/                   # AppHeader.vue, AppFooter.vue
    │   ├── inicio/                   # HeroSection.vue, DisciplinaCard.vue, AmenidadesList.vue
    │   ├── galeria/                  # GaleriaFiltros.vue, GaleriaCard.vue, GaleriaLightbox.vue
    │   └── reserva/                  # ResumenCosto.vue, ReservaConfirmacion.vue
    └── views/
        ├── InicioView.vue            # Ruta '/'
        ├── GaleriaView.vue           # Ruta '/galeria'
        └── ReservaView.vue           # Ruta '/reservar'
```

---

## Requisitos e instalación

- **Node.js** `>= 18`
- **pnpm** (recomendado) o **npm**

1. **Instalar dependencias**:
   ```bash
   pnpm install
   ```

2. **Iniciar el servidor de desarrollo**:
   ```bash
   pnpm dev
   ```
   Disponible en `http://localhost:3000`.

3. **Verificar tipos TypeScript y compilar para producción**:
   ```bash
   pnpm type-check
   pnpm build
   ```
