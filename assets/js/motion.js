const REVEAL_TARGETS = [
  '.about-block__img', '.about-block__content', '.map-embed', '.map-info',
  '.testimonial-slider-wrapper', '.section__meta', '.grid-3 .card',
  '.features-grid .feature-box', '.about-block__list-item',
  '.room-showcase__media', '.room-showcase__content', '.gallery-item-wrapper',
].join(', ');

const reducedMotion = win => win.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initScrollReveal(win) {
  if (!('IntersectionObserver' in win) || reducedMotion(win)) return;
  const observer = new win.IntersectionObserver((entries, instance) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!reducedMotion(win)) entry.target.classList.add('motion-reveal');
      instance.unobserve(entry.target);
    }
  }, { threshold: 0.01 });
  // Content is visible by default, including if the observer or JS fails.
  win.document.querySelectorAll(REVEAL_TARGETS).forEach(element => observer.observe(element));
}

export function initRoomGallery(win, makeKeyboardButton) {
  const main = win.document.getElementById('gallery-main');
  const thumbs = win.document.querySelectorAll('.room-gallery__thumb');
  if (!main || !thumbs.length) return;

  let request = 0;
  let fade;
  thumbs.forEach(thumb => {
    makeKeyboardButton(thumb);
    thumb.setAttribute('aria-pressed', String(thumb.classList.contains('room-gallery__thumb--active')));
    thumb.addEventListener('click', () => {
      const src = thumb.getAttribute('data-large-img');
      if (!src) return;
      const current = ++request;
      if (thumb.classList.contains('room-gallery__thumb--active')) {
        main.removeAttribute('aria-busy');
        return;
      }

      // Keep the previous photo visible until the selected photo loads.
      main.setAttribute('aria-busy', 'true');
      const image = new win.Image();
      image.referrerPolicy = main.referrerPolicy;
      image.onload = () => {
        if (current !== request) return;
        fade?.cancel();
        main.setAttribute('src', src);
        main.setAttribute('alt', thumb.querySelector('img')?.getAttribute('alt') || '');
        main.removeAttribute('aria-busy');
        thumbs.forEach(item => {
          const active = item === thumb;
          item.classList.toggle('room-gallery__thumb--active', active);
          item.setAttribute('aria-pressed', String(active));
        });
        if (!reducedMotion(win) && main.animate) {
          fade = main.animate([{ opacity: 0.75 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
        }
      };
      image.onerror = () => {
        if (current === request) main.removeAttribute('aria-busy');
      };
      image.src = src;
    });
  });
}
