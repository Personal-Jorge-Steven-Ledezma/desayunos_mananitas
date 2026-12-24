/**
 * DESAYUNOS MAÑANITAS — Menú móvil (inicio y páginas de producto)
 * No es una ventana modal: no atrapa el foco, se cierra al salir de él.
 */
(function () {
  var nav    = document.getElementById('navbar');
  var toggle = document.getElementById('mobileToggle');
  var links  = document.getElementById('navLinks');
  if (!nav || !toggle || !links) return;

  function isOpen() { return links.classList.contains('open'); }
  function setMenu(open) {
    links.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }

  toggle.addEventListener('click', function () { setMenu(!isOpen()); });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) { setMenu(false); toggle.focus(); }
  });
  // Tocar fuera o salir con Tab cierra el menú: si no, taparía lo que recibe el foco
  document.addEventListener('click', function (e) { if (isOpen() && !nav.contains(e.target)) setMenu(false); });
  nav.addEventListener('focusout', function (e) {
    if (isOpen() && e.relatedTarget && !nav.contains(e.relatedTarget)) setMenu(false);
  });
  // Al girar la tablet o agrandar la ventana, el menú vuelve a su estado de escritorio
  window.matchMedia('(max-width: 768px)').addEventListener('change', function () { setMenu(false); });

  var scrolled = false;
  window.addEventListener('scroll', function () {
    var now = window.scrollY > 50;
    if (now !== scrolled) { scrolled = now; nav.classList.toggle('scrolled', now); }
  }, { passive: true });
})();
