import baloncestoImg from '@/assets/images/baloncesto.jpg';
import futbolImg from '@/assets/images/futbol-sintetico.jpg';
import golfImg from '@/assets/images/golf.jpg';
import heroImg from '@/assets/images/hero-sportzone.jpg';
import voleibolImg from '@/assets/images/voleibol.jpg';
import type {
  AmenidadItem,
  CanchaId,
  DisciplinaCatalogo,
  OpcionDisciplina,
  OpcionHorario,
  TarifaCancha,
} from '@/types/sportzone';

export const HORA_APERTURA = 7; // 7:00 a. m.
export const HORA_ULTIMO_INICIO = 21; // 9:00 p. m.
export const HORA_CIERRE = 22; // 10:00 p. m. (hora máxima permitida)
export const MIN_HORAS = 1;
export const MAX_HORAS = 4;

export const HERO_INFO = {
  titulo: 'Tu próximo partido empieza aquí',
  subtitulo: 'Cuatro disciplinas. Un solo lugar en Santo Domingo Este.',
  ctaTexto: 'Reservar cancha',
  imagen: heroImg,
  alt: 'Canchas de fútbol sintético del complejo SportZone iluminadas al anochecer con torres LED',
  respaldoTitulo: 'SportZone · Santo Domingo Este',
  respaldoSubtitulo: 'Instalaciones multideportivas con iluminación LED',
} as const;

export const DISCIPLINAS_OPCIONES: OpcionDisciplina[] = [
  { id: 'futbol-sintetico', nombre: 'Fútbol Sintético' },
  { id: 'baloncesto', nombre: 'Baloncesto' },
  { id: 'voleibol', nombre: 'Voleibol' },
  { id: 'golf', nombre: 'Golf' },
];

export const TARIFAS_CANCHA: TarifaCancha[] = [
  {
    id: 'futbol-5',
    disciplinaId: 'futbol-sintetico',
    nombre: 'Fútbol 5',
    precioHora: 2000,
    etiquetaOpcion: 'Fútbol 5 — RD$2,000/h',
  },
  {
    id: 'futbol-7',
    disciplinaId: 'futbol-sintetico',
    nombre: 'Fútbol 7',
    precioHora: 3200,
    etiquetaOpcion: 'Fútbol 7 — RD$3,200/h',
  },
  {
    id: 'baloncesto',
    disciplinaId: 'baloncesto',
    nombre: 'Baloncesto',
    precioHora: 1800,
    etiquetaOpcion: 'Baloncesto — RD$1,800/h',
  },
  {
    id: 'voleibol',
    disciplinaId: 'voleibol',
    nombre: 'Voleibol',
    precioHora: 1500,
    etiquetaOpcion: 'Voleibol — RD$1,500/h',
  },
  {
    id: 'golf',
    disciplinaId: 'golf',
    nombre: 'Golf',
    precioHora: 1200,
    etiquetaOpcion: 'Golf — RD$1,200/h',
  },
];

export const MAPA_TARIFAS_CANCHA: Record<CanchaId, TarifaCancha> = Object.fromEntries(
  TARIFAS_CANCHA.map((item) => [item.id, item]),
) as Record<CanchaId, TarifaCancha>;

export const DISCIPLINAS_CATALOGO: DisciplinaCatalogo[] = [
  {
    id: 'futbol-sintetico',
    nombre: 'Fútbol sintético',
    imagen: futbolImg,
    alt: 'Balón de fútbol sobre grama sintética verde frente a portería',
    tarifas: ['Fútbol 5 · RD$2,000/h', 'Fútbol 7 · RD$3,200/h'],
  },
  {
    id: 'baloncesto',
    nombre: 'Baloncesto',
    imagen: baloncestoImg,
    alt: 'Balón de baloncesto sobre cancha reglamentaria con aro y tablero de cristal',
    tarifas: ['RD$1,800/h'],
  },
  {
    id: 'voleibol',
    nombre: 'Voleibol',
    imagen: voleibolImg,
    alt: 'Balón de voleibol azul y amarillo junto a la malla en cancha',
    tarifas: ['RD$1,500/h'],
  },
  {
    id: 'golf',
    nombre: 'Golf',
    imagen: golfImg,
    alt: 'Pelota blanca de golf sobre tee en césped verde del área de práctica',
    tarifas: ['RD$1,200/h'],
  },
];

export const HORARIOS_INICIO: OpcionHorario[] = Array.from(
  { length: HORA_ULTIMO_INICIO - HORA_APERTURA + 1 },
  (_, index) => {
    const hora24 = HORA_APERTURA + index;
    const valor = `${String(hora24).padStart(2, '0')}:00`;
    const periodo = hora24 >= 12 ? 'p. m.' : 'a. m.';
    const hora12 = hora24 % 12 === 0 ? 12 : hora24 % 12;
    return {
      valor,
      hora24,
      etiqueta: `${hora12}:00 ${periodo}`,
    };
  },
);

export const OPCIONES_HORAS = [1, 2, 3, 4] as const;

export const AMENIDADES: AmenidadItem[] = [
  { id: 'led', texto: 'Iluminación LED', icono: 'sun' },
  { id: 'parqueo', texto: 'Parqueo vigilado', icono: 'car' },
  { id: 'cafeteria', texto: 'Cafetería e hidratación', icono: 'coffee' },
  { id: 'vestidores', texto: 'Vestidores y duchas', icono: 'shower' },
  { id: 'equipos', texto: 'Préstamo o alquiler de equipos', icono: 'ball' },
];
