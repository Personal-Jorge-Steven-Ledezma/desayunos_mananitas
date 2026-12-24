// ===== VOLVER ARRIBA =====
const backToTop = document.getElementById('backToTop');
if (backToTop) {
  window.addEventListener('scroll', () => {
    const hide = window.scrollY < window.innerHeight * 2;
    if (backToTop.hidden !== hide) backToTop.hidden = hide;
  }, { passive: true });
}

// ===== WHATSAPP FLOTANTE =====
// En móvil se oculta mientras se ve la portada, que ya tiene su propio enlace a WhatsApp
const waFloat = document.querySelector('.whatsapp-float');
const heroSection = document.querySelector('.hero');
if (waFloat && heroSection && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    waFloat.classList.toggle('is-away', entry.isIntersecting);
  }, { rootMargin: '-82px 0px -40% 0px' }).observe(heroSection);
}

// ===== INTERSECTION OBSERVER (fade-up animations) =====
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry, index) => {
    if (entry.isIntersecting) {
      setTimeout(() => {
        entry.target.classList.add('visible');
      }, index * 80);
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));

// ===== ENLACES INTERNOS =====
// El navegador hace el salto (dirección, historial y desplazamiento suave del CSS);
// aquí solo se lleva el foco al destino, para que el teclado siga desde ahí.
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const id = anchor.getAttribute('href').slice(1);
    if (!id) {
      // "#" solo = inicio, sin dejar un "#" suelto en la dirección
      e.preventDefault();
      window.scrollTo({ top: 0 });
      history.replaceState(null, '', location.pathname + location.search);
      document.querySelector('.navbar a').focus({ preventScroll: true });
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    // Después del salto: el navegador mueve el foco por su cuenta al cambiar de sección
    setTimeout(() => target.focus({ preventScroll: true }), 0);
  });
});

// ===== FAQ ACCORDION =====
document.querySelectorAll('.faq-question').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    const isOpen = item.classList.contains('open');

    // Close all others
    document.querySelectorAll('.faq-item.open').forEach(openItem => {
      openItem.classList.remove('open');
      openItem.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
    });

    // Toggle current
    if (!isOpen) {
      item.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
    }
  });
});
