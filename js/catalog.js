/**
 * DESAYUNOS MAÑANITAS — Catálogo
 * Las tarjetas ya vienen escritas en index.html (generate.js): aquí solo se muestran, ocultan,
 * ordenan y se les actualiza el total con domicilio. Nunca se reconstruyen.
 * Los productos con `until` (AAAA-MM-DD) salen del catálogo después de esa fecha.
 */

(function () {
  var PAGE_SIZE = 12;
  var grid = document.getElementById('catalogGrid');
  if (!grid || typeof PRODUCTS === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); };
  var statusEl = $('catalogStatus'), moreBtn = $('catalogMore'), sortSel = $('priceSort');
  var searchEl = $('catalogSearch'), zonaSel = $('catalogZona'), zonaNote = $('catalogZonaNota');
  var occSel = $('catalogOcasion'), maxEl = $('catalogMax'), maxErr = $('catalogMaxError');
  var domEl = $('catalogDomicilio'), panel = $('catalogPanel'), panelBtn = $('catalogPanelBtn');
  var summary = $('catalogResumen'), emptyEl = $('catalogEmpty');
  var filters = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));
  var money = CARD.formatPrice;

  // ── Datos: cada producto vigente con su tarjeta ─────────────────────────
  var items = [];
  Array.from(grid.querySelectorAll('.product-card')).forEach(function (el) {
    var p = PRODUCTS.find(function (x) { return x.id === el.dataset.id; });
    var vigente = p && p.active !== false && !(p.until && new Date() > new Date(p.until + 'T23:59:59'));
    if (!vigente) { el.remove(); return; }
    items.push({ p: p, el: el, texto: (typeof TEXTOS !== 'undefined' && TEXTOS[p.id]) || null, pos: items.length });
  });

  // ── Estado (se conserva al ir a un desayuno y volver) ───────────────────
  var STATE_KEY = 'catalogo';
  var state = { filter: 'all', sort: 'default', all: false, q: '', occ: '', max: '', dom: true, panel: false };
  var zona = CARD.zonaElegida();

  function saveState() {
    try { sessionStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) { /* bloqueado: funciona igual */ }
  }
  function readState() {
    try { return JSON.parse(sessionStorage.getItem(STATE_KEY)) || {}; } catch (e) { return {}; }
  }

  // ── Búsqueda sin tildes ni mayúsculas ───────────────────────────────────
  function norm(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim();
  }
  function indexar(it) {
    if (it.texto_) return;
    var t = it.texto || {};
    it.nombre_ = ' ' + norm(it.p.name);
    it.texto_  = ' ' + norm([it.p.name].concat(it.p.includes, it.p.decoration, t.gancho || '', t.destacados || [], t.intro || '', t.ideal || []).join(' '));
  }
  function hasWords(text, words) {
    return words.every(function (w) {
      // "rosas" también encuentra "rosa"; "cafe" encuentra "Café"
      return text.indexOf(' ' + w) > -1 || (w.length > 3 && /s$/.test(w) && text.indexOf(' ' + w.slice(0, -1)) > -1);
    });
  }

  // ── Presupuesto escrito a mano: "150.000", "$150000", "150 mil" o "150" ──
  function parseMoney(raw) {
    var s = String(raw).trim().toLowerCase();
    if (!s) return { value: null };
    if (!/^\$?\s*\d[\d.,\s]*(mil|cop|pesos)?$/.test(s)) return { error: true };
    var n = Number(s.replace(/\D/g, ''));
    if (/mil$/.test(s) || n < 1000) n *= 1000;
    return n > 0 ? { value: n } : { error: true };
  }

  function inRange(p, filter) {
    if (filter === 'all') return true;
    var parts = filter.split('-');
    return p.price >= (Number(parts[0]) || 0) && p.price <= (parts[1] ? Number(parts[1]) : Infinity);
  }

  function costo(p) {
    var z = CARD.zona(zona);
    return p.price + (z && state.dom ? z.precio : 0);
  }

  // Todo menos el rango de los botones, para que sus contadores digan lo que mostrarían
  function base() {
    var words = norm(state.q).split(' ').filter(Boolean);
    var max = parseMoney(state.max).value || null;
    return items.filter(function (it) {
      if (words.length) { indexar(it); if (!hasWords(it.texto_, words)) return false; }
      if (state.occ && !CARD.esPara(it.texto, state.occ)) return false;
      return !(max && costo(it.p) > max);
    });
  }

  // ── Precio con domicilio en cada tarjeta ────────────────────────────────
  function paintPrices() {
    var z = CARD.zona(zona);
    items.forEach(function (it) {
      it.el.querySelector('.card-price-note').textContent = z ? 'Total estimado ' + money(it.p.price + z.precio) : '+ domicilio';
      it.el.querySelector('.card-order').href = CARD.waUrl(it.p, { zona: zona, ocasion: state.occ });
    });
    zonaNote.hidden = !zona;
    if (z) {
      zonaNote.textContent = 'Domicilio a ' + z.nombre + ': ' + money(z.precio) + '. Puede variar según la dirección exacta.';
    } else if (zona) {
      zonaNote.innerHTML = 'El valor depende de la zona. <a href="' +
        CARD.waAsk('Hola, ¿hacen domicilios a mi zona? Estoy en: ') + '" target="_blank" rel="noopener">Consúltalo por WhatsApp</a>';
    }
    domEl.disabled = !z;
    $('catalogDomicilioTexto').textContent = z ? 'Incluir el domicilio (' + money(z.precio) + ')' : 'Incluir el domicilio (elige municipio)';
  }

  // ── Pintar ──────────────────────────────────────────────────────────────
  function render() {
    var pool = base();
    filters.forEach(function (btn) {
      var on = btn.dataset.filter === state.filter;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.querySelector('.filter-count').textContent =
        pool.filter(function (it) { return inRange(it.p, btn.dataset.filter); }).length;
    });

    var list = pool.filter(function (it) { return inRange(it.p, state.filter); });
    var words = norm(state.q).split(' ').filter(Boolean);
    list.sort(function (a, b) {
      if (state.sort === 'asc'  && a.p.price !== b.p.price) return a.p.price - b.p.price;
      if (state.sort === 'desc' && a.p.price !== b.p.price) return b.p.price - a.p.price;
      // Al buscar, primero los que coinciden en el nombre
      if (words.length && state.sort === 'default') {
        var d = hasWords(b.nombre_, words) - hasWords(a.nombre_, words);
        if (d) return d;
      }
      return a.pos - b.pos;
    });

    var shown = state.all ? list : list.slice(0, PAGE_SIZE);
    items.forEach(function (it) {
      var hide = shown.indexOf(it) === -1;
      if (it.el.hidden !== hide) it.el.hidden = hide;
    });
    // Solo se mueven tarjetas si el orden cambió
    var prev = null;
    list.forEach(function (it) {
      var ref = prev ? prev.nextElementSibling : grid.firstElementChild;
      if (ref !== it.el) grid.insertBefore(it.el, ref);
      prev = it.el;
    });

    var count = list.length === 1 ? '1 desayuno' : list.length + ' desayunos';
    statusEl.textContent = !list.length ? 'Ningún desayuno coincide'
      : shown.length < list.length ? 'Mostrando ' + shown.length + ' de ' + count : count;

    var rest = list.length - shown.length;
    moreBtn.hidden = rest <= 0;
    moreBtn.textContent = 'Ver ' + (rest === 1 ? 'el desayuno restante' : 'los ' + rest + ' desayunos restantes');

    paintSummary();
    paintEmpty(!list.length);
  }

  function paintSummary() {
    var z = CARD.zona(zona), max = parseMoney(state.max).value, parts = [];
    if (state.q.trim()) parts.push('«' + state.q.trim() + '»');
    if (state.occ) parts.push(CARD.ocasion(state.occ).nombre);
    if (max) parts.push('hasta ' + money(max) + (z && state.dom ? ' con domicilio a ' + z.nombre : ' sin contar domicilio'));
    if (state.filter !== 'all') parts.push(filters.find(function (b) { return b.dataset.filter === state.filter; }).firstChild.textContent.trim());
    summary.hidden = !parts.length;
    $('catalogResumenTexto').textContent = parts.join(' · ');
    var n = (state.occ ? 1 : 0) + (max ? 1 : 0);
    $('catalogPanelCount').textContent = n || '';
  }

  function paintEmpty(empty) {
    emptyEl.hidden = !empty;
    if (!empty) return;
    var cheap = items.slice().sort(function (a, b) { return a.p.price - b.p.price; })[0].p;
    var z = CARD.zona(zona);
    $('catalogEmptyTexto').textContent = 'El más económico es ' + cheap.name + ', ' + money(cheap.price) +
      (z ? ' (' + money(cheap.price + z.precio) + ' con domicilio a ' + z.nombre + ').' : ' más domicilio.');
    $('catalogEmptyMax').hidden = !parseMoney(state.max).value;
    $('catalogEmptyWa').href = CARD.waAsk('Hola, busco un desayuno sorpresa' +
      (state.occ ? ' para ' + CARD.ocasion(state.occ).para : '') + (z ? ' en ' + z.nombre : '') +
      (parseMoney(state.max).value ? ' de hasta ' + money(parseMoney(state.max).value) : '') + '. ¿Qué me recomiendan?');
  }

  function change(patch) {
    Object.assign(state, patch);
    if (!('all' in patch)) state.all = false;
    saveState();
    render();
  }

  function openPanel(open) {
    panel.classList.toggle('open', open);
    panelBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function checkMax() {
    var bad = Boolean(parseMoney(maxEl.value).error);
    maxErr.hidden = !bad;
    maxEl.setAttribute('aria-invalid', bad ? 'true' : 'false');
    return !bad;
  }

  function clearAll() {
    searchEl.value = maxEl.value = occSel.value = '';
    checkMax();
    change({ filter: 'all', q: '', occ: '', max: '' });
    paintPrices();
  }

  // ── Controles ───────────────────────────────────────────────────────────
  CARD.OCASIONES.forEach(function (o) {
    // Solo ocasiones que algún desayuno vigente tenga
    if (items.some(function (it) { return CARD.esPara(it.texto, o.id); })) occSel.add(new Option(o.nombre, o.id));
  });

  filters.forEach(function (btn) {
    btn.addEventListener('click', function () { change({ filter: btn.dataset.filter }); });
  });

  var typing;
  searchEl.addEventListener('input', function () {
    clearTimeout(typing);
    typing = setTimeout(function () { change({ q: searchEl.value }); }, 150);
  });
  document.getElementById('catalogForm').addEventListener('submit', function (e) { e.preventDefault(); });

  maxEl.addEventListener('input', function () {
    clearTimeout(typing);
    typing = setTimeout(function () { if (!parseMoney(maxEl.value).error) { checkMax(); change({ max: maxEl.value }); } }, 300);
  });
  maxEl.addEventListener('change', function () {
    clearTimeout(typing);
    var v = parseMoney(maxEl.value).value;
    if (!checkMax()) { change({ max: '' }); return; }
    if (v) maxEl.value = money(v);
    change({ max: maxEl.value });
  });

  occSel.addEventListener('change', function () { change({ occ: occSel.value }); paintPrices(); });
  domEl.addEventListener('change', function () { change({ dom: domEl.checked }); });
  sortSel.addEventListener('change', function () { change({ sort: sortSel.value, all: state.all }); });

  function setZona(id) {
    zona = id;
    zonaSel.value = id;
    paintPrices();
    render();
  }
  zonaSel.addEventListener('change', function () { CARD.elegirZona(zonaSel.value); setZona(zonaSel.value); });

  panelBtn.addEventListener('click', function () {
    state.panel = !panel.classList.contains('open');
    openPanel(state.panel);
    saveState();
  });

  $('catalogLimpiar').addEventListener('click', function () { clearAll(); searchEl.focus({ preventScroll: true }); });
  $('catalogEmptyLimpiar').addEventListener('click', function () { clearAll(); searchEl.focus({ preventScroll: true }); });
  $('catalogEmptyMax').addEventListener('click', function () { openPanel(true); maxEl.focus(); maxEl.select(); });

  moreBtn.addEventListener('click', function () {
    var before = items.filter(function (it) { return !it.el.hidden; }).length;
    change({ all: true });
    // Lleva el foco a la primera tarjeta nueva para no perder el lugar
    var next = grid.children[before] && grid.children[before].querySelector('.card-name a');
    if (next) next.focus({ preventScroll: true });
  });

  // "Ver opciones" de cada ocasión: filtra y el enlace #catalogo hace el salto
  document.querySelectorAll('[data-ocasion]').forEach(function (a) {
    a.addEventListener('click', function () {
      clearAll();
      occSel.value = a.dataset.ocasion;
      change({ occ: a.dataset.ocasion });
      paintPrices();
    });
  });

  // ── Volver desde un desayuno ────────────────────────────────────────────
  grid.addEventListener('click', function (e) {
    var card = e.target.closest('.product-card');
    if (card && !e.target.closest('.card-order')) {
      state.last = card.dataset.id;
      state.kb = e.detail === 0; // abierto con teclado: al volver, el foco sigue en esa tarjeta
      saveState();
    }
  });

  var saved = readState();
  if (filters.some(function (b) { return b.dataset.filter === saved.filter; })) state.filter = saved.filter;
  if (saved.sort === 'asc' || saved.sort === 'desc') state.sort = saved.sort;
  if (typeof saved.q === 'string') state.q = saved.q;
  if (CARD.ocasion(saved.occ)) state.occ = saved.occ;
  if (typeof saved.max === 'string' && !parseMoney(saved.max).error) state.max = saved.max;
  state.dom   = saved.dom !== false;
  state.all   = saved.all === true;
  state.panel = saved.panel === true;

  function syncControls() {
    searchEl.value = state.q;
    maxEl.value    = state.max;
    occSel.value   = state.occ;
    domEl.checked  = state.dom;
    sortSel.value  = state.sort;
    zonaSel.value  = zona;
  }
  syncControls();
  openPanel(state.panel);
  setZona(CARD.zona(zona) || zona === 'otro' ? zona : '');

  // Con "atrás" el navegador recupera la posición; con el enlace "Desayunos" de la ficha no.
  // En ambos casos se vuelve al desayuno que se estaba viendo, no al principio del catálogo.
  if (saved.last) {
    var it = items.find(function (x) { return x.p.id === saved.last; });
    var nav = performance.getEntriesByType('navigation')[0];
    var back = nav && nav.type === 'back_forward';
    var crumb = location.hash === '#catalogo' && nav && nav.type === 'navigate' &&
      document.referrer.indexOf(location.origin + '/productos/') === 0;
    if (it && !it.el.hidden && (back || crumb)) {
      window.addEventListener('load', function () {
        setTimeout(function () {
          var r = it.el.getBoundingClientRect();
          if (r.bottom < 120 || r.top > window.innerHeight - 80) it.el.scrollIntoView({ block: 'center', behavior: 'instant' });
          if (saved.kb) it.el.querySelector('.card-name a').focus({ preventScroll: true });
        }, 0);
      });
    }
    // El siguiente saveState() ya no lleva `last`
    saveState();
  }

  // Al volver atrás el navegador repone lo que tenían los campos; manda el estado guardado,
  // porque el municipio pudo cambiar en la ficha
  window.addEventListener('pageshow', function () {
    if (CARD.zonaElegida() !== zona) setZona(CARD.zonaElegida());
    syncControls();
  });
})();
