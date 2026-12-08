import baloncestoImg from '@/assets/images/baloncesto.jpg';
import futbolImg from '@/assets/images/futbol-sintetico.jpg';
import miniGolfImg from '@/assets/images/galeria/mini-golf-complejo.jpg';
import partidoBaloncestoImg from '@/assets/images/galeria/partido-baloncesto.jpg';
import partidoFutbol5Img from '@/assets/images/galeria/partido-futbol-5.jpg';
import partidoFutbol7Img from '@/assets/images/galeria/partido-futbol-7.jpg';
import partidoVoleibolImg from '@/assets/images/galeria/partido-voleibol.jpg';
import practicaGolfImg from '@/assets/images/galeria/practica-golf.jpg';
import torneoBaloncestoImg from '@/assets/images/galeria/torneo-baloncesto.jpg';
import voleibolArenaImg from '@/assets/images/galeria/voleibol-arena.jpg';
import golfImg from '@/assets/images/golf.jpg';
import heroImg from '@/assets/images/hero-sportzone.jpg';
import type { FiltroCategoriaGaleria, ImagenGaleria } from '@/types/sportzone';

export const CATEGORIAS_GALERIA: FiltroCategoriaGaleria[] = [
  { id: 'todas', etiqueta: 'Todos' },
  { id: 'futbol', etiqueta: 'Fútbol' },
  { id: 'baloncesto', etiqueta: 'Baloncesto' },
  { id: 'voleibol', etiqueta: 'Voleibol' },
  { id: 'golf', etiqueta: 'Golf' },
  { id: 'instalaciones', etiqueta: 'Instalaciones' },
];

