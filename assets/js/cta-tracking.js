/**
 * Đo lượt bấm liên hệ theo kênh (gọi, Zalo, WhatsApp, Messenger, ...).
 *
 * - Chỉ ghi khi window.fairyConsent.analytics === 'granted'. Mặc định là không ghi,
 *   và lượt bấm trước khi khách đồng ý không được lưu lại để gửi sau.
 * - Chỉ ghi ba nhãn cố định: kênh, vị trí, ngôn ngữ trang. Không ghi URL đích,
 *   chữ trên nút, số điện thoại hay bất kỳ thông tin nào của khách.
 * - Tệp này không tự tải dịch vụ nào. Có gtag (xem consent.js) thì gửi qua gtag,
 *   không thì chỉ thêm vào window.dataLayer trong trang.
 */

const REPEAT_WINDOW_MS = 1000;

// Chỉ nhận đúng địa chỉ của Fairy's House, nên link của nơi khác không bị tính nhầm.
const CHANNELS = [
  ['phone', /^tel:(\+84|0)971045045$/],
  ['zalo', /^https?:\/\/zalo\.me\/84971045045\/?$/],
  ['whatsapp', /^https:\/\/wa\.me\/84971045045\/?$/],
  ['messenger', /^https:\/\/(m\.me\/61579428786646|www\.facebook\.com\/messages\/e2ee\/t\/1405063224504273)\/?$/],
  ['facebook', /^https:\/\/www\.facebook\.com\/profile\.php\?id=61579428786646$/],
  ['email', /^mailto:fairyshousehue@gmail\.com$/],
  ['directions', /^https:\/\/www\.google\.com\/maps\/(dir\/\?api=1&destination=16\.4540514,107\.5967128$|place\/19\+)/],
];

const PLACEMENTS = [
  ['floating', '.floating-cta'],
  ['header', '.header'],
  ['footer', '.footer'],
  ['hero', '.hero__ctas, [data-cta-placement="hero"]'],
  ['room_widget', '.booking-widget__ctas'],
  // Khối góp ý: gồm cả nút góp ý và nút liên hệ, không phải CTA hỏi phòng.
  ['feedback', '.feedback-panel__secondary'],
  ['room_card', '.card__actions, .room-showcase__actions'],
];

export function getChannel(href, conversion) {
  // Chỉ các CTA điều hướng xem phòng được đánh dấu rõ mới tính ý định đặt phòng.
  if (conversion === 'booking_cta' && /^\/(?:en\/)?phong\.html$/.test(href || '')) return 'booking';
  const match = CHANNELS.find(([, pattern]) => pattern.test(href || ''));
  return match ? match[0] : null;
}

export function getPlacement(link) {
  const match = PLACEMENTS.find(([, selector]) => link.closest(selector));
  return match ? match[0] : 'content';
}

export function hasAnalyticsConsent(win) {
  if (win.navigator?.globalPrivacyControl === true) return false;
  return win.fairyConsent?.analytics === 'granted';
}

export function initCtaTracking(win) {
  const { document } = win;
  let lastKey = '';
  let lastTime = -Infinity;

  const onClick = (event) => {
    // auxclick cũng phát cho chuột phải; chỉ nhận chuột giữa (mở tab mới).
    if (event.type === 'auxclick' && event.button !== 1) return;
    const link = event.target?.closest?.('a[href]');
    const channel = link && getChannel(link.getAttribute('href'), link.getAttribute('data-conversion'));
    if (!channel || !hasAnalyticsConsent(win)) return;

    const placement = getPlacement(link);
    const key = `${channel}|${placement}`;
    if (key === lastKey && event.timeStamp - lastTime < REPEAT_WINDOW_MS) return;
    lastKey = key;
    lastTime = event.timeStamp;

    const labels = {
      cta_channel: channel,
      cta_placement: placement,
      page_language: document.documentElement.lang === 'en' ? 'en' : 'vi',
    };
    if (win.gtag) {
      win.gtag('event', 'cta_click', labels);
      return;
    }
    win.dataLayer = win.dataLayer || [];
    win.dataLayer.push({ event: 'cta_click', ...labels });
  };

  // Capture để không bị stopPropagation ở các thành phần khác chặn mất.
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);
}

if (typeof window !== 'undefined') initCtaTracking(window);
