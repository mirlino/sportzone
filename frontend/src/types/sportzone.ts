export type DisciplinaId = 'futbol-sintetico' | 'baloncesto' | 'voleibol' | 'golf';

export type CanchaId = 'futbol-5' | 'futbol-7' | 'baloncesto' | 'voleibol' | 'golf';

export type CategoriaGaleria =
  | 'todas'
  | 'futbol'
  | 'baloncesto'
  | 'voleibol'
  | 'golf'
  | 'instalaciones';

export type IconoAmenidad = 'sun' | 'car' | 'coffee' | 'shower' | 'ball';

export interface DisciplinaCatalogo {
  id: DisciplinaId;
  nombre: string;
  imagen: string;
  alt: string;
  tarifas: string[];
}

export interface OpcionDisciplina {
  id: DisciplinaId;
  nombre: string;
}

export interface TarifaCancha {
  id: CanchaId;
  disciplinaId: DisciplinaId;
  nombre: string;
  precioHora: number;
  etiquetaOpcion: string;
}

export interface OpcionHorario {
  valor: string;
  hora24: number;
  etiqueta: string;
}

export interface AmenidadItem {
  id: string;
  texto: string;
  icono: IconoAmenidad;
}

export interface ImagenGaleria {
  id: string;
  titulo: string;
  disciplina: string;
  categoria: Exclude<CategoriaGaleria, 'todas'>;
  descripcion: string;
  src: string;
  alt: string;
  etiquetas: string[];
}

export interface FiltroCategoriaGaleria {
  id: CategoriaGaleria;
  etiqueta: string;
}

export interface HoraParseada {
  horas: number;
  minutos: number;
  totalMinutos: number;
}

export interface ReservaFormValues {
  nombre: string;
  telefono: string;
  disciplina: DisciplinaId;
  cancha: CanchaId;
  fecha: string;
  hora: string;
  horas: number;
}

export interface ReservaRegistrada extends ReservaFormValues {
  id: string;
  disciplinaNombre: string;
  canchaNombre: string;
  precioHora: number;
  totalPagar: number;
  horaInicio24: number;
  horaFin24: number;
  horarioTexto: string;
  creadaEn: string;
}

export type ResultadoGuardadoReserva =
  | { ok: true; reserva: ReservaRegistrada }
  | { ok: false; error: string };
