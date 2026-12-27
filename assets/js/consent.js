/**
 * Hỏi ý kiến khách trước khi bật Google Analytics 4.
 *
 * - Chưa điền GA_MEASUREMENT_ID: không hiện thanh hỏi, không tải gì.
 * - Hỏi một lần trong phiên truy cập (cùng tab); không hỏi lại khi chuyển trang hoặc tải lại.
 * - Khách chưa chọn hoặc từ chối: không tải mã của Google.
 * - Khách đồng ý: chỉ tải GA trên tên miền chính, nên Preview/localhost không gửi số liệu.
 */

// Mã của web stream www.fairyshousehue.com (GA4 "Fairy House Website"). Để trống là tắt đo.
export const GA_MEASUREMENT_ID = 'G-7359V5NFE0';

const PRODUCTION_HOST = 'www.fairyshousehue.com';
const SESSION_KEY = 'fairy-consent-session';
const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

const TEXT = {
  vi: {
    label: 'Tùy chọn riêng tư',
    message: 'Fairy’s House xin phép dùng Google Analytics để cải thiện website. Bạn đồng ý chứ?',
    policy: 'Chính sách riêng tư',
    policyUrl: '/chinh-sach-rieng-tu.html',
    decline: 'Từ chối',
    accept: 'Đồng ý',
  },
  en: {
    label: 'Privacy options',
    message: 'May we use Google Analytics to improve our website?',
    policy: 'Privacy policy',
    policyUrl: '/en/chinh-sach-rieng-tu.html',
    decline: 'Decline',
    accept: 'Accept',
  },
};

function readChoice(win) {
  try {
    const saved = win.sessionStorage.getItem(SESSION_KEY);
    return ['granted', 'denied'].includes(saved) ? saved : null;
  } catch {
    return null;
  }
}

function saveChoice(win, analytics) {
  try {
    win.sessionStorage.setItem(SESSION_KEY, analytics);
  } catch {
    // Nếu trình duyệt chặn lưu trữ, chỉ áp dụng lựa chọn trên trang hiện tại.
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

  // Khi cụm nút nằm ở đáy màn hình (dưới 1280px, xem .floating-cta--dock trong style.css):
  // đặt thanh ngay trên cụm nút Gọi/Zalo để không che nút.
  const placeBar = () => {
    if (!bar) return;
    const cta = document.querySelector('.floating-cta');
    const isNarrow = win.innerWidth < 1280;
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
    const title = document.createElement('strong');
    title.textContent = text.label;
    message.append(title, `${text.message} `, createPolicyLink());
    const actions = document.createElement('div');
    actions.className = 'consent-bar__actions';
    actions.append(createButton(text.decline, 'denied'), createButton(text.accept, 'granted'));
    bar.append(message, actions);
    document.body.append(bar);
    placeBar();
    win.addEventListener('resize', placeBar);
  };

  const footerLine = document.querySelector('.footer-privacy');
  if (footerLine) {
    const options = document.createElement('button');
    options.type = 'button';
    options.className = 'consent-options';
    options.textContent = text.label;
    options.addEventListener('click', () => {
      openBar();
      opener = options;
      bar.querySelector('button').focus();
    });
    footerLine.append(' · ', options);
  }

  const restoreChoice = () => {
    const saved = readChoice(win);
    if (saved) {
      if (win.fairyConsent?.analytics !== saved) apply(saved);
      if (bar) closeBar();
      return;
    }
    if (win.location.hostname === PRODUCTION_HOST) {
      if (win.fairyConsent?.analytics === 'granted') stopAnalytics(win, id);
      win[`ga-disable-${id}`] = true;
    }
    win.fairyConsent = { analytics: 'pending' };
    openBar();
  };

  restoreChoice();
  // Back/forward cache có thể giữ lựa chọn cũ của trang trước khi khách đổi ý.
  win.addEventListener('pageshow', event => {
    if (event.persisted) restoreChoice();
  });
}

if (typeof window !== 'undefined') initConsent(window);
