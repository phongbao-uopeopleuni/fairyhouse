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
  const fire = (href, { type = 'click', button = 0, at = 0, container = null } = {}) => {
    const link = {
      getAttribute: () => href,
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
