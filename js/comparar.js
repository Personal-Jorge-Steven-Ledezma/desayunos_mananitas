/**
 * DESAYUNOS MAÑANITAS — Comparar 2 o 3 desayunos (home)
 * Una ventana nativa (<dialog>) con listas: no agrega botones a las tarjetas.
 * Todo sale de products.js y textos.js; solo se agrupa lo que cada desayuno ya declara.
 */
(function () {
  var dialog = document.getElementById('comparar');
  var openBtn = document.getElementById('compararBtn');
  if (!dialog || !openBtn || !dialog.showModal) { if (openBtn) openBtn.hidden = true; return; }

  var selects = Array.from(dialog.querySelectorAll('select'));
  var out = document.getElementById('compararTabla');
  var ready = false;

  var GRUPOS = [
    ['Preparación principal', /s[aá]ndwich|wrap|croissant|omelette|baguette|chicharr[oó]n|torre de waffles con jam[oó]n/i],
    ['Bebidas',  /bebida|capuccino|\bt[eé]\b|sangr[ií]a|jugo|caf[eé]/i],
    ['Postres y dulces', /torta|cupcake|alfajor|galleta|panqueque|gomitas|gelatina/i],
    ['Para acompañar', /./]
  ];

  function agrupar(p) {
    var g = {};
    p.includes.forEach(function (x) {
      var name = GRUPOS.find(function (r) { return r[1].test(x); })[0];
      (g[name] = g[name] || []).push(x);
    });
    return g;
  }

  function lista(items) {
    return items && items.length
      ? '<ul>' + items.map(function (x) { return '<li>' + CARD.esc(x) + '</li>'; }).join('') + '</ul>' : '<p>No incluye</p>';
  }

  function paint() {
    var ps = selects.map(function (s) { return PRODUCTS.find(function (p) { return p.id === s.value; }); }).filter(Boolean);
    try { sessionStorage.setItem('comparar', JSON.stringify(selects.map(function (s) { return s.value; }))); } catch (e) { /* bloqueado */ }
    // El mismo desayuno no se elige dos veces
    selects.forEach(function (s) {
      Array.from(s.options).forEach(function (o) {
        o.disabled = Boolean(o.value) && o.value !== s.value && selects.some(function (t) { return t.value === o.value; });
      });
    });
    if (!ps.length) { out.innerHTML = '<p class="cmp-hint">Elige al menos dos desayunos para ver sus diferencias.</p>'; return; }

    var z = CARD.zona(CARD.zonaElegida());
    var grupos = ps.map(agrupar);
    var filas = [['Lo que lo distingue', ps.map(function (p) { return lista((TEXTOS[p.id] || {}).destacados); })]]
      .concat(GRUPOS.map(function (g) { return [g[0], grupos.map(function (x) { return lista(x[g[0]]); })]; }))
      .concat([['Decoración', ps.map(function (p) { return '<p>' + CARD.esc(p.decoration) + '</p>'; })]]);

    out.innerHTML = '<div class="cmp-grid" style="--n:' + ps.length + '">' +
      ps.map(function (p) {
        var img = document.querySelector('.product-card[data-id="' + p.id + '"] img');
        return '<div class="cmp-head">' + (img ? '<img src="' + img.getAttribute('src') + '" alt="" width="600" height="800">' : '') +
          '<h3><a href="productos/' + p.id + '/">' + CARD.esc(p.name) + '</a></h3>' +
          '<p class="cmp-price">' + CARD.formatPrice(p.price) + '</p>' +
          '<p class="cmp-total">' + (z ? 'Domicilio a ' + z.nombre + ' ' + CARD.formatPrice(z.precio) + '<br><strong>Total estimado ' + CARD.formatPrice(p.price + z.precio) + '</strong>' : '+ domicilio') + '</p></div>';
      }).join('') + '</div>' +
      filas.map(function (f) {
        return '<section class="cmp-row"><h4>' + f[0] + '</h4><div class="cmp-grid" style="--n:' + ps.length + '">' +
          f[1].map(function (h, i) { return '<div><span class="cmp-who">' + CARD.esc(ps[i].name) + '</span>' + h + '</div>'; }).join('') + '</div></section>';
      }).join('') +
      '<div class="cmp-grid cmp-actions" style="--n:' + ps.length + '">' + ps.map(function (p) {
        return '<a class="card-order" target="_blank" rel="noopener" href="' + CARD.waUrl(p, { zona: z && z.id }) + '" aria-label="Pedir ' + CARD.esc(p.name) + ' por WhatsApp">' + CARD.WA_ICON + 'Pedir</a>';
      }).join('') + '</div>';
  }

  function preparar() {
    if (ready) return;
    ready = true;
    var saved = [];
    try { saved = JSON.parse(sessionStorage.getItem('comparar')) || []; } catch (e) { /* bloqueado */ }
    var vigentes = Array.from(document.querySelectorAll('#catalogGrid .product-card')).map(function (el) { return el.dataset.id; });
    var ps = PRODUCTS.filter(function (p) { return vigentes.indexOf(p.id) > -1; })
      .sort(function (a, b) { return a.name.localeCompare(b.name, 'es'); });
    selects.forEach(function (s, i) {
      ps.forEach(function (p) { s.add(new Option(p.name + ' · ' + CARD.formatPrice(p.price), p.id)); });
      if (vigentes.indexOf(saved[i]) > -1) s.value = saved[i];
      s.addEventListener('change', paint);
    });
  }

  openBtn.addEventListener('click', function () { preparar(); paint(); dialog.showModal(); });
  document.getElementById('compararCerrar').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
})();
