/**
 * DESAYUNOS MAÑANITAS — Pedido desde la página de un desayuno
 * Municipio, fecha, hora, ocasión y dedicatoria son opcionales: solo llenan el mensaje de WhatsApp.
 * No se guarda ni se envía nada, salvo el municipio, que se recuerda mientras la pestaña esté abierta.
 */
(function () {
  var form = document.getElementById('pedido');
  if (!form || typeof CARD === 'undefined') return;

  var p = { name: form.dataset.name, price: Number(form.dataset.price) };
  var $ = function (id) { return document.getElementById(id); };
  var zonaSel = $('pedidoZona'), fecha = $('pedidoFecha'), hora = $('pedidoHora');
  var occ = $('pedidoOcasion'), msg = $('pedidoMensaje'), aviso = $('pedidoAviso'), error = $('pedidoFechaError');
  var ctas = document.querySelectorAll('[data-pedido]');

  var DIAS  = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var HORA = 3600000;

  // Colombia es UTC-5 todo el año: la fecha no depende de dónde esté el celular
  function hoy() { return new Date(Date.now() - 5 * HORA).toISOString().slice(0, 10); }
  function instante(f, h) { return new Date(f + 'T' + h + ':00-05:00').getTime(); }
  function textoFecha(f) {
    var a = f.split('-').map(Number), d = new Date(Date.UTC(a[0], a[1] - 1, a[2]));
    return DIAS[d.getUTCDay()] + ' ' + a[2] + ' de ' + MESES[a[1] - 1] + (a[0] !== Number(hoy().slice(0, 4)) ? ' de ' + a[0] : '');
  }

  function update() {
    if (!form.isConnected) return; // edición terminada: product-page.js retira el formulario
    var z = CARD.zona(zonaSel.value);
    $('pedidoCuenta').hidden = !z;
    $('pedidoOtraZona').hidden = zonaSel.value !== 'otro';
    if (z) {
      $('pedidoDomicilio').textContent = CARD.formatPrice(z.precio);
      $('pedidoTotal').textContent = CARD.formatPrice(p.price + z.precio);
    }
    document.querySelectorAll('[data-nota-precio]').forEach(function (el) {
      el.textContent = z ? 'Total estimado ' + CARD.formatPrice(p.price + z.precio) : '+ domicilio';
    });

    fecha.min = hoy();
    var op = hora.selectedOptions[0];
    var f = fecha.value, err = '', nota = '';
    if (fecha.validity.badInput) err = 'Escribe la fecha completa: día, mes y año.';
    else if (f && f < hoy()) err = 'Esa fecha ya pasó. Elige hoy o un día siguiente.';
    else if (f && f === hoy() && op.dataset.fin && instante(f, op.dataset.fin) < Date.now()) err = 'Esa hora ya pasó hoy. Elige otra hora u otro día.';
    else if (f && f === hoy() && instante(f, '16:30') < Date.now()) err = 'Las entregas de hoy ya terminaron. Elige otro día.';
    else if (f) {
      var falta = instante(f, op.dataset.ini || '05:30') - Date.now();
      if (falta < 24 * HORA) nota = 'Es con menos de 24 horas. Escríbenos y te confirmamos si alcanzamos a prepararlo.';
      else if (falta < 72 * HORA) nota = 'En temporadas altas recomendamos pedir con 2 o 3 días de anticipación.';
    }
    error.textContent = err;
    error.hidden = !err;
    fecha.setAttribute('aria-invalid', err ? 'true' : 'false');
    if (aviso.textContent !== nota) aviso.textContent = nota;
    aviso.hidden = !nota;

    var url = CARD.waUrl(p, {
      zona: zonaSel.value,
      ocasion: occ.value,
      fecha: f && !err ? textoFecha(f) : '',
      hora: err ? '' : hora.value,
      mensaje: msg.value.trim()
    });
    ctas.forEach(function (a) { a.href = url; });
  }

  // La ocasión elegida en el catálogo llega puesta
  try { occ.value = (JSON.parse(sessionStorage.getItem('catalogo')) || {}).occ || ''; } catch (e) { /* bloqueado */ }
  if (occ.selectedIndex < 0) occ.value = '';

  function leerZona() {
    zonaSel.value = CARD.zonaElegida();
    if (zonaSel.selectedIndex < 0) zonaSel.value = '';
  }
  leerZona();
  zonaSel.addEventListener('change', function () { CARD.elegirZona(zonaSel.value); });
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) leerZona(); update(); });
  update();
})();