export const IMAGENES_GALERIA: ImagenGaleria[] = [
  {
    id: 'partido-futbol-5',
    titulo: 'Partido nocturno de Fútbol 5',
    disciplina: 'Fútbol',
    categoria: 'futbol',
    descripcion: 'Encuentro nocturno en grama sintética FIFA Quality bajo nuestras torres LED.',
    src: partidoFutbol5Img,
    alt: 'Jugadores disputando un partido nocturno de fútbol 5 en grama sintética bajo torres LED',
    etiquetas: ['futbol', 'futbol 5', 'partido', 'noche', 'led', 'grama sintetica', 'cancha'],
  },
  {
    id: 'partido-futbol-7',
    titulo: 'Acción en cancha de Fútbol 7',
    disciplina: 'Fútbol',
    categoria: 'futbol',
    descripcion: 'Partido amistoso de fútbol 7 a plena luz del día en el complejo SportZone.',
    src: partidoFutbol7Img,
    alt: 'Partido de fútbol 7 en cancha sintética moderna frente a la portería',
    etiquetas: ['futbol', 'futbol 7', 'partido', 'dia', 'torneo', 'grama', 'porteria'],
  },
  {
    id: 'partido-baloncesto',
    titulo: 'Jugada hacia el aro en Baloncesto',
    disciplina: 'Baloncesto',
    categoria: 'baloncesto',
    descripcion:
      'Partido competitivo en cancha reglamentaria con tableros de cristal y marcación oficial.',
    src: partidoBaloncestoImg,
    alt: 'Jugadores en plena acción de bandeja hacia el aro durante un partido de baloncesto',
    etiquetas: ['baloncesto', 'basket', 'partido', 'aro', 'tablero', 'cancha', 'tarde'],
  },
  {
    id: 'torneo-baloncesto',
    titulo: 'Torneo nocturno de Baloncesto',
    disciplina: 'Baloncesto',
    categoria: 'baloncesto',
    descripcion:
      'Disputa por el rebote durante jornada nocturna con iluminación LED de alto rendimiento.',
    src: torneoBaloncestoImg,
    alt: 'Jugadores saltando por el rebote bajo el aro en un torneo nocturno de baloncesto',
    etiquetas: ['baloncesto', 'basket', 'torneo', 'partido', 'rebote', 'noche', 'led'],
  },
  {
    id: 'partido-voleibol',
    titulo: 'Remate en Voleibol indoor',
    disciplina: 'Voleibol',
    categoria: 'voleibol',
    descripcion:
      'Jugada de ataque y bloqueo sobre la red en nuestra cancha reglamentaria de voleibol.',
    src: partidoVoleibolImg,
    alt: 'Jugador saltando para rematar el balón de voleibol frente al bloqueo sobre la red',
    etiquetas: ['voleibol', 'voley', 'indoor', 'partido', 'remate', 'red', 'malla'],
  },
  {
    id: 'voleibol-arena',
    titulo: 'Partido de Voleibol de arena',
    disciplina: 'Voleibol',
    categoria: 'voleibol',
    descripcion: 'Encuentro al atardecer en la cancha de arena, ideal para jugar con amigos.',
    src: voleibolArenaImg,
    alt: 'Partido de voleibol en cancha de arena al atardecer con jugadores defendiendo el balón',
    etiquetas: ['voleibol', 'arena', 'playa', 'partido', 'atardecer', 'red'],
  },
  {
    id: 'practica-golf',
    titulo: 'Sesión de Driving Range en Golf',
    disciplina: 'Golf',
    categoria: 'golf',
    descripcion: 'Práctica de swing y precisión en nuestra zona abierta de golf sobre césped cuidado.',
    src: practicaGolfImg,
    alt: 'Golfista ejecutando un swing en el área de driving range sobre césped verde',
    etiquetas: ['golf', 'driving range', 'swing', 'practica', 'cesped', 'campo'],
  },
  {
    id: 'mini-golf-complejo',
    titulo: 'Partida en el circuito de Mini-Golf',
    disciplina: 'Golf',
    categoria: 'golf',
    descripcion: 'Área recreativa de mini-golf diseñada para grupos, familias y encuentros casuales.',
    src: miniGolfImg,
    alt: 'Grupo de amigos disfrutando una partida en el circuito moderno de mini-golf de SportZone',
    etiquetas: ['golf', 'mini-golf', 'minigolf', 'partida', 'familia', 'recreativo', 'putting'],
  },
  {
    id: 'instalaciones-nocturnas',
    titulo: 'Complejo SportZone iluminado al anochecer',
    disciplina: 'Instalaciones',
    categoria: 'instalaciones',
    descripcion:
      'Vista panorámica de nuestras canchas en Santo Domingo Este con torres LED encendidas.',
    src: heroImg,
    alt: 'Canchas de fútbol sintético del complejo SportZone iluminadas al anochecer con torres LED',
    etiquetas: ['instalaciones', 'complejo', 'noche', 'led', 'canchas', 'santo domingo este', 'futbol'],
  },
  {
    id: 'detalle-futbol',
    titulo: 'Césped sintético listo para el saque',
    disciplina: 'Fútbol',
    categoria: 'futbol',
    descripcion:
      'Superficie de grama sintética cuidada diariamente para partidos de Fútbol 5 y Fútbol 7.',
    src: futbolImg,
    alt: 'Balón de fútbol sobre grama sintética verde frente a la portería',
    etiquetas: ['futbol', 'balon', 'grama', 'sintetico', 'porteria', 'cancha'],
  },
  {
    id: 'detalle-baloncesto',
    titulo: 'Cancha reglamentaria de Baloncesto',
    disciplina: 'Baloncesto',
    categoria: 'baloncesto',
    descripcion:
      'Superficie antideslizante, pintura oficial y aros profesionales para tu próximo juego.',
    src: baloncestoImg,
    alt: 'Balón de baloncesto sobre cancha reglamentaria con aro y tablero de cristal',
    etiquetas: ['baloncesto', 'cancha', 'balon', 'tablero', 'aro', 'instalaciones'],
  },
  {
    id: 'detalle-golf',
    titulo: 'Área de salida de Golf',
    disciplina: 'Golf',
    categoria: 'golf',
    descripcion: 'Espacio tranquilo y equipado para perfeccionar tu golpeo desde el tee.',
    src: golfImg,
    alt: 'Pelota blanca de golf sobre tee en césped verde del área de práctica',
    etiquetas: ['golf', 'pelota', 'tee', 'cesped', 'practica', 'driving range'],
  },
];
