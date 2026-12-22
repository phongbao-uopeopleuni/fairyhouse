// Chạy: node --test tests/cta-tracking.test.mjs (không cần cài thêm gì, không gọi mạng)
import test from 'node:test';
import assert from 'node:assert/strict';
import { getChannel, hasAnalyticsConsent, initCtaTracking } from '../assets/js/cta-tracking.js';
import { initConsent } from '../assets/js/consent.js';

function setup({ consent, gpc, lang = 'vi' } = {}) {
  const handlers = {};
  const win = {
    navigator: { globalPrivacyControl: gpc },
    fairyConsent: consent && { analytics: consent },
    document: {
      documentElement: { lang },
      addEventListener: (type, fn) => { handlers[type] = fn; },
    },
  };
  initCtaTracking(win);
  const fire = (href, { type = 'click', button = 0, at = 0, container = null, conversion = null } = {}) => {
    const link = {
      getAttribute: (name) => name === 'href' ? href : name === 'data-conversion' ? conversion : null,
      closest: (selector) => (selector === 'a[href]' ? link : selector === container ? {} : null),
    };
    handlers[type]({ type, button, timeStamp: at, target: link });
  };
  return { win, fire };
}

const ZALO = 'http://zalo.me/84971045045';

test('nhận đúng kênh của Fairy House', () => {
  assert.equal(getChannel('tel:0971045045'), 'phone');
  assert.equal(getChannel('tel:+84971045045'), 'phone');
  assert.equal(getChannel(ZALO), 'zalo');
  assert.equal(getChannel('https://wa.me/84971045045'), 'whatsapp');
  assert.equal(getChannel('https://m.me/61579428786646'), 'messenger');
  assert.equal(getChannel('mailto:fairyshousehue@gmail.com'), 'email');
});

test('bỏ qua link không phải liên hệ của Fairy House', () => {
  for (const href of ['tel:0900000000', 'http://zalo.me/84900000000', '/phong.html', '',
    'https://www.facebook.com/photo/?fbid=1', 'https://www.google.com/maps/place/Other']) {
    assert.equal(getChannel(href), null, href);
  }
});

test('không ghi gì khi chưa đồng ý, từ chối hoặc bật GPC', () => {
  for (const options of [{}, { consent: 'denied' }, { consent: 'granted', gpc: true }]) {
    const { win, fire } = setup(options);
    fire(ZALO);
    assert.equal(win.dataLayer, undefined);
  }
  assert.equal(hasAnalyticsConsent({}), false);
});

test('không lưu bù lượt bấm trước khi đồng ý, dừng ngay khi rút lại', () => {
  const { win, fire } = setup();
  fire(ZALO, { at: 0 });
  win.fairyConsent = { analytics: 'granted' };
  fire(ZALO, { at: 5000 });
  win.fairyConsent = { analytics: 'denied' };
  fire(ZALO, { at: 10000 });
  assert.equal(win.dataLayer.length, 1);
});

test('sự kiện chỉ có đúng ba nhãn cố định', () => {
  const { win, fire } = setup({ consent: 'granted', lang: 'en' });
  fire(ZALO, { container: '.floating-cta' });
  assert.deepEqual(win.dataLayer, [{
    event: 'cta_click', cta_channel: 'zalo', cta_placement: 'floating', page_language: 'en',
  }]);
});

test('bấm đúp tính một lần, bấm lại sau 1 giây tính tiếp', () => {
  const { win, fire } = setup({ consent: 'granted' });
  fire(ZALO, { at: 0 });
  fire(ZALO, { at: 300 });
  fire(ZALO, { at: 1500 });
  assert.equal(win.dataLayer.length, 2);
});

test('chuột giữa được tính, chuột phải thì không', () => {
  const { win, fire } = setup({ consent: 'granted' });
  fire(ZALO, { type: 'auxclick', button: 2 });
  assert.equal(win.dataLayer, undefined);
  fire(ZALO, { type: 'auxclick', button: 1 });
  assert.equal(win.dataLayer.length, 1);
});

