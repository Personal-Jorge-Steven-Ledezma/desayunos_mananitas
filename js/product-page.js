/**
 * DESAYUNOS MAÑANITAS — Lógica de páginas de producto
 */

document.addEventListener('DOMContentLoaded', () => {

  // ── Scroll progress bar ──────────────────────────────────────
  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress';
  document.body.prepend(progressBar);

  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    const total    = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.width = (scrolled / total * 100) + '%';
  }, { passive: true });

  // ── Intersection Observer para animaciones ───────────────────
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        if (el.tagName === 'LI') {
          const siblings = el.parentElement.querySelectorAll('li');
          const idx = Array.from(siblings).indexOf(el);
          setTimeout(() => el.classList.add('visible'), idx * 80);
        } else {
          el.classList.add('visible');
        }
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll(
    '.related-card'
  ).forEach(el => observer.observe(el));

  // ── Navbar scroll ────────────────────────────────────────────
  const navbar = document.getElementById('navbar');
  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 30);
    }, { passive: true });
  }

  // ── Botón copiar URL ─────────────────────────────────────────
  const copyBtn = document.getElementById('shareCopyBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(window.location.href).then(() => {
        const orig = copyBtn.innerHTML;
        copyBtn.textContent = '✓';
        copyBtn.setAttribute('aria-label', 'Enlace copiado');
        copyBtn.style.background = 'var(--wa-green)';
        copyBtn.style.color = 'white';
        setTimeout(() => {
          copyBtn.innerHTML = orig;
          copyBtn.setAttribute('aria-label', 'Copiar enlace');
          copyBtn.style.background = '';
          copyBtn.style.color = '';
        }, 2000);
      });
    });
  }

  // ── Mobile toggle ────────────────────────────────────────────
  const toggle = document.getElementById('mobileToggle');
  const navLinks = document.getElementById('navLinks');
  if (toggle && navLinks) {
    toggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      toggle.classList.toggle('active', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        toggle.click();
        toggle.focus();
      }
    });
  }

  // Edición de temporada terminada: muestra el aviso (la página se generó antes de la fecha)
  document.querySelectorAll('.product-season-note[data-until]').forEach(el => {
    if (new Date() > new Date(el.dataset.until + 'T23:59:59')) el.hidden = false;
  });

  // ── Galería en el cuerpo ─────────────────────────────────────
  const photos = window.GALLERY_PHOTOS || [];
  if (photos.length === 0) return;

  const galleryMain    = document.getElementById('galleryMain');
  const galleryOpen    = document.getElementById('galleryOpen');
  const galleryMainImg = document.getElementById('galleryMainImg');
  const galleryIdx     = document.getElementById('galleryIdx');
  const galleryPrev    = document.getElementById('galleryPrev');
  const galleryNext    = document.getElementById('galleryNext');
  const thumbs         = document.querySelectorAll('.gallery-thumb');
  const lightbox       = document.getElementById('galleryLightbox');
  const lbImg          = document.getElementById('lightboxImg');
  const lbOverlay      = document.getElementById('lightboxOverlay');
  const lbClose        = document.getElementById('lightboxClose');
  const lbPrev         = document.getElementById('lightboxPrev');
  const lbNext         = document.getElementById('lightboxNext');

  let current = 0;

  function goTo(idx) {
    current = (idx + photos.length) % photos.length;

    if (galleryMainImg) {
      // Cambia cuando la foto nueva ya cargó: así no reaparece la anterior ni queda en blanco
      const target = current;
      const next = new Image();
      next.onload = next.onerror = () => {
        if (target !== current) return;
        galleryMainImg.style.opacity = '0';
        setTimeout(() => {
          galleryMainImg.removeAttribute('srcset');
          galleryMainImg.src = photos[current];
          galleryMainImg.style.opacity = '1';
        }, 150);
      };
      next.src = photos[target];
    }

    if (galleryIdx) galleryIdx.textContent = current + 1;
    if (lbImg)      lbImg.src = photos[current];

    thumbs.forEach((t, i) => {
      t.classList.toggle('active', i === current);
      // Mueve solo la fila de miniaturas, nunca la página
      if (i === current) {
        const row = t.parentElement;
        const left = t.offsetLeft - row.offsetLeft - (row.clientWidth - t.offsetWidth) / 2;
        row.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    });
  }

  // Miniaturas
  thumbs.forEach(t => t.addEventListener('click', () => goTo(+t.dataset.idx)));

  // Flechas de la galería
  galleryPrev && galleryPrev.addEventListener('click', () => goTo(current - 1));
  galleryNext && galleryNext.addEventListener('click', () => goTo(current + 1));

  // Clic en la foto principal → abre lightbox
  galleryMain && galleryMain.addEventListener('click', e => {
    if (e.target.closest('.gallery-arrow')) return;
    if (lightbox) {
      lbImg.src = photos[current];
      lightbox.classList.add('open');
      document.body.style.overflow = 'hidden';
      lbClose && lbClose.focus();
    }
  });

  // Cerrar lightbox
  function closeLightbox() {
    if (!lightbox || !lightbox.classList.contains('open')) return;
    lightbox.classList.remove('open');
    galleryOpen && galleryOpen.focus({ preventScroll: true });
    document.body.style.overflow = '';
  }
  lbClose   && lbClose.addEventListener('click', closeLightbox);
  lbOverlay && lbOverlay.addEventListener('click', closeLightbox);
  lbPrev    && lbPrev.addEventListener('click', () => goTo(current - 1));
  lbNext    && lbNext.addEventListener('click', () => goTo(current + 1));

  // Teclado
  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft')  goTo(current - 1);
    if (e.key === 'ArrowRight') goTo(current + 1);
    if (e.key === 'Escape')     closeLightbox();
  });

  // Con las fotos ampliadas, Tab no se sale de los botones de la ventana
  lightbox && lightbox.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const btns  = Array.from(lightbox.querySelectorAll('button'));
    const first = btns[0], last = btns[btns.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // Swipe táctil
  function addSwipe(el, onLeft, onRight) {
    let sx = 0;
    el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend',   e => {
      const d = sx - e.changedTouches[0].clientX;
      if (Math.abs(d) > 50) d > 0 ? onLeft() : onRight();
    }, { passive: true });
  }
  galleryMain && addSwipe(galleryMain, () => goTo(current + 1), () => goTo(current - 1));
  lightbox    && addSwipe(lightbox,    () => goTo(current + 1), () => goTo(current - 1));

});
