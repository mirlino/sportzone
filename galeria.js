/**
 * SportZone · Lógica independiente de la Galería de Imágenes (galeria.js)
 * Gestiona el catálogo de fotografías, buscador en tiempo real, filtros por
 * disciplina y el visor ampliado (lightbox) con <dialog> nativo.
 */

const IMAGENES_GALERIA = [
  {
    id: 'partido-futbol-5',
    titulo: 'Partido nocturno de Fútbol 5',
    disciplina: 'Fútbol',
    categoria: 'futbol',
    descripcion: 'Encuentro nocturno en grama sintética FIFA Quality bajo nuestras torres LED.',
    src: '/src/assets/images/galeria/partido-futbol-5.jpg',
    alt: 'Jugadores disputando un partido nocturno de fútbol 5 en grama sintética bajo torres LED',
    etiquetas: ['futbol', 'futbol 5', 'partido', 'noche', 'led', 'grama sintetica', 'cancha'],
  },
  {
    id: 'partido-futbol-7',
    titulo: 'Acción en cancha de Fútbol 7',
    disciplina: 'Fútbol',
    categoria: 'futbol',
    descripcion: 'Partido amistoso de fútbol 7 a plena luz del día en el complejo SportZone.',
    src: '/src/assets/images/galeria/partido-futbol-7.jpg',
    alt: 'Partido de fútbol 7 en cancha sintética moderna frente a la portería',
    etiquetas: ['futbol', 'futbol 7', 'partido', 'dia', 'torneo', 'grama', 'porteria'],
  },
  {
    id: 'partido-baloncesto',
    titulo: 'Jugada hacia el aro en Baloncesto',
    disciplina: 'Baloncesto',
    categoria: 'baloncesto',
    descripcion: 'Partido competitivo en cancha reglamentaria con tableros de cristal y marcación oficial.',
    src: '/src/assets/images/galeria/partido-baloncesto.jpg',
    alt: 'Jugadores en plena acción de bandeja hacia el aro durante un partido de baloncesto',
    etiquetas: ['baloncesto', 'basket', 'partido', 'aro', 'tablero', 'cancha', 'tarde'],
  },
  {
    id: 'torneo-baloncesto',
    titulo: 'Torneo nocturno de Baloncesto',
    disciplina: 'Baloncesto',
    categoria: 'baloncesto',
    descripcion: 'Disputa por el rebote durante jornada nocturna con iluminación LED de alto rendimiento.',
    src: '/src/assets/images/galeria/torneo-baloncesto.jpg',
    alt: 'Jugadores saltando por el rebote bajo el aro en un torneo nocturno de baloncesto',
    etiquetas: ['baloncesto', 'basket', 'torneo', 'partido', 'rebote', 'noche', 'led'],
  },
  {
    id: 'partido-voleibol',
    titulo: 'Remate en Voleibol indoor',
    disciplina: 'Voleibol',
    categoria: 'voleibol',
    descripcion: 'Jugada de ataque y bloqueo sobre la red en nuestra cancha reglamentaria de voleibol.',
    src: '/src/assets/images/galeria/partido-voleibol.jpg',
    alt: 'Jugador saltando para rematar el balón de voleibol frente al bloqueo sobre la red',
    etiquetas: ['voleibol', 'voley', 'indoor', 'partido', 'remate', 'red', 'malla'],
  },
  {
    id: 'voleibol-arena',
    titulo: 'Partido de Voleibol de arena',
    disciplina: 'Voleibol',
    categoria: 'voleibol',
    descripcion: 'Encuentro al atardecer en la cancha de arena, ideal para jugar con amigos.',
    src: '/src/assets/images/galeria/voleibol-arena.jpg',
    alt: 'Partido de voleibol en cancha de arena al atardecer con jugadores defendiendo el balón',
    etiquetas: ['voleibol', 'arena', 'playa', 'partido', 'atardecer', 'red'],
  },
  {
    id: 'practica-golf',
    titulo: 'Sesión de Driving Range en Golf',
    disciplina: 'Golf',
    categoria: 'golf',
    descripcion: 'Práctica de swing y precisión en nuestra zona abierta de golf sobre césped cuidado.',
    src: '/src/assets/images/galeria/practica-golf.jpg',
    alt: 'Golfista ejecutando un swing en el área de driving range sobre césped verde',
    etiquetas: ['golf', 'driving range', 'swing', 'practica', 'cesped', 'campo'],
  },
  {
    id: 'mini-golf-complejo',
    titulo: 'Partida en el circuito de Mini-Golf',
    disciplina: 'Golf',
    categoria: 'golf',
    descripcion: 'Área recreativa de mini-golf diseñada para grupos, familias y encuentros casuales.',
    src: '/src/assets/images/galeria/mini-golf-complejo.jpg',
    alt: 'Grupo de amigos disfrutando una partida en el circuito moderno de mini-golf de SportZone',
    etiquetas: ['golf', 'mini-golf', 'minigolf', 'partida', 'familia', 'recreativo', 'putting'],
  },
  {
    id: 'instalaciones-nocturnas',
    titulo: 'Complejo SportZone iluminado al anochecer',
    disciplina: 'Instalaciones',
    categoria: 'instalaciones',
    descripcion: 'Vista panorámica de nuestras canchas en Santo Domingo Este con torres LED encendidas.',
    src: '/src/assets/images/hero-sportzone.jpg',
    alt: 'Canchas de fútbol sintético del complejo SportZone iluminadas al anochecer con torres LED',
    etiquetas: ['instalaciones', 'complejo', 'noche', 'led', 'canchas', 'santo domingo este', 'futbol'],
  },
  {
    id: 'detalle-futbol',
    titulo: 'Césped sintético listo para el saque',
    disciplina: 'Fútbol',
    categoria: 'futbol',
    descripcion: 'Superficie de grama sintética cuidada diariamente para partidos de Fútbol 5 y Fútbol 7.',
    src: '/src/assets/images/futbol-sintetico.jpg',
    alt: 'Balón de fútbol sobre grama sintética verde frente a la portería',
    etiquetas: ['futbol', 'balon', 'grama', 'sintetico', 'porteria', 'cancha'],
  },
  {
    id: 'detalle-baloncesto',
    titulo: 'Cancha reglamentaria de Baloncesto',
    disciplina: 'Baloncesto',
    categoria: 'baloncesto',
    descripcion: 'Superficie antideslizante, pintura oficial y aros profesionales para tu próximo juego.',
    src: '/src/assets/images/baloncesto.jpg',
    alt: 'Balón de baloncesto sobre cancha reglamentaria con aro y tablero de cristal',
    etiquetas: ['baloncesto', 'cancha', 'balon', 'tablero', 'aro', 'instalaciones'],
  },
  {
    id: 'detalle-golf',
    titulo: 'Área de salida de Golf',
    disciplina: 'Golf',
    categoria: 'golf',
    descripcion: 'Espacio tranquilo y equipado para perfeccionar tu golpeo desde el tee.',
    src: '/src/assets/images/golf.jpg',
    alt: 'Pelota blanca de golf sobre tee en césped verde del área de práctica',
    etiquetas: ['golf', 'pelota', 'tee', 'cesped', 'practica', 'driving range'],
  },
];

