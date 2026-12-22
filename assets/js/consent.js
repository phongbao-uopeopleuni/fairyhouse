/**
 * Hỏi ý kiến khách trước khi bật Google Analytics 4.
 *
 * - Chưa điền GA_MEASUREMENT_ID: không hiện thanh hỏi, không tải gì.
 * - Khách chưa chọn hoặc từ chối: không tải mã của Google.
 * - Khách đồng ý: chỉ tải GA trên tên miền chính, nên Preview/localhost không gửi số liệu.
 */

// Mã của web stream www.fairyshousehue.com (GA4 "Fairy House Website"). Để trống là tắt đo.
export const GA_MEASUREMENT_ID = 'G-7359V5NFE0';

const PRODUCTION_HOST = 'www.fairyshousehue.com';
const STORAGE_KEY = 'fairy-consent';
const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

const TEXT = {
  vi: {
    label: 'Tùy chọn riêng tư',
    message: 'Chúng tôi muốn dùng Google Analytics để biết trang nào và nút liên hệ nào hữu ích. Chỉ bật khi bạn đồng ý.',
    policy: 'Chính sách riêng tư',
    policyUrl: '/chinh-sach-rieng-tu.html',
    decline: 'Từ chối',
    accept: 'Đồng ý',
  },
  en: {
    label: 'Privacy options',
    message: "We'd like to use Google Analytics to learn which pages and contact buttons are useful. It only runs if you agree.",
    policy: 'Privacy policy',
    policyUrl: '/en/chinh-sach-rieng-tu.html',
    decline: 'Decline',
    accept: 'Accept',
  },
};

function readChoice(win) {
  try {
    const saved = JSON.parse(win.localStorage.getItem(STORAGE_KEY));
    const isFresh = Date.now() - saved.at < ONE_YEAR_SECONDS * 1000;
    return isFresh && ['granted', 'denied'].includes(saved.analytics) ? saved.analytics : null;
  } catch {
    return null;
  }
}

function saveChoice(win, analytics) {
  try {
    win.localStorage.setItem(STORAGE_KEY, JSON.stringify({ analytics, at: Date.now() }));
  } catch {
    // Trình duyệt chặn lưu trữ: lựa chọn chỉ có hiệu lực trên trang hiện tại.
  }
}

function startAnalytics(win, id) {
  win[`ga-disable-${id}`] = false;
  if (win.gtag) {
    win.gtag('consent', 'update', { analytics_storage: 'granted' });
    return;
  }
  // Bắt đầu với hàng đợi trống để không gửi bù sự kiện cũ.
  win.dataLayer = [];
  win.gtag = function gtag() { win.dataLayer.push(arguments); };
  win.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  win.gtag('js', new Date());
  win.gtag('config', id, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: ONE_YEAR_SECONDS,
  });
  const script = win.document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  win.document.head.append(script);
}

function stopAnalytics(win, id) {
  win[`ga-disable-${id}`] = true;
  win.gtag?.('consent', 'update', { analytics_storage: 'denied' });
  const domain = win.location.hostname.replace(/^www\./, '');
  for (const cookie of win.document.cookie.split('; ')) {
    const name = cookie.split('=')[0];
    if (!/^_ga(_|$)/.test(name)) continue;
    win.document.cookie = `${name}=; max-age=0; path=/`;
    win.document.cookie = `${name}=; max-age=0; path=/; domain=.${domain}`;
  }
}

export function initConsent(win, id = GA_MEASUREMENT_ID) {
  if (!/^G-[A-Z0-9]+$/.test(id)) return;
  // Trình duyệt đã báo không muốn bị theo dõi: tôn trọng, không hỏi lại.
  if (win.navigator.globalPrivacyControl === true) return;

  const { document } = win;
  const text = TEXT[document.documentElement.lang === 'en' ? 'en' : 'vi'];
  let bar = null;
  let opener = null;

  const apply = (analytics) => {
    win.fairyConsent = { analytics };
    if (win.location.hostname !== PRODUCTION_HOST) return;
    if (analytics === 'granted') startAnalytics(win, id);
    else stopAnalytics(win, id);
  };

  // Màn hình hẹp: đặt thanh ngay trên cụm nút Gọi/Zalo để không che nút.
  const placeBar = () => {
    if (!bar) return;
    const cta = document.querySelector('.floating-cta');
    const isNarrow = win.innerWidth < 768;
    bar.style.bottom = isNarrow && cta
      ? `${Math.round(win.innerHeight - cta.getBoundingClientRect().top + 10)}px`
      : '';
  };

  const closeBar = () => {
    bar.remove();
    bar = null;
    win.removeEventListener('resize', placeBar);
    opener?.focus();
    opener = null;
  };

  const choose = (analytics) => {
    saveChoice(win, analytics);
    apply(analytics);
    closeBar();
  };

  const createButton = (label, analytics) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'consent-bar__btn';
    button.textContent = label;
    button.addEventListener('click', () => choose(analytics));
    return button;
  };

  const createPolicyLink = () => {
    const link = document.createElement('a');
    link.href = text.policyUrl;
    link.textContent = text.policy;
    return link;
  };

  const openBar = () => {
    if (bar) return;
    bar = document.createElement('section');
    bar.className = 'consent-bar';
    bar.setAttribute('aria-label', text.label);
    const message = document.createElement('p');
    message.className = 'consent-bar__text';
    message.append(`${text.message} `, createPolicyLink());
    const actions = document.createElement('div');
    actions.className = 'consent-bar__actions';
    actions.append(createButton(text.decline, 'denied'), createButton(text.accept, 'granted'));
    bar.append(message, actions);
    document.body.append(bar);
    placeBar();
    win.addEventListener('resize', placeBar);
  };

  const footer = document.querySelector('.footer-bottom');
  if (footer) {
    const options = document.createElement('button');
    options.type = 'button';
    options.className = 'consent-options';
    options.textContent = text.label;
    options.addEventListener('click', () => {
      openBar();
      opener = options;
      bar.querySelector('button').focus();
    });
    const line = document.createElement('p');
    line.append(createPolicyLink(), ' · ', options);
    footer.append(line);
  }

  const saved = readChoice(win);
  if (saved) apply(saved);
  else openBar();
}

if (typeof window !== 'undefined') initConsent(window);