test('có gtag thì gửi qua gtag, không đẩy thêm vào dataLayer', () => {
  const { win, fire } = setup({ consent: 'granted' });
  const calls = [];
  win.gtag = (...args) => calls.push(args);
  fire(ZALO, { container: '.feedback-panel__secondary' });
  assert.deepEqual(calls, [['event', 'cta_click', {
    cta_channel: 'zalo', cta_placement: 'feedback', page_language: 'vi',
  }]]);
  assert.equal(win.dataLayer, undefined);
});

test('chưa có mã GA hợp lệ hoặc khách bật GPC thì không hỏi, không tải gì', () => {
  // Không có document: chạm vào DOM sẽ báo lỗi.
  assert.doesNotThrow(() => initConsent({}, ''));
  assert.doesNotThrow(() => initConsent({}, 'GTM-XXXXXXX'));
  assert.doesNotThrow(() => initConsent({ navigator: { globalPrivacyControl: true } }, 'G-TEST'));
});


test('only explicit room-list booking CTA is counted', () => {
  assert.equal(getChannel('/phong.html', 'booking_cta'), 'booking');
  assert.equal(getChannel('/en/phong.html', 'booking_cta'), 'booking');
  assert.equal(getChannel('/phong.html'), null);
  assert.equal(getChannel('https://example.com/phong.html', 'booking_cta'), null);
  assert.equal(getChannel(ZALO, 'booking_cta'), 'zalo');
  assert.equal(getChannel('https://www.google.com/maps/dir/?api=1&destination=16.4540514,107.5967128'), 'directions');
});

function consentHarness(hostname, initial, lang = 'en', shared = new Map()) {
  let stored = initial ? JSON.stringify({analytics: initial, at: Date.now()}) : null;
  const events = {};
  const children = [];
  const scripts = [];
  const footer = createElement('p');
  function createElement(tag) {
    return {tag, children: [], style: {}, listeners: {},
      append(...items) { this.children.push(...items); },
      setAttribute() {}, addEventListener(event, fn) { this.listeners[event] = fn; },
      remove() {}, querySelector() { return {focus() {}}; }, focus() {},
    };
  }
  const win = {navigator: {}, location: {hostname}, innerWidth: 1000,
    localStorage: {getItem: () => stored, setItem: (_, value) => { stored = value; }},
    sessionStorage: { getItem: key => shared.get(key) ?? null, setItem: (key, value) => shared.set(key, value) },
    addEventListener(type, fn) { events[type] = fn; }, removeEventListener() {},
    document: {documentElement: {lang}, cookie: '', createElement,
      head: {append: node => scripts.push(node)},
      body: {append: node => children.push(node)},
      querySelector: selector => selector === '.footer-privacy' ? footer : null,
    },
  };
  const choose = index => children.at(-1).children[1].children[index].listeners.click();
  const reopen = () => footer.children.at(-1).listeners.click();
  return {win, scripts, children, choose, reopen, restore: () => events.pageshow({persisted: true})};
}

test('production host: no tag before consent, once after grant, revoke and regrant', () => {
  const {win, scripts, choose, reopen} = consentHarness('www.fairyshousehue.com');
  initConsent(win, 'G-TEST');
  assert.equal(scripts.length, 0);
  assert.equal(win.gtag, undefined);
  choose(1);
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=G-TEST');
  assert.equal(win.dataLayer.filter(row => row[0] === 'config').length, 1);
  reopen(); choose(0);
  assert.equal(win.fairyConsent.analytics, 'denied');
  assert.equal(win['ga-disable-G-TEST'], true);
  reopen(); choose(1);
  assert.equal(win['ga-disable-G-TEST'], false);
  assert.equal(scripts.length, 1);
  assert.equal(win.dataLayer.filter(row => row[0] === 'config').length, 1);
});

