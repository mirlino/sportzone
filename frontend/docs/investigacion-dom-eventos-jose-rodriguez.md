# Manipulación del DOM y los eventos en JavaScript

Proyecto SportZone · Desarrollo de Aplicaciones Web (ISW-306) · Fase 2 – Interactividad con JavaScript

Responsable: José Rodríguez Liriano

## 1. ¿Qué es el DOM?

El DOM (Document Object Model) es la representación que el navegador construye de una página HTML en forma de árbol de objetos. Cada etiqueta (`<form>`, `<input>`, `<span>`) se convierte en un nodo que JavaScript puede leer y modificar. Gracias a esto se puede cambiar lo que el usuario ve sin recargar la página.

En SportZone, la página `reserva.html` contiene el formulario `#formulario-reserva`; para JavaScript ese formulario es un nodo del árbol, y sus campos (`#nombre`, `#telefono`, `#fecha`, etc.) son nodos hijos.

Nota: en `reserva.html` el script se carga con `<script type="module" src="./script.js">`. Los módulos se ejecutan después de que el HTML fue analizado, por eso los elementos ya existen cuando el código se ejecuta.

## 2. Seleccionar elementos

| Método | Qué devuelve | Ejemplo en SportZone |
| --- | --- | --- |
| `document.getElementById(id)` | Un elemento por su id | `document.getElementById("formulario-reserva")` |
| `document.querySelector(css)` | El primer elemento que coincide con un selector CSS | `document.querySelector("#nombre")` |
| `document.querySelectorAll(css)` | Todos los que coinciden (NodeList) | `document.querySelectorAll(".campo-error")` |

```js
const formulario = document.getElementById("formulario-reserva");
const campoNombre = document.querySelector("#nombre");
const mensajesError = document.querySelectorAll(".campo-error");
```

## 3. Modificar el contenido

- `textContent`: cambia el texto de un elemento. Es la opción segura, porque trata todo como texto plano.
- `innerHTML`: interpreta el valor como HTML. Si se le asigna texto escrito por el usuario puede permitir inyección de código (XSS), por lo que conviene evitarlo para datos del usuario.
- `value`: lee o escribe el valor de un campo de formulario.
- `hidden`: muestra u oculta un elemento.

```js
// Mostrar un mensaje de error bajo el campo del nombre
const errorNombre = document.getElementById("error-nombre");
errorNombre.textContent = "El nombre es obligatorio.";

// Leer lo que escribió el usuario
const nombre = campoNombre.value.trim();

// Mostrar el resumen de la reserva (el div estaba oculto con hidden)
const estado = document.getElementById("estado-reserva");
estado.textContent = "Reserva solicitada para " + nombre;
estado.hidden = false;
```

El contenedor `#estado-reserva` tiene `aria-live="polite"`, así que los lectores de pantalla anuncian el mensaje cuando cambia su texto.

## 4. Cambiar clases y estilos

La propiedad `classList` permite agregar o quitar clases CSS sin tocar el HTML.

| Método | Función |
| --- | --- |
| `classList.add("x")` | Agrega la clase |
| `classList.remove("x")` | Quita la clase |
| `classList.toggle("x")` | La agrega si no está y la quita si está |
| `classList.contains("x")` | Indica si la tiene |

```js
// Marcar un campo como inválido (así lo hace script.js); el CSS le da el borde rojo
campoNombre.setAttribute("aria-invalid", "true");
campoNombre.removeAttribute("aria-invalid");

// Cambiar la clase del panel de resultado; estado-error existe en styles.css
const estado = document.getElementById("estado-reserva");
estado.className = "estado-reserva estado-error";
estado.classList.remove("estado-error");
```

Usar clases es mejor que modificar `element.style` directamente, porque el diseño queda en `styles.css` y JavaScript solo decide cuándo aplicarlo.

## 5. Eventos y `addEventListener`

Un evento es algo que ocurre en la página (un clic, una tecla, el envío de un formulario). `addEventListener(tipo, función)` registra una función que se ejecuta cada vez que ocurre ese evento. Permite agregar varios oyentes al mismo elemento y mantiene el JavaScript separado del HTML (en lugar de usar `onclick="..."` dentro de las etiquetas).

| Evento | Cuándo ocurre | Uso en SportZone |
| --- | --- | --- |
| `click` | Al hacer clic | Botones, menú, galería |
| `input` | Cada vez que cambia lo escrito | Validar mientras escribe (teléfono) |
| `change` | Al cambiar un `<select>` o salir de un campo con cambio | Filtrar las canchas según la disciplina |
| `blur` | Al salir de un campo | Validar el campo al terminar de llenarlo |
| `submit` | Al enviar el formulario | Validar todo antes de aceptar la reserva |

### Responder a clics

```js
const botonReserva = document.querySelector(".btn-reserva");
botonReserva.addEventListener("click", function () {
  console.log("Se hizo clic en el botón");
});
```

### Responder a la escritura

```js
const campoTelefono = document.getElementById("telefono");
campoTelefono.addEventListener("input", function (evento) {
  const valor = evento.target.value;
  document.getElementById("error-telefono").textContent =
    /^\d{3}-\d{3}-\d{4}$/.test(valor) ? "" : "Formato esperado: 809-555-0148";
});
```