const normalizarTexto = (texto) =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const iniciarGaleria = () => {
  const cuadricula = document.getElementById('galeria-cuadricula');
  const buscador = document.getElementById('buscador-galeria');
  const btnLimpiar = document.getElementById('btn-limpiar-busqueda');
  const filtros = Array.from(document.querySelectorAll('.filtro-chip'));
  const contador = document.getElementById('galeria-contador');
  const estadoVacio = document.getElementById('galeria-vacia');
  const btnRestablecer = document.getElementById('btn-restablecer-galeria');

  const visor = document.getElementById('visor-galeria');
  const visorImagen = document.getElementById('visor-imagen');
  const visorEtiqueta = document.getElementById('visor-etiqueta');
  const visorPosicion = document.getElementById('visor-posicion');
  const visorTitulo = document.getElementById('visor-titulo');
  const visorDescripcion = document.getElementById('visor-descripcion');
  const btnCerrar = document.getElementById('visor-cerrar');
  const btnAnterior = document.getElementById('visor-anterior');
  const btnSiguiente = document.getElementById('visor-siguiente');

  if (!cuadricula || !visor) {
    return;
  }

  let categoriaActiva = 'todas';
  let consultaActiva = '';
  let imagenesFiltradas = [...IMAGENES_GALERIA];
  let indiceVisor = 0;
  let elementoDisparador = null;

  const obtenerImagenesFiltradas = () => {
    const terminos = normalizarTexto(consultaActiva)
      .split(/\s+/)
      .filter(Boolean);

    return IMAGENES_GALERIA.filter((item) => {
      const coincideCategoria =
        categoriaActiva === 'todas' || item.categoria === categoriaActiva;

      if (!coincideCategoria) {
        return false;
      }

      if (terminos.length === 0) {
        return true;
      }

      const indiceBusqueda = normalizarTexto(
        [item.titulo, item.disciplina, item.descripcion, ...item.etiquetas].join(' ')
      );

      return terminos.every((termino) => indiceBusqueda.includes(termino));
    });
  };

  const actualizarContador = (visibles) => {
    const total = IMAGENES_GALERIA.length;
    if (visibles === total && !consultaActiva && categoriaActiva === 'todas') {
      contador.textContent = `Mostrando todas las fotografías (${total})`;
    } else if (visibles === 1) {
      contador.textContent = `Mostrando 1 fotografía de ${total}`;
    } else {
      contador.textContent = `Mostrando ${visibles} fotografías de ${total}`;
    }
  };

  const crearTarjetaGaleria = (item, indiceEnLista) => {
    const figure = document.createElement('figure');
    figure.className = 'galeria-item';

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'galeria-boton';
    boton.setAttribute('aria-label', `Ver en grande: ${item.titulo}`);

    const media = document.createElement('div');
    media.className = 'galeria-media';

    const img = document.createElement('img');
    img.src = item.src;
    img.alt = item.alt;
    img.loading = 'lazy';
    img.decoding = 'async';

    const respaldo = document.createElement('div');
    respaldo.className = 'media-respaldo';
    respaldo.setAttribute('aria-hidden', 'true');
    const respaldoTitulo = document.createElement('strong');
    respaldoTitulo.textContent = item.titulo;
    respaldo.appendChild(respaldoTitulo);

    img.addEventListener('error', () => {
      media.classList.add('media-con-error');
    });

    const insignia = document.createElement('span');
    insignia.className = 'galeria-insignia';
    insignia.textContent = item.disciplina;

    const iconoAmpliar = document.createElement('span');
    iconoAmpliar.className = 'galeria-ampliar';
    iconoAmpliar.setAttribute('aria-hidden', 'true');
    iconoAmpliar.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>';

    media.append(img, respaldo, insignia, iconoAmpliar);

    const figcaption = document.createElement('figcaption');
    figcaption.className = 'galeria-pie';

    const titulo = document.createElement('h2');
    titulo.className = 'galeria-pie-titulo';
    titulo.textContent = item.titulo;

    const descripcion = document.createElement('p');
    descripcion.className = 'galeria-pie-desc';
    descripcion.textContent = item.descripcion;

    figcaption.append(titulo, descripcion);
    boton.append(media, figcaption);

    boton.addEventListener('click', () => {
      elementoDisparador = boton;
      abrirVisor(indiceEnLista);
    });

    figure.appendChild(boton);
    return figure;
  };

  const renderizarGaleria = () => {
    imagenesFiltradas = obtenerImagenesFiltradas();
    cuadricula.replaceChildren();

    actualizarContador(imagenesFiltradas.length);

    if (imagenesFiltradas.length === 0) {
      estadoVacio.hidden = false;
      cuadricula.hidden = true;
      return;
    }

    estadoVacio.hidden = true;
    cuadricula.hidden = false;

    const fragmento = document.createDocumentFragment();
    imagenesFiltradas.forEach((item, index) => {
      fragmento.appendChild(crearTarjetaGaleria(item, index));
    });
    cuadricula.appendChild(fragmento);
  };

  const actualizarContenidoVisor = () => {
    const actual = imagenesFiltradas[indiceVisor];
    if (!actual) return;

    visorImagen.src = actual.src;
    visorImagen.alt = actual.alt;
    visorEtiqueta.textContent = actual.disciplina;
    visorPosicion.textContent = `${indiceVisor + 1} / ${imagenesFiltradas.length}`;
    visorTitulo.textContent = actual.titulo;
    visorDescripcion.textContent = actual.descripcion;

    const mostrarControles = imagenesFiltradas.length > 1;
    btnAnterior.hidden = !mostrarControles;
    btnSiguiente.hidden = !mostrarControles;
  };

  const abrirVisor = (indice) => {
    if (imagenesFiltradas.length === 0) return;
    indiceVisor = (indice + imagenesFiltradas.length) % imagenesFiltradas.length;
    actualizarContenidoVisor();

    if (typeof visor.showModal === 'function') {
      if (!visor.open) {
        visor.showModal();
      }
    } else {
      visor.setAttribute('open', '');
    }
    btnCerrar.focus();
  };

  const cerrarVisor = () => {
    if (visor.open && typeof visor.close === 'function') {
      visor.close();
    } else {
      visor.removeAttribute('open');
    }
  };

  const navegarVisor = (delta) => {
    if (imagenesFiltradas.length <= 1) return;
    indiceVisor = (indiceVisor + delta + imagenesFiltradas.length) % imagenesFiltradas.length;
    actualizarContenidoVisor();
  };

  // Eventos del buscador
  if (buscador) {
    buscador.addEventListener('input', () => {
      consultaActiva = buscador.value;
      if (btnLimpiar) {
        btnLimpiar.hidden = consultaActiva.trim().length === 0;
      }
      renderizarGaleria();
    });
  }

  if (btnLimpiar && buscador) {
    btnLimpiar.addEventListener('click', () => {
      buscador.value = '';
      consultaActiva = '';
      btnLimpiar.hidden = true;
      renderizarGaleria();
      buscador.focus();
    });
  }

  // Eventos de los filtros por categoría
  filtros.forEach((chip) => {
    chip.addEventListener('click', () => {
      categoriaActiva = chip.dataset.categoria || 'todas';
      filtros.forEach((btn) => {
        const esActivo = btn === chip;
        btn.classList.toggle('activo', esActivo);
        btn.setAttribute('aria-pressed', String(esActivo));
      });
      renderizarGaleria();
    });
  });

  // Botón restablecer desde estado vacío
  if (btnRestablecer) {
    btnRestablecer.addEventListener('click', () => {
      if (buscador) buscador.value = '';
      consultaActiva = '';
      if (btnLimpiar) btnLimpiar.hidden = true;
      categoriaActiva = 'todas';
      filtros.forEach((btn) => {
        const esTodas = btn.dataset.categoria === 'todas';
        btn.classList.toggle('activo', esTodas);
        btn.setAttribute('aria-pressed', String(esTodas));
      });
      renderizarGaleria();
      if (buscador) buscador.focus();
    });
  }

  // Eventos del visor ampliado (lightbox)
  btnCerrar.addEventListener('click', cerrarVisor);
  btnAnterior.addEventListener('click', () => navegarVisor(-1));
  btnSiguiente.addEventListener('click', () => navegarVisor(1));

  // Cerrar haciendo clic en el fondo (::backdrop) fuera de .visor-contenido
  visor.addEventListener('click', (event) => {
    if (event.target === visor) {
      cerrarVisor();
    }
  });

  // Navegación con teclado dentro del visor
  visor.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      navegarVisor(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      navegarVisor(-1);
    }
  });

  // Restaurar foco al botón de la tarjeta que abrió el visor
  visor.addEventListener('close', () => {
    if (elementoDisparador && typeof elementoDisparador.focus === 'function') {
      elementoDisparador.focus();
    }
  });

  renderizarGaleria();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', iniciarGaleria);
} else {
  iniciarGaleria();
}