test('denied, localhost and preview never load Google script', () => {
  for (const [host, index] of [['www.fairyshousehue.com', 0], ['localhost', 1], ['preview.vercel.app', 1]]) {
    const {win, scripts, choose} = consentHarness(host);
    initConsent(win, 'G-TEST');
    choose(index);
    assert.equal(scripts.length, 0);
    assert.equal(win.gtag, undefined);
  }
});


test('ask once per tab session; navigation and reload retain accept or decline', () => {
  for (const choice of ['granted', 'denied']) {
    const shared = new Map();
    const first = consentHarness('www.fairyshousehue.com', 'granted', 'vi', shared);
    initConsent(first.win, 'G-TEST');
    assert.equal(first.children.length, 1);
    assert.equal(first.children[0].children[0].children[0].textContent, 'Tùy chọn riêng tư');
    assert.equal(first.win.fairyConsent.analytics, 'pending');
    assert.equal(first.scripts.length, 0);
    first.choose(choice === 'granted' ? 1 : 0);
    for (const lang of ['vi', 'en', 'en']) {
      const next = consentHarness('www.fairyshousehue.com', null, lang, shared);
      initConsent(next.win, 'G-TEST');
      assert.equal(next.children.length, 0);
      assert.equal(next.win.fairyConsent.analytics, choice);
      assert.equal(next.scripts.length, choice === 'granted' ? 1 : 0);
    }
    const fresh = consentHarness('www.fairyshousehue.com', 'denied', 'en');
    initConsent(fresh.win, 'G-TEST');
    assert.equal(fresh.children.length, 1);
    assert.equal(fresh.win.fairyConsent.analytics, 'pending');
    assert.equal(fresh.scripts.length, 0);
  }
});

test('back/forward restores latest tab choice when guest changes mind', () => {
  const shared = new Map();
  const first = consentHarness('www.fairyshousehue.com', null, 'vi', shared);
  initConsent(first.win, 'G-TEST');
  first.choose(1);
  const second = consentHarness('www.fairyshousehue.com', null, 'en', shared);
  initConsent(second.win, 'G-TEST');
  second.reopen(); second.choose(0);
  first.restore();
  assert.equal(first.win.fairyConsent.analytics, 'denied');
  assert.equal(first.win['ga-disable-G-TEST'], true);
  second.reopen(); second.choose(1);
  first.restore();
  assert.equal(first.win.fairyConsent.analytics, 'granted');
  assert.equal(first.scripts.length, 1);
});

test('unavailable session storage keeps analytics opt-in', () => {
  const page = consentHarness('www.fairyshousehue.com');
  page.win.sessionStorage = { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } };
  initConsent(page.win, 'G-TEST');
  assert.equal(page.scripts.length, 0);
  page.choose(0);
  assert.equal(page.win.fairyConsent.analytics, 'denied');
  assert.equal(page.scripts.length, 0);
});

test('one GA event for every requested CTA channel after consent', () => {
  const {win, fire} = setup({consent: 'granted'});
  const calls = [];
  win.gtag = (...args) => calls.push(args);
  const cases = [
    ['/phong.html', 'booking_cta', 'booking'],
    ['tel:0971045045', null, 'phone'],
    [ZALO, 'booking_cta', 'zalo'],
    ['https://m.me/61579428786646', null, 'messenger'],
    ['https://www.google.com/maps/dir/?api=1&destination=16.4540514,107.5967128', null, 'directions'],
  ];
  cases.forEach(([href, conversion, channel], index) => {
    fire(href, {conversion, at: index * 2000});
    assert.equal(calls.length, index + 1);
    assert.deepEqual(calls[index], ['event', 'cta_click', {cta_channel: channel, cta_placement: 'content', page_language: 'vi'}]);
  });
  win.fairyConsent = {analytics: 'denied'};
  cases.forEach(([href, conversion], index) => fire(href, {conversion, at: 20000 + index * 2000}));
  assert.equal(calls.length, cases.length);
});
