/**
 * DESAYUNOS MAÑANITAS — Catálogo dinámico
 * Lee PRODUCTS (js/products.js) y renderiza tarjetas compactas en #catalogGrid
 * (js/card.js) con filtro por presupuesto, orden por precio y botón "Ver más".
 * Los productos con `until` (AAAA-MM-DD) salen del catálogo después de esa fecha.
 */

(function () {
  var PAGE_SIZE = 12;
  var grid      = document.getElementById('catalogGrid');
  if (!grid || typeof PRODUCTS === 'undefined') return;

  var statusEl = document.getElementById('catalogStatus');
  var moreBtn  = document.getElementById('catalogMore');
  var filters  = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));

  var activeFilter = 'all';
  var activeSort   = 'default';
  var showAll      = false;

  // Al volver de un desayuno se conserva el filtro, el orden y el "Ver más"
  var STATE_KEY = 'catalogo';
  function saveState() {
    try {
      sessionStorage.setItem(STATE_KEY, JSON.stringify({ filter: activeFilter, sort: activeSort, all: showAll }));
    } catch (e) { /* almacenamiento bloqueado: el catálogo funciona igual */ }
  }
  function readState() {
    try { return JSON.parse(sessionStorage.getItem(STATE_KEY)) || {}; } catch (e) { return {}; }
  }

  function isVisible(p) {
    if (p.active === false) return false;
    if (p.until && new Date() > new Date(p.until + 'T23:59:59')) return false;
    return true;
  }

  function inRange(p, filter) {
    if (filter === 'all') return true;
    var parts = filter.split('-');
    var min = Number(parts[0]) || 0;
    var max = parts[1] ? Number(parts[1]) : Infinity;
    return p.price >= min && p.price <= max;
  }

  function renderCard(p) {
    return CARD.render(p, (window.PHOTOS_MAP && window.PHOTOS_MAP[p.id]) || null,
      typeof TEXTOS !== 'undefined' ? TEXTOS[p.id] : null);
  }

  var available = PRODUCTS.filter(isVisible);

  function updateCounts() {
    filters.forEach(function (btn) {
      var n = available.filter(function (p) { return inRange(p, btn.dataset.filter); }).length;
      var count = btn.querySelector('.filter-count');
      if (count) count.textContent = n;
    });
  }

  function render() {
    var list = available.filter(function (p) { return inRange(p, activeFilter); });

    if (activeSort === 'asc')  list.sort(function (a, b) { return a.price - b.price; });
    if (activeSort === 'desc') list.sort(function (a, b) { return b.price - a.price; });

    grid.style.minHeight = '';   // CLS: libera el espacio reservado

    if (!list.length) {
      grid.innerHTML = '<div class="catalog-empty"><p>No tenemos desayunos en este rango por ahora.</p>' +
        '<button type="button" class="filter-btn" data-reset>Ver todos los desayunos</button></div>';
      grid.querySelector('[data-reset]').addEventListener('click', function () { setFilter('all'); });
      if (statusEl) statusEl.textContent = '';
      if (moreBtn) moreBtn.hidden = true;
      return;
    }

    var shown = showAll ? list : list.slice(0, PAGE_SIZE);
    grid.innerHTML = shown.map(renderCard).join('');

    if (statusEl) {
      statusEl.textContent = shown.length < list.length
        ? 'Mostrando ' + shown.length + ' de ' + list.length + ' desayunos'
        : list.length + (list.length === 1 ? ' desayuno' : ' desayunos');
    }
    if (moreBtn) {
      var rest = list.length - shown.length;
      moreBtn.hidden = rest <= 0;
      moreBtn.textContent = 'Ver ' + (rest === 1 ? 'el desayuno restante' : 'los ' + rest + ' desayunos restantes');
    }
  }

  function markFilter(value) {
    activeFilter = value;
    filters.forEach(function (b) {
      var on = b.dataset.filter === value;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function setFilter(value) {
    showAll = false;
    markFilter(value);
    saveState();
    render();
  }

  filters.forEach(function (btn) {
    btn.addEventListener('click', function () { setFilter(btn.dataset.filter); });
  });

  if (moreBtn) {
    moreBtn.addEventListener('click', function () {
      var first = grid.children.length;
      showAll = true;
      saveState();
      render();
      // Lleva el foco a la primera tarjeta nueva para no perder el lugar
      var next = grid.children[first] && grid.children[first].querySelector('.card-name a');
      if (next) next.focus({ preventScroll: true });
    });
  }

  var sortSel = document.getElementById('priceSort');
  if (sortSel) {
    sortSel.addEventListener('change', function () {
      activeSort = sortSel.value;
      saveState();
      render();
    });
  }

  var saved = readState();
  if (filters.some(function (b) { return b.dataset.filter === saved.filter; })) markFilter(saved.filter);
  if (sortSel) {
    if (saved.sort === 'asc' || saved.sort === 'desc') activeSort = saved.sort;
    sortSel.value = activeSort;
  }
  showAll = saved.all === true;

  updateCounts();
  render();
})();
