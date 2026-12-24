// ===== TESTIMONIOS =====
// Avanzan solo cuando la persona quiere: flechas, puntos o deslizando (WCAG 2.2.2)
(function() {
  const track = document.getElementById('testimonialTrack');
  const dotsContainer = document.getElementById('testimonialDots');
  const prevBtn = document.getElementById('prevTestimonial');
  const nextBtn = document.getElementById('nextTestimonial');

  if (!track || !dotsContainer) return;

  const cards = track.querySelectorAll('.testimonial-card');
  const total = cards.length;
  let current = 0;

  // Create dots
  for (let i = 0; i < total; i++) {
    const dot = document.createElement('button');
    dot.className = 'testimonial-dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('aria-label', 'Testimonio ' + (i + 1));
    dot.addEventListener('click', () => goTo(i));
    dotsContainer.appendChild(dot);
  }

  function goTo(index) {
    current = index;
    if (current < 0) current = total - 1;
    if (current >= total) current = 0;
    track.style.transform = 'translateX(calc(-' + current + ' * (100% + 24px)))';
    dotsContainer.querySelectorAll('.testimonial-dot').forEach((d, i) => {
      d.classList.toggle('active', i === current);
      if (i === current) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
    // Los que quedan fuera de la vista no se leen ni reciben foco
    cards.forEach((c, i) => { c.inert = i !== current; });
  }

  prevBtn.addEventListener('click', () => {
    goTo(current - 1);
  });
  nextBtn.addEventListener('click', () => {
    goTo(current + 1);
  });

  // Touch/swipe support
  let startX = 0;
  let isDragging = false;

  track.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
    isDragging = true;
  }, { passive: true });

  track.addEventListener('touchend', (e) => {
    if (!isDragging) return;
    const diff = startX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      diff > 0 ? goTo(current + 1) : goTo(current - 1);
      }
    isDragging = false;
  }, { passive: true });

  goTo(0);
})();
