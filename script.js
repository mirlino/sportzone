/**
 * SportZone · Interacciones ligeras para maqueta inicial
 * Sin almacenamiento persistente, cálculo de importes ni filtros dinámicos.
 */

(function () {
  'use strict';

  // Respaldo para imágenes si algún recurso no carga
  const imagenes = document.querySelectorAll('img');
  imagenes.forEach((img) => {
    img.addEventListener('error', () => {
      const contenedor = img.closest('.hero-media, .tarjeta-media');
      if (contenedor) {
        contenedor.classList.add('media-con-error');
      }
    });
  });

  // Manejo del formulario de solicitud de reserva (reserva.html)
  const formulario = document.getElementById('formulario-reserva');
  if (!formulario) {
    return;
  }

  const campoNombre = document.getElementById('nombre');
  const campoTelefono = document.getElementById('telefono');
  const campoDisciplina = document.getElementById('disciplina');
  const campoCancha = document.getElementById('cancha');
  const campoFecha = document.getElementById('fecha');
  const campoHora = document.getElementById('hora');
  const campoHoras = document.getElementById('horas');
  const ayudaHoras = document.getElementById('ayuda-horas');
  const resumenCosto = document.getElementById('resumen-costo');
  const costoDetalle = document.getElementById('costo-detalle');
  const costoTotal = document.getElementById('costo-total');
  const estadoReserva = document.getElementById('estado-reserva');

  const HORA_APERTURA = 7; // 7:00 a. m.
  const HORA_ULTIMO_INICIO = 21; // 9:00 p. m. (último inicio para completar al menos 1 hora antes de las 10:00 p. m.)
  const HORA_CIERRE = 22; // 10:00 p. m. (hora máxima permitida)
  const MIN_HORAS = 1;
  const MAX_HORAS = 4;

  const TARIFAS_CANCHA = {
    'futbol-5': { nombre: 'Fútbol 5', precioHora: 2000 },
    'futbol-7': { nombre: 'Fútbol 7', precioHora: 3200 },
    baloncesto: { nombre: 'Baloncesto', precioHora: 1800 },
    voleibol: { nombre: 'Voleibol', precioHora: 1500 },
    golf: { nombre: 'Golf', precioHora: 1200 },
  };

  const formatearMoneda = (monto) => `RD$${Number(monto).toLocaleString('en-US')}`;

  const obtenerTarifaSeleccionada = () => {
    if (!campoCancha || !campoCancha.value) return null;
    const opcion = campoCancha.options[campoCancha.selectedIndex];
    const tarifaBase = TARIFAS_CANCHA[campoCancha.value];
    const precioAtributo = opcion ? Number(opcion.dataset.precio) : NaN;
    const precioHora = Number.isFinite(precioAtributo) && precioAtributo > 0
      ? precioAtributo
      : tarifaBase?.precioHora;
    if (!precioHora) return null;
    const nombre = tarifaBase?.nombre || opcion.text.split('—')[0].trim();
    return { nombre, precioHora };
  };

  // Establecer fecha mínima de referencia (hoy) sin bloquear entradas válidas futuras
  let fechaMinima = '';
  if (campoFecha) {
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    fechaMinima = `${anio}-${mes}-${dia}`;
    campoFecha.min = fechaMinima;
  }

  const parsearHora = (valor) => {
    const coincidencia = /^(\d{2}):(\d{2})$/.exec(String(valor || '').trim());
    if (!coincidencia) return null;
    const horas = Number(coincidencia[1]);
    const minutos = Number(coincidencia[2]);
    if (horas < 0 || horas > 23 || minutos < 0 || minutos > 59) return null;
    return { horas, minutos, totalMinutos: horas * 60 + minutos };
  };

  const formatearHora12h = (hora24) => {
    const horaNormalizada = ((hora24 % 24) + 24) % 24;
    const periodo = horaNormalizada >= 12 ? 'p. m.' : 'a. m.';
    const hora12 = horaNormalizada % 12 === 0 ? 12 : horaNormalizada % 12;
    return `${hora12}:00 ${periodo}`;
  };

  const obtenerMaxHorasPermitidas = (horaInicio) => {
    if (!horaInicio) return MAX_HORAS;
    const disponiblesHastaCierre = Math.floor((HORA_CIERRE * 60 - horaInicio.totalMinutos) / 60);
    return Math.max(0, Math.min(MAX_HORAS, disponiblesHastaCierre));
  };

  const limpiarErrorCampo = (campo) => {
    if (!campo) return;
    campo.removeAttribute('aria-invalid');
    const errorEl = document.getElementById(`error-${campo.id}`);
    if (errorEl) {
      errorEl.textContent = '';
    }
  };

  const marcarErrorCampo = (campo, mensaje) => {
    if (!campo) return;
    campo.setAttribute('aria-invalid', 'true');
    const errorEl = document.getElementById(`error-${campo.id}`);
    if (errorEl) {
      errorEl.textContent = mensaje;
    }
  };

  // Valida en tiempo real que la combinación de hora de inicio + cantidad de horas no exceda las 10:00 p. m.
  const validarDuracionContraCierre = () => {
    if (!campoHora || !campoHoras) return true;

    const horaInicio = parsearHora(campoHora.value);
    const esHoraValida =
      horaInicio &&
      horaInicio.minutos === 0 &&
      horaInicio.horas >= HORA_APERTURA &&
      horaInicio.horas <= HORA_ULTIMO_INICIO;

    const maxDisponible = esHoraValida ? obtenerMaxHorasPermitidas(horaInicio) : MAX_HORAS;

    if (ayudaHoras) {
      if (esHoraValida && maxDisponible < MAX_HORAS) {
        ayudaHoras.textContent = `Al iniciar a las ${formatearHora12h(horaInicio.horas)}, el máximo permitido es ${maxDisponible} ${maxDisponible === 1 ? 'hora' : 'horas'} (hasta las 10:00 p. m.).`;
      } else {
        ayudaHoras.textContent = 'Máximo 4 horas por solicitud, sin exceder las 10:00 p. m.';
      }
    }

    if (!esHoraValida) {
      limpiarErrorCampo(campoHoras);
      return true;
    }

    const cantidadHoras = Number(campoHoras.value);
    if (!Number.isInteger(cantidadHoras) || cantidadHoras < MIN_HORAS || cantidadHoras > MAX_HORAS) {
      marcarErrorCampo(
        campoHoras,
        'La reserva no puede exceder el límite de 4 horas (elige entre 1 y 4 horas).'
      );
      return false;
    }

    const horaFinMinutos = horaInicio.totalMinutos + cantidadHoras * 60;
    if (horaFinMinutos > HORA_CIERRE * 60) {
      const horaFinTexto = formatearHora12h(horaInicio.horas + cantidadHoras);
      marcarErrorCampo(
        campoHoras,
        `No puedes exceder la hora máxima disponible (hasta las 10:00 p. m.): tu reserva terminaría a las ${horaFinTexto}. Elige máximo ${maxDisponible} ${maxDisponible === 1 ? 'hora' : 'horas'}.`
      );
      return false;
    }

    limpiarErrorCampo(campoHoras);
    return true;
  };

  const actualizarResumenCosto = () => {
    if (!resumenCosto || !costoDetalle || !costoTotal) return;

    const tarifa = obtenerTarifaSeleccionada();
    const cantidadHoras = Number(campoHoras ? campoHoras.value : 0);
    const horasValidas =
      Number.isInteger(cantidadHoras) && cantidadHoras >= MIN_HORAS && cantidadHoras <= MAX_HORAS;

    const horaInicio = campoHora ? parsearHora(campoHora.value) : null;
    const esHoraValida =
      horaInicio &&
      horaInicio.minutos === 0 &&
      horaInicio.horas >= HORA_APERTURA &&
      horaInicio.horas <= HORA_ULTIMO_INICIO;

    const excedeCierre =
      esHoraValida && horasValidas && horaInicio.totalMinutos + cantidadHoras * 60 > HORA_CIERRE * 60;

    if (excedeCierre) {
      const maxDisponible = obtenerMaxHorasPermitidas(horaInicio);
      resumenCosto.classList.add('resumen-costo-invalido');
      costoDetalle.textContent = `Horario no disponible: desde las ${formatearHora12h(horaInicio.horas)} solo puedes reservar hasta ${maxDisponible} ${maxDisponible === 1 ? 'hora' : 'horas'} (cierre a las 10:00 p. m.).`;
      costoTotal.textContent = 'No disponible';
      return;
    }

    resumenCosto.classList.remove('resumen-costo-invalido');

    if (!tarifa) {
      costoDetalle.textContent = 'Selecciona una cancha o área para calcular el total.';
      costoTotal.textContent = formatearMoneda(0);
      return;
    }

    if (!horasValidas) {
      costoDetalle.textContent = 'Selecciona una duración válida entre 1 y 4 horas.';
      costoTotal.textContent = formatearMoneda(0);
      return;
    }

    const total = tarifa.precioHora * cantidadHoras;
    const etiquetaHoras = `${cantidadHoras} ${cantidadHoras === 1 ? 'hora' : 'horas'}`;
    const rangoHorario = esHoraValida
      ? ` · ${formatearHora12h(horaInicio.horas)} a ${formatearHora12h(horaInicio.horas + cantidadHoras)}`
      : '';

    costoDetalle.textContent = `${tarifa.nombre} (${formatearMoneda(tarifa.precioHora)}/h × ${etiquetaHoras})${rangoHorario}`;
    costoTotal.textContent = formatearMoneda(total);
  };

  const campos = [
    campoNombre,
    campoTelefono,
    campoDisciplina,
    campoCancha,
    campoFecha,
    campoHora,
    campoHoras,
  ];

  campos.forEach((campo) => {
    if (!campo) return;
    const evento = campo.tagName === 'SELECT' ? 'change' : 'input';
    campo.addEventListener(evento, () => {
      limpiarErrorCampo(campo);
      if (campo === campoHora || campo === campoHoras) {
        validarDuracionContraCierre();
      }
      if (campo === campoCancha || campo === campoHora || campo === campoHoras) {
        actualizarResumenCosto();
      }
    });
  });

  actualizarResumenCosto();

  formulario.addEventListener('submit', (event) => {
    event.preventDefault();

    campos.forEach(limpiarErrorCampo);
    let primerInvalido = null;

    const registrarInvalido = (campo, mensaje) => {
      marcarErrorCampo(campo, mensaje);
      if (!primerInvalido) {
        primerInvalido = campo;
      }
    };

    const nombre = campoNombre.value.trim();
    if (nombre.length < 2) {
      registrarInvalido(campoNombre, 'Ingresa el nombre del responsable.');
    }

    const telefono = campoTelefono.value.trim();
    const digitosTelefono = telefono.replace(/\D/g, '');
    if (digitosTelefono.length < 7) {
      registrarInvalido(campoTelefono, 'Ingresa un teléfono de contacto válido.');
    }

    if (!campoDisciplina.value) {
      registrarInvalido(campoDisciplina, 'Selecciona una disciplina deportiva.');
    }

    if (!campoCancha.value) {
      registrarInvalido(campoCancha, 'Selecciona una cancha o área.');
    }

    if (!campoFecha.value) {
      registrarInvalido(campoFecha, 'Selecciona la fecha de la reserva.');
    } else if (fechaMinima && campoFecha.value < fechaMinima) {
      registrarInvalido(campoFecha, 'Selecciona una fecha igual o posterior a hoy.');
    }

    const horaValor = campoHora.value;
    const horaInicio = parsearHora(horaValor);
    const horaValida =
      horaInicio &&
      horaInicio.minutos === 0 &&
      horaInicio.horas >= HORA_APERTURA &&
      horaInicio.horas <= HORA_ULTIMO_INICIO;

    if (!horaValor) {
      registrarInvalido(campoHora, 'Selecciona la hora de inicio.');
    } else if (!horaValida) {
      registrarInvalido(
        campoHora,
        'Solo se permiten horarios dentro del rango de 7:00 a. m. a 10:00 p. m. (último inicio: 9:00 p. m.).'
      );
    }

    const cantidadHoras = Number(campoHoras.value);
    if (!Number.isInteger(cantidadHoras) || cantidadHoras < MIN_HORAS || cantidadHoras > MAX_HORAS) {
      registrarInvalido(
        campoHoras,
        'La reserva no puede exceder el límite de 4 horas (elige entre 1 y 4 horas).'
      );
    } else if (horaValida && horaInicio.totalMinutos + cantidadHoras * 60 > HORA_CIERRE * 60) {
      const maxDisponible = obtenerMaxHorasPermitidas(horaInicio);
      const horaFinTexto = formatearHora12h(horaInicio.horas + cantidadHoras);
      registrarInvalido(
        campoHoras,
        `No puedes exceder la hora máxima permitida (10:00 p. m.): tu reserva terminaría a las ${horaFinTexto}. Para iniciar a las ${formatearHora12h(horaInicio.horas)}, elige máximo ${maxDisponible} ${maxDisponible === 1 ? 'hora' : 'horas'}.`
      );
    }

    if (primerInvalido) {
      estadoReserva.className = 'estado-reserva estado-error';
      estadoReserva.hidden = false;
      estadoReserva.innerHTML =
        '<h3>Revisa los campos obligatorios</h3><p>Completa la información resaltada para enviar tu solicitud de turno.</p>';
      primerInvalido.focus();
      return;
    }

    const canchaTexto = campoCancha.options[campoCancha.selectedIndex].text;
    const disciplinaTexto = campoDisciplina.options[campoDisciplina.selectedIndex].text;
    const horaFinTexto = formatearHora12h(horaInicio.horas + cantidadHoras);
    const horaInicioTexto = formatearHora12h(horaInicio.horas);
    const tarifa = obtenerTarifaSeleccionada();
    const totalReserva = tarifa ? tarifa.precioHora * cantidadHoras : 0;

    estadoReserva.className = 'estado-reserva';
    estadoReserva.hidden = false;
    estadoReserva.replaceChildren();

    const titulo = document.createElement('h3');
    titulo.textContent = 'Solicitud de turno recibida';

    const mensaje = document.createElement('p');
    mensaje.textContent =
      'Hemos registrado los datos de tu solicitud en esta maqueta inicial. Nuestro equipo confirmará tu turno en horario del complejo.';

    const listaResumen = document.createElement('ul');
    listaResumen.className = 'estado-resumen';

    const items = [
      `Responsable: ${nombre}`,
      `Teléfono: ${telefono}`,
      `Disciplina: ${disciplinaTexto}`,
      `Cancha o área: ${canchaTexto}`,
      `Fecha y horario: ${campoFecha.value} · ${horaInicioTexto} a ${horaFinTexto}`,
      `Duración solicitada: ${cantidadHoras} ${cantidadHoras === 1 ? 'hora' : 'horas'}`,
      `Total a pagar: ${formatearMoneda(totalReserva)}${tarifa ? ` (${formatearMoneda(tarifa.precioHora)}/h × ${cantidadHoras} ${cantidadHoras === 1 ? 'hora' : 'horas'})` : ''}`,
    ];

    items.forEach((texto) => {
      const li = document.createElement('li');
      li.textContent = texto;
      listaResumen.appendChild(li);
    });

    estadoReserva.appendChild(titulo);
    estadoReserva.appendChild(mensaje);
    estadoReserva.appendChild(listaResumen);
    estadoReserva.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
})();