### Responder al envío del formulario

El evento `submit` recibe un objeto `evento`. Con `evento.preventDefault()` se evita que el navegador envíe el formulario y recargue la página, para poder validar primero con JavaScript. Esto funciona junto con el atributo `novalidate` que ya tiene el formulario de SportZone, que desactiva los mensajes nativos del navegador para mostrar los propios.

```js
formulario.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const nombre = campoNombre.value.trim();
  const errorNombre = document.getElementById("error-nombre");
  let esValido = true;

  if (nombre === "") {
    errorNombre.textContent = "El nombre es obligatorio.";
    esValido = false;
  } else {
    errorNombre.textContent = "";
  }

  if (esValido) {
    const estado = document.getElementById("estado-reserva");
    estado.textContent = "Reserva solicitada para " + nombre;
    estado.hidden = false;
  }
});
```

### Reaccionar al cambio de un select

```js
const disciplina = document.getElementById("disciplina");
disciplina.addEventListener("change", function () {
  console.log("Disciplina elegida:", disciplina.value);
});
```

## 6. Cómo se aplica al proyecto SportZone

- Seleccionar los campos y mensajes de error del formulario de `reserva.html` por su `id`.
- Validar campos obligatorios, formato de teléfono, rango de horas (07:00 a 22:00) y duración (1 a 4 horas) al enviar el formulario.
- Mostrar los errores escribiendo en los `<span class="campo-error">` con `textContent`.
- Mostrar la confirmación en `#estado-reserva` quitándole el atributo `hidden`.
- Organizar el código en funciones con parámetros (por ejemplo, `validarCampo(campo, mensaje)`), como pide la consigna de la fase.

## 7. Ejemplos tomados del código de SportZone

El archivo `script.js` del proyecto ya usa varias de estas técnicas. Los fragmentos de abajo son los reales y sirven para explicar cómo funcionan.

**Seleccionar varios elementos y recorrerlos.** `querySelectorAll('img')` devuelve todas las imágenes y `forEach` le agrega a cada una un oyente del evento `error`. Si una imagen no carga, `closest()` busca su contenedor y se le añade la clase `media-con-error`; el CSS (`.media-con-error img { display: none; }`) oculta la imagen y muestra el respaldo.

```js
const imagenes = document.querySelectorAll('img');
imagenes.forEach((img) => {
  img.addEventListener('error', () => {
    const contenedor = img.closest('.hero-media, .tarjeta-media');
    if (contenedor) {
      contenedor.classList.add('media-con-error');
    }
  });
});
```

**Marcar y limpiar errores.** JavaScript solo cambia el atributo `aria-invalid` y escribe el mensaje; el borde rojo lo pone el CSS con el selector `input[aria-invalid="true"]`. El id del mensaje se arma a partir del id del campo (`error-nombre`, `error-telefono`).

```js
const marcarErrorCampo = (campo, mensaje) => {
  campo.setAttribute('aria-invalid', 'true');
  const errorEl = document.getElementById(`error-${campo.id}`);
  if (errorEl) {
    errorEl.textContent = mensaje;
  }
};
```

**Elegir el evento según el tipo de campo.** Los `<select>` disparan `change` y los demás campos `input`, así el error desaparece apenas el usuario corrige.

```js
campos.forEach((campo) => {
  const evento = campo.tagName === 'SELECT' ? 'change' : 'input';
  campo.addEventListener(evento, () => limpiarErrorCampo(campo));
});
```

**Validar al enviar.** El oyente de `submit` llama `event.preventDefault()`, revisa cada campo y, si hay errores, muestra un aviso en `#estado-reserva` y pone el foco en el primer campo inválido con `focus()`.

**Construir la confirmación sin `innerHTML`.** El aviso de error usa `innerHTML` porque su texto es fijo. La confirmación incluye lo que escribió el usuario (nombre, teléfono), así que se arma con `createElement`, `textContent` y `appendChild`, lo que impide que alguien inyecte HTML.

```js
const li = document.createElement('li');
li.textContent = `Responsable: ${nombre}`;
listaResumen.appendChild(li);
```

**Fecha mínima automática.** `new Date()` da el día de hoy y se asigna a `campoFecha.min`, de modo que el calendario no permite fechas pasadas.

## 8. Fuentes consultadas

- MDN Web Docs: Introducción al DOM. https://developer.mozilla.org/es/docs/Web/API/Document_Object_Model/Introduction
- MDN Web Docs: `Document.querySelector()`. https://developer.mozilla.org/es/docs/Web/API/Document/querySelector
- MDN Web Docs: `Element.classList`. https://developer.mozilla.org/es/docs/Web/API/Element/classList
- MDN Web Docs: `EventTarget.addEventListener()`. https://developer.mozilla.org/es/docs/Web/API/EventTarget/addEventListener
- MDN Web Docs: `Event.preventDefault()`. https://developer.mozilla.org/es/docs/Web/API/Event/preventDefault
- Repositorio del proyecto: https://github.com/mirlino/sportzone (`reserva.html`, `script.js`, `styles.css`)
