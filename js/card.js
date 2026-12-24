/**
 * DESAYUNOS MAÑANITAS — Tarifas, ocasiones, mensaje de WhatsApp y tarjeta de producto
 * Lo usan el navegador (catalog.js, comparar.js, pedido.js) y generate.js, que deja las tarjetas
 * escritas en index.html para Google y para las IA que no ejecutan JavaScript.
 */

var CARD = (function () {
  var WA = '573045236602';

  var WA_ICON = '<svg class="wa-svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-.9 1.2-.3.2-.6.1a8.2 8.2 0 0 1-2.4-1.5 9 9 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.6l.4-.5.3-.5v-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.1 1.1 0 0 0-.8.4 3.4 3.4 0 0 0-1 2.5 5.9 5.9 0 0 0 1.2 3.1 13.4 13.4 0 0 0 5.2 4.6c.7.3 1.3.5 1.7.6a4.2 4.2 0 0 0 1.9.1 3.1 3.1 0 0 0 2-1.4 2.5 2.5 0 0 0 .2-1.4c-.1-.2-.3-.2-.6-.4zM12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zM20.5 3.5A11.8 11.8 0 0 0 1.9 17.7L.2 24l6.4-1.7a11.8 11.8 0 0 0 5.4 1.4h.1A11.8 11.8 0 0 0 20.5 3.5z"/></svg>';

  // Separador de miles a mano: toLocaleString cambia según el navegador o la versión de Node
  function formatPrice(n) {
    return '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Domicilios: única fuente. generate.js los copia al home, a las fichas y a llms.txt
  var ZONAS = [
    { id: 'cali',             nombre: 'Cali',             precio: 12000 },
    { id: 'ciudad-del-campo', nombre: 'Ciudad del Campo', precio: 20000 },
    { id: 'jamundi',          nombre: 'Jamundí',          precio: 30000 },
    { id: 'yumbo',            nombre: 'Yumbo',            precio: 35000 },
    { id: 'candelaria',       nombre: 'Candelaria',       precio: 40000 }
  ];

  // Ocasiones del filtro. `ideal` se busca en la lista `ideal` de js/textos.js
  var OCASIONES = [
    { id: 'cumpleanos',  nombre: 'Cumpleaños',              para: 'un cumpleaños',        ideal: /^Cumpleaños|^15 años/ },
    { id: 'aniversario', nombre: 'Aniversario',             para: 'un aniversario',       ideal: /^Aniversarios/ },
    { id: 'amor',        nombre: 'Amor y Amistad o San Valentín', para: 'celebrar el amor', ideal: /^Amor y Amistad|^San Valentín/ },
    { id: 'madre',       nombre: 'Día de la Madre',         para: 'el Día de la Madre',   ideal: /^Día de la Madre/ },
    { id: 'grado',       nombre: 'Grado',                   para: 'un grado',             ideal: /^Grados|^Felicitaciones/ },
    { id: 'ninos',       nombre: 'Niños',                   para: 'un niño o una niña',   ideal: /^Cumpleaños infantiles|^Día del Niño/ },
    { id: 'detalle',     nombre: 'Un detalle porque sí',    para: 'dar un detalle',       ideal: /^Un detalle|^Agradecimientos/ }
  ];

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function zona(id) { return byId(ZONAS, id); }
  function ocasion(id) { return byId(OCASIONES, id); }
  function esPara(texto, ocasionId) {
    var o = ocasion(ocasionId);
    return Boolean(o && texto && (texto.ideal || []).some(function (x) { return o.ideal.test(x); }));
  }

  // Municipio elegido: vale para todo el sitio mientras la pestaña siga abierta
  var zonaMemoria = '';
  function zonaElegida() {
    try { return sessionStorage.getItem('municipio') || ''; } catch (e) { return zonaMemoria; }
  }
  function elegirZona(id) {
    zonaMemoria = id;
    try { id ? sessionStorage.setItem('municipio', id) : sessionStorage.removeItem('municipio'); } catch (e) { /* bloqueado */ }
  }

  /**
   * Enlace de pedido. Lo que el cliente ya eligió va lleno; lo demás queda como plantilla
   * para completar en WhatsApp. `d` = { zona, ocasion, fecha, hora, mensaje }, todo opcional.
   */
  function waUrl(p, d) {
    d = d || {};
    var z = zona(d.zona), o = ocasion(d.ocasion);
    var lines = [
      'Hola, quiero pedir el ' + p.name + (o ? ' para ' + o.para : '') + '.',
      '',
      'Desayuno: ' + formatPrice(p.price),
      'Municipio: ' + (z ? z.nombre : '')
    ];
    if (z) lines.push('Domicilio estimado: ' + formatPrice(z.precio), 'Total estimado: ' + formatPrice(p.price + z.precio));
    lines.push(
      'Barrio: ',
      'Fecha deseada: ' + (d.fecha || ''),
      d.hora ? 'Hora deseada: ' + d.hora : 'Hora o franja (5:30–11:00 a.m. o 2:00–4:30 p.m.): ',
      'Mensaje para la tarjeta: ' + (d.mensaje || ''),
      '',
      '¿Me confirman disponibilidad y valor final?'
    );
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  // Pregunta general (sin producto): asesoría, otras zonas, condiciones
  function waAsk(text) {
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
  }

  function render(p, photo, texto) {
    var href   = p.waOnly ? waUrl(p) : 'productos/' + p.id + '/';
    var tgtRel = p.waOnly ? ' target="_blank" rel="noopener"' : '';
    var extras = (texto && texto.destacados) || [];

    var visual = photo
      ? '<img src="' + photo + '" class="card-photo" alt="' + esc(p.name) + ', desayuno sorpresa a domicilio en Cali" loading="lazy" decoding="async">'
      : '<div class="card-gradient" style="background:' + p.gradient + '"></div><div class="card-emoji" aria-hidden="true">' + p.emoji + '</div>';

    return [
      '<article class="product-card" data-id="' + p.id + '">',
        '<a href="' + href + '"' + tgtRel + ' class="card-visual" tabindex="-1" aria-hidden="true">',
          visual,
          p.badge ? '<span class="card-badge">' + esc(p.badge) + '</span>' : '',
        '</a>',
        '<div class="card-body">',
          '<h3 class="card-name"><a href="' + href + '"' + tgtRel + '>' + esc(p.name) + '</a></h3>',
          '<p class="card-summary">' + esc(texto ? texto.gancho : p.includes.join(' · ')) + '</p>',
          extras.length ? '<ul class="card-extras">' + extras.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '',
          '<div class="card-footer">',
            '<div class="card-price-wrap">',
              '<span class="card-price">' + formatPrice(p.price) + '</span>',
              '<span class="card-price-note">+ domicilio</span>',
            '</div>',
            '<a href="' + waUrl(p) + '" class="card-order" target="_blank" rel="noopener" aria-label="Pedir ' + esc(p.name) + ' por WhatsApp">' + WA_ICON + 'Pedir</a>',
          '</div>',
        '</div>',
      '</article>',
    ].join('');
  }

  return {
    WA: WA, WA_ICON: WA_ICON, ZONAS: ZONAS, OCASIONES: OCASIONES,
    zona: zona, ocasion: ocasion, esPara: esPara, zonaElegida: zonaElegida, elegirZona: elegirZona,
    formatPrice: formatPrice, esc: esc, waUrl: waUrl, waAsk: waAsk, render: render
  };
})();

if (typeof module !== 'undefined') module.exports = CARD;
