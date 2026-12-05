# Investigación del componente dinámico: Galería de imágenes

**Proyecto:** SportZone · Complejo Multideportivo

## 1. Funcionamiento del componente

Una galería de imágenes dinámica permite visualizar y organizar fotografías de manera interactiva sin recargar la página. En SportZone, el componente muestra 12 fotografías de fútbol, baloncesto, voleibol, golf e instalaciones. El usuario puede buscar por palabras clave, seleccionar una categoría y ampliar una fotografía mediante un visor Lightbox. La cuadrícula y el contador se actualizan automáticamente; si no hay coincidencias, se muestra un mensaje con la opción de restablecer la galería.

## 2. Elementos HTML necesarios

| Elemento | Función |
| --- | --- |
| `section` | Agrupa el contenido de la galería. |
| `input type="search" y label` | Permiten introducir e identificar la búsqueda. |
| `button y data-categoria` | Seleccionan la disciplina y controlan el visor. |
| `div #galeria-cuadricula` | Recibe las tarjetas generadas por JavaScript. |
| `figure, img y figcaption` | Representan la fotografía, su título y descripción. |
| `p #galeria-contador` | Muestra el número de resultados con aria-live. |
| `dialog` | Presenta la fotografía ampliada. |
| `hidden y aria-pressed` | Controlan la visibilidad y el estado de los filtros. |

## 3. Lógica de JavaScript

- **Catálogo:** IMAGENES_GALERIA almacena objetos con título, categoría, descripción, ruta, texto alternativo y etiquetas.
- **Normalización:** normalizarTexto() elimina tildes y convierte el texto a minúsculas.
- **Filtrado:** obtenerImagenesFiltradas() combina la categoría activa con todas las palabras buscadas mediante filter(), every() e includes().
- **Renderizado:** renderizarGaleria() reemplaza las tarjetas anteriores, actualiza el contador y crea las nuevas tarjetas con createDocumentFragment().
- **Eventos y visor:** addEventListener() detecta búsquedas, clics y teclas. showModal() y close() abren y cierran el visor; navegarVisor() recorre las imágenes filtradas de forma circular.

## 4. Ejemplo básico comentado

Ejemplo educativo independiente, basado en el código original. Utiliza dos fotografías y búsqueda por título; omite los filtros por categoría y la navegación circular para simplificar la explicación. No sustituye los archivos originales ni ha sido ejecutado en el sitio publicado.

### HTML (`ejemplo.html`)

```html
<!-- Buscador y contador accesible -->
<label for="buscar">Buscar deporte:</label>
<input type="search" id="buscar">
<p id="contador" aria-live="polite"></p>
<div id="galeria"></div>

<!-- Visor ampliado -->
<dialog id="visor" aria-label="Fotografía ampliada">
  <button id="cerrar">Cerrar</button>
  <img id="ampliada" alt="" width="400">
</dialog>
<script type="module" src="./ejemplo.js"></script>
```

### JavaScript (`ejemplo.js`)

```javascript
// Catálogo reducido con rutas del proyecto
const imagenes = [
  { titulo: 'Fútbol', src: '/src/assets/images/futbol-sintetico.jpg' },
  { titulo: 'Golf', src: '/src/assets/images/golf.jpg' }
];
const buscar = document.getElementById('buscar');
const galeria = document.getElementById('galeria');
const contador = document.getElementById('contador');
const visor = document.getElementById('visor');
const ampliada = document.getElementById('ampliada');

// Ignorar tildes y mayúsculas
const normalizar = texto => texto.normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

function renderizar() {
  // Seleccionar coincidencias y limpiar la cuadrícula
  const resultados = imagenes.filter(item =>
    normalizar(item.titulo).includes(normalizar(buscar.value)));
  galeria.replaceChildren();

  // Crear una tarjeta por cada resultado
  resultados.forEach(item => {
    const boton = document.createElement('button');
    const img = document.createElement('img');
    img.src = item.src;
    img.alt = item.titulo;
    img.width = 200;
    boton.append(img);
    galeria.append(boton);

    // Abrir la fotografía seleccionada
    boton.addEventListener('click', () => {
      ampliada.src = item.src;
      ampliada.alt = item.titulo;
      visor.showModal();
    });
  });
  contador.textContent = `${resultados.length} fotografías`;
}

// Actualizar al escribir y cerrar el visor al pulsar
buscar.addEventListener('input', renderizar);
document.getElementById('cerrar')
  .addEventListener('click', () => visor.close());
renderizar();
```

## 5. Fuentes de apoyo

- Proyecto SportZone, Fase 2 – JavaScript: `galeria.html` y `galeria.js`.
- MDN Web Docs. (s. f.). [Array.prototype.filter()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter).
- MDN Web Docs. (s. f.). [Document.createElement()](https://developer.mozilla.org/en-US/docs/Web/API/Document/createElement).
- MDN Web Docs. (s. f.). [EventTarget.addEventListener()](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener).
- MDN Web Docs. (s. f.). [Elemento dialog](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog).

## Evidencia visual

![Galería de imágenes de SportZone](galeria-sportzone.jpeg)

*Figura 1. Galería de imágenes dinámica de SportZone. Fuente: captura del proyecto SportZone (2026).*
