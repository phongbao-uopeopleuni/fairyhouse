import test from 'node:test';
import assert from 'node:assert/strict';
import { initScrollReveal, initPhotoReveal, initRoomGallery } from '../assets/js/motion.js';

test('scroll reveal is visible by default and triggers once when visible', () => {
  const added = [], observed = [], unobserved = [];
  const target = { classList: { add: name => added.push(name) } };
  let callback;
  const win = {
    matchMedia: () => ({ matches: false }),
    document: { querySelectorAll: () => [target] },
    IntersectionObserver: class {
      constructor(fn) { callback = fn; }
      observe(el) { observed.push(el); }
      unobserve(el) { unobserved.push(el); }
    },
  };
  initScrollReveal(win);
  assert.deepEqual(observed, [target]);
  assert.deepEqual(added, []);
  const instance = { unobserve: el => unobserved.push(el) };
  callback([{ target, isIntersecting: false }], instance);
  assert.deepEqual(added, []);
  callback([{ target, isIntersecting: true }], instance);
  assert.deepEqual(added, ['motion-reveal']);
  assert.deepEqual(unobserved, [target]);
});

test('no observer or reduced motion leaves content alone', () => {
  assert.doesNotThrow(() => initScrollReveal({}));
  assert.doesNotThrow(() => initScrollReveal({
    IntersectionObserver: class { constructor() { throw Error('must not observe'); } },
    matchMedia: () => ({ matches: true }),
  }));
});

function photos(count) {
  const frames = Array.from({ length: count }, () => {
    const classes = new Set(), style = {};
    return {
      classes, style: { setProperty: (key, value) => { style[key] = value; } }, vars: style,
      classList: { add: name => classes.add(name), remove: name => classes.delete(name) },
    };
  });
  const unobserved = [];
  let callback;
  const win = {
    reduced: false,
    matchMedia: () => ({ matches: win.reduced }),
    document: { querySelectorAll: () => frames },
    IntersectionObserver: class { constructor(fn) { callback = fn; } observe() {} },
  };
  initPhotoReveal(win);
  const report = (...entries) => callback(
    entries.map(([index, isIntersecting]) => ({ target: frames[index], isIntersecting })),
    { unobserve: el => unobserved.push(el) },
  );
  return { win, frames, report, unobserved };
}

test('photos: on-screen ones are untouched, later ones settle once and in order', () => {
  const { frames, report, unobserved } = photos(3);
  assert.ok(frames.every(frame => frame.classes.size === 0));
  report([0, true], [1, false], [2, false]);
  assert.deepEqual(frames.map(frame => [...frame.classes]), [[], ['photo-armed'], ['photo-armed']]);
  report([1, true], [2, true]);
  assert.deepEqual(frames.map(frame => [...frame.classes]), [[], ['photo-in'], ['photo-in']]);
  assert.deepEqual(frames.map(frame => frame.vars['--photo-delay']), [undefined, '0ms', '90ms']);
  assert.deepEqual(unobserved, frames);
});

test('photos: reduced motion never arms, and switching it on later just shows the photo', () => {
  assert.doesNotThrow(() => initPhotoReveal({}));
  assert.doesNotThrow(() => initPhotoReveal({
    IntersectionObserver: class { constructor() { throw Error('must not observe'); } },
    matchMedia: () => ({ matches: true }),
  }));
  const { win, frames, report } = photos(1);
  report([0, false]);
  win.reduced = true;
  report([0, true]);
  assert.deepEqual([...frames[0].classes], []);
});

function gallery(reduced = false) {
  const images = [], clicks = [], attributes = { src: 'first.jpg', alt: 'First' }, animations = [];
  const main = {
    referrerPolicy: 'no-referrer',
    setAttribute: (key, value) => { attributes[key] = value; },
    removeAttribute: key => { delete attributes[key]; },
    animate: (...args) => { animations.push(args); return { cancel() {} }; },
  };
  const thumbs = ['first', 'second', 'third'].map((name, index) => {
    let active = index === 0;
    return {
      attributes: {},
      classList: { contains: () => active, toggle: (_, value) => { active = value; } },
      setAttribute(key, value) { this.attributes[key] = value; },
      getAttribute: () => name + '.jpg',
      querySelector: () => ({ getAttribute: () => name }),
      addEventListener: (_, handler) => clicks.push(handler),
    };
  });
  initRoomGallery({
    document: { getElementById: () => main, querySelectorAll: () => thumbs },
    matchMedia: () => ({ matches: reduced }),
    Image: class { constructor() { images.push(this); } },
  }, () => {});
  return { images, clicks, attributes, thumbs, animations };
}

test('keep previous photo visible while loading; rapid clicks select latest photo', () => {
  const {images, clicks, attributes, thumbs, animations} = gallery();
  clicks[1]();
  assert.equal(attributes.src, 'first.jpg');
  assert.equal(attributes['aria-busy'], 'true');
  clicks[2]();
  images[0].onload();
  assert.equal(attributes.src, 'first.jpg');
  images[1].onload();
  assert.equal(attributes.src, 'third.jpg');
  assert.equal(attributes.alt, 'third');
  assert.equal(attributes['aria-busy'], undefined);
  assert.deepEqual(thumbs.map(t => t.attributes['aria-pressed']), ['false', 'false', 'true']);
  assert.equal(animations.length, 1);
});

test('failed image and cancellation preserve current photo; reduced motion skips fade', () => {
  const {images, clicks, attributes, thumbs, animations} = gallery(true);
  clicks[1](); images[0].onerror();
  assert.equal(attributes.src, 'first.jpg');
  assert.equal(attributes['aria-busy'], undefined);
  clicks[2](); clicks[0](); images[1].onload();
  assert.equal(attributes.src, 'first.jpg');
  clicks[1](); images[2].onload();
  assert.equal(attributes.src, 'second.jpg');
  assert.deepEqual(thumbs.map(t => t.attributes['aria-pressed']), ['false', 'true', 'false']);
  assert.equal(animations.length, 0);
});
