/**
 * DESAYUNOS MAÑANITAS — Tarjeta de producto
 * La usan js/catalog.js (navegador) y generate.js (deja el catálogo escrito en index.html,
 * para Google y para las IA que no ejecutan JavaScript).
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

  // Mensaje con los datos que siempre hay que preguntar: así el pedido llega completo
  function waUrl(p) {
    var msg = 'Hola, quiero pedir el ' + p.name + ' (' + formatPrice(p.price) + ' + domicilio).\n\n' +
      'Fecha de entrega: \n' +
      'Franja (5:30–11:00 a.m. o 2:00–4:30 p.m.): \n' +
      'Barrio o municipio: \n' +
      'Mensaje para la tarjeta: ';
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }

  function render(p, photo, texto) {
    var href   = p.waOnly ? waUrl(p) : 'productos/' + p.id + '/';
    var tgtRel = p.waOnly ? ' target="_blank" rel="noopener"' : '';
    var extras = (texto && texto.destacados) || [];

    var visual = photo
      ? '<img src="' + photo + '" class="card-photo" alt="' + esc(p.name) + ', desayuno sorpresa a domicilio en Cali" loading="lazy" decoding="async">'
      : '<div class="card-gradient" style="background:' + p.gradient + '"></div><div class="card-emoji" aria-hidden="true">' + p.emoji + '</div>';

    return [
      '<article class="product-card">',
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

  return { WA: WA, WA_ICON: WA_ICON, formatPrice: formatPrice, esc: esc, waUrl: waUrl, render: render };
})();

if (typeof module !== 'undefined') module.exports = CARD;
