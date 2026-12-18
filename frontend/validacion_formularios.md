# VALIDACIÓN DE FORMULARIOS MEDIANTE JAVASCRIPT

## 1. Comprobar campos obligatorios

JavaScript permite verificar que los campos requeridos tengan información antes de procesar un formulario.

El atributo `required` en HTML indica que un campo es obligatorio. También se puede utilizar `trim()` para evitar que los espacios en blanco sean aceptados como contenido.

```javascript
const nombre = document.getElementById('nombre');

if (nombre.value.trim() === '') {
    mostrarError(nombre, 'Este campo es obligatorio.');
}
```

## 2. Comprobar el formato de un correo electrónico

Una expresión regular permite comprobar que el correo tenga una estructura básica: texto antes de la arroba, el símbolo `@` y un dominio con extensión.

```javascript
const correo = document.getElementById('correo');
const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!formatoCorreo.test(correo.value.trim())) {
    mostrarError(correo, 'Introduce un correo electrónico válido.');
}
```

Ejemplo del campo en HTML:

```html
<label for="correo">Correo electrónico</label>
<input type="email" id="correo" name="correo" required>
```

## 3. Evitar el envío del formulario cuando contiene errores

El evento `submit` permite revisar los datos antes de procesar el formulario. El método `preventDefault()` detiene el envío para poder validar los campos. Si se encuentran errores, `return` impide continuar.

```javascript
formulario.addEventListener('submit', (event) => {
    event.preventDefault();

    let hayErrores = false;

    if (nombre.value.trim() === '') {
        hayErrores = true;
        mostrarError(nombre, 'El nombre es obligatorio.');
    }

    if (!formatoCorreo.test(correo.value.trim())) {
        hayErrores = true;
        mostrarError(correo, 'El correo no es válido.');
    }

    if (hayErrores) {
        return;
    }

    // Continuar con el procesamiento del formulario.
});
```

## 4. Mostrar mensajes dentro de la página

Los mensajes de error pueden colocarse en elementos HTML cercanos a cada campo. JavaScript modifica su contenido mediante `textContent` y puede marcar el campo con `aria-invalid` para identificar que contiene un error.

```javascript
function mostrarError(campo, mensaje) {
    const espacioError =
        document.getElementById('error-' + campo.id);

    espacioError.textContent = mensaje;
    campo.setAttribute('aria-invalid', 'true');
}
```

Ejemplo de estructura HTML:

```html
<input type="text" id="nombre" required>
<span id="error-nombre" role="alert"></span>
```

También se puede utilizar `aria-live="polite"` en un contenedor para anunciar los mensajes que aparecen dinámicamente.
