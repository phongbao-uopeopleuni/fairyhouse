const REVEAL_TARGETS = [
  '.about-block__content', '.map-embed', '.map-info',
  '.section__meta', '.grid-3 .card',
  '.features-grid .feature-box', '.about-block__list-item',
  '.room-showcase__content',
].join(', ');

// Frames that crop their photo (overflow: hidden), so the photo can zoom inside them.
const PHOTO_FRAMES = [
  '.gallery-item-wrapper', '.card__img-wrapper', '.about-block__img',
  '.room-showcase__media', '.blog-showcase__img-box', '.photo-frame',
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

// Photos below the fold wait slightly zoomed in, then settle when they scroll into view.
export function initPhotoReveal(win) {
  if (!('IntersectionObserver' in win) || reducedMotion(win)) return;
  const armed = new Set();
  const seen = new Set();
  const observer = new win.IntersectionObserver((entries, instance) => {
    let order = 0;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) {
        // Armed only once the observer has reported, so photos stay normal if it never runs.
        if (!seen.has(target)) {
          target.classList.add('photo-armed');
          armed.add(target);
        }
        seen.add(target);
        continue;
      }
      seen.add(target);
      instance.unobserve(target);
      if (!armed.delete(target)) continue;
      target.classList.remove('photo-armed');
      if (reducedMotion(win)) continue;
      // Photos that arrive together follow one another.
      target.style.setProperty('--photo-delay', `${Math.min(order++, 3) * 90}ms`);
      target.classList.add('photo-in');
    }
  }, { threshold: 0.15 });
  win.document.querySelectorAll(PHOTO_FRAMES).forEach(frame => observer.observe(frame));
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
          fade = main.animate(
            [{ opacity: 0.4, scale: 1.05 }, { opacity: 1, scale: 1 }],
            { duration: 600, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
          );
        }
      };
      image.onerror = () => {
        if (current === request) main.removeAttribute('aria-busy');
      };
      image.src = src;
    });
  });
}
