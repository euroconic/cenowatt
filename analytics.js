'use strict';
/* Cenowatt analytics adapter (GA4 G-XLFF85ESQ1).
   - Nothing from Google is loaded and nothing is sent before an explicit "accept".
   - Only origin + pathname are sent as page_location/page_referrer: no query string, no #fragment
     (shared calculator scenarios live in the fragment).
   - Event parameters are limited to a fixed allowlist of page types and link placements.
     Form fields, calculator values and free text are never read or sent.
   - No fingerprinting: the only identifier is the GA cookie created after consent. */
(() => {
  const MEASUREMENT_ID = 'G-XLFF85ESQ1';
  const CONSENT_KEY = 'cenowatt.analytics.consent.v1';
  const EXCLUDE_KEY = 'cenowatt.analytics.exclude';
  const CONSENT_MAX_AGE_MS = 365 * 24 * 3600 * 1000;
  const ENGAGED_MS = 30000;
  const ALLOWED_EVENTS = ['calculator_started', 'calculator_completed', 'scenario_shared', 'guide_to_calculator', 'enquiry_started', 'engaged_visit'];
  const SERVER_ONLY_EVENTS = ['enquiry_submitted', 'partner_accepted', 'quote_sent', 'installation_paid'];
  const GUIDE_PREFIXES = ['/dotacje/', '/samochody/', '/aktualnosci/', '/energia/polska/'];
  const BOT_UA = /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|pingdom|phantomjs|puppeteer|playwright|selenium|prerender|facebookexternalhit|preview/i;

  const store = {
    get(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { window.localStorage.setItem(key, value); } catch (e) {} },
    remove(key) { try { window.localStorage.removeItem(key); } catch (e) {} }
  };

  // Staff opt-out: ?cw_analytics=off stores the exclusion on this browser, ?cw_analytics=on removes it.
  try {
    const flag = new URLSearchParams(location.search).get('cw_analytics');
    if (flag === 'off') store.set(EXCLUDE_KEY, '1');
    if (flag === 'on') store.remove(EXCLUDE_KEY);
  } catch (e) {}

  // Local automated tests only: a loopback host may opt in with this key so the consent flow can be exercised.
  function localTestOptIn() {
    const host = location.hostname;
    return (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') && store.get('cenowatt.analytics.localTest') === '1';
  }

  function exclusionReason() {
    if (store.get(EXCLUDE_KEY) === '1') return 'staff_or_test';
    if (localTestOptIn()) return null;
    const host = location.hostname;
    if (location.protocol === 'file:') return 'local_file';
    if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1' || host === '' || /\.local$/.test(host)) return 'localhost';
    if (navigator.webdriver === true) return 'automated_browser';
    if (BOT_UA.test(navigator.userAgent || '')) return 'bot';
    if (navigator.globalPrivacyControl === true) return 'global_privacy_control';
    return null;
  }

  function readConsent() {
    const raw = store.get(CONSENT_KEY);
    if (!raw) return null;
    try {
      const value = JSON.parse(raw);
      if ((value.state === 'granted' || value.state === 'denied') && typeof value.at === 'number' && Date.now() - value.at < CONSENT_MAX_AGE_MS) return value.state;
    } catch (e) {}
    return null;
  }
  function writeConsent(state) { store.set(CONSENT_KEY, JSON.stringify({ state, at: Date.now() })); }

  function cleanUrl(value) {
    try { const u = new URL(value, location.href); return u.origin + u.pathname; } catch (e) { return ''; }
  }
  function pageContext() {
    const ctx = { page_location: cleanUrl(location.href), page_title: document.title };
    if (document.referrer) ctx.page_referrer = cleanUrl(document.referrer);
    return ctx;
  }
  function sitePath() {
    let path = location.pathname;
    const marker = path.indexOf('/cenowatt/');
    if (marker === 0) path = path.slice('/cenowatt'.length);
    return path.replace(/index\.html$/, '');
  }
  function pageType() {
    const path = sitePath();
    if (path.indexOf('/kalkulator/') === 0) return 'calculator';
    if (path.indexOf('/demo/') === 0) return 'demo';
    if (GUIDE_PREFIXES.some(p => path.indexOf(p) === 0)) return 'guide';
    if (path.indexOf('/kraje/') === 0) return 'country';
    if (path === '/' || path === '') return 'home';
    return 'other';
  }

  let loaded = false;
  let active = false;
  const pending = [];
  const sentOnce = new Set();

  function gtag() { window.dataLayer.push(arguments); }

  function applySanitizedLocation() {
    if (!loaded) return;
    gtag('set', pageContext());
  }

  function loadGoogleTag() {
    if (loaded) return;
    loaded = true;
    window['ga-disable-' + MEASUREMENT_ID] = false;
    window.dataLayer = window.dataLayer || [];
    // Advertising features stay off regardless of property defaults.
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('set', 'allow_google_signals', false);
    gtag('set', 'allow_ad_personalization_signals', false);
    gtag('set', pageContext());
    gtag('js', new Date());
    gtag('config', MEASUREMENT_ID, Object.assign({
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      ignore_referrer: false
    }, pageContext()));
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(MEASUREMENT_ID);
    script.setAttribute('data-cenowatt-analytics', 'gtag');
    document.head.appendChild(script);
    // Keep the sanitized location current when the page rewrites its URL (history API, fragments).
    for (const method of ['pushState', 'replaceState']) {
      const original = history[method];
      if (typeof original !== 'function') continue;
      history[method] = function () { const result = original.apply(this, arguments); applySanitizedLocation(); return result; };
    }
    window.addEventListener('hashchange', applySanitizedLocation);
    window.addEventListener('popstate', applySanitizedLocation);
  }

  function transmit(name, params) {
    gtag('event', name, Object.assign({}, pageContext(), params || {}));
  }

  function track(name, params, once) {
    if (ALLOWED_EVENTS.indexOf(name) === -1 || SERVER_ONLY_EVENTS.indexOf(name) !== -1) return false;
    if (exclusionReason() || readConsent() !== 'granted') {
      if (readConsent() === null && !exclusionReason()) pending.push([name, params, once]);
      return false;
    }
    if (once) { if (sentOnce.has(name)) return false; sentOnce.add(name); }
    if (!active) { pending.push([name, params, false]); return false; }
    transmit(name, params);
    return true;
  }

  function activate() {
    if (exclusionReason() || readConsent() !== 'granted') return;
    loadGoogleTag();
    active = true;
    if (!sentOnce.has('page_view')) { sentOnce.add('page_view'); transmit('page_view'); }
    while (pending.length) { const [name, params, once] = pending.shift(); track(name, params, once); }
    startEngagementClock();
  }

  function deactivate() {
    active = false;
    pending.length = 0;
    window['ga-disable-' + MEASUREMENT_ID] = true;
    // Remove GA cookies (_ga, _ga_<stream>, _gid) for this host and its parent domains.
    const names = document.cookie.split(';').map(c => c.trim().split('=')[0]).filter(n => n === '_ga' || n === '_gid' || n.indexOf('_ga_') === 0);
    const host = location.hostname;
    const domains = ['', host, '.' + host];
    const parts = host.split('.');
    if (parts.length > 2) domains.push('.' + parts.slice(-2).join('.'));
    const paths = ['/', '/cenowatt', '/cenowatt/'];
    for (const name of names) for (const domain of domains) for (const path of paths) {
      document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=' + path + (domain ? '; domain=' + domain : '');
    }
  }

  // Engagement for the plan's MAU definition: 30 s of visible time on the page.
  let visibleMs = 0;
  let visibleSince = null;
  let engagementTimer = null;
  let clockStarted = false;
  let interactionReason = null;
  function engagedByInteraction(reason) { interactionReason = reason; visibleMs = ENGAGED_MS; checkEngagement(); }
  function checkEngagement() {
    if (visibleSince !== null) { visibleMs += Date.now() - visibleSince; visibleSince = Date.now(); }
    if (visibleMs >= ENGAGED_MS && active) track('engaged_visit', { engagement_reason: interactionReason || 'time_30s' }, true);
  }
  function startEngagementClock() {
    if (clockStarted) { checkEngagement(); return; }
    clockStarted = true;
    if (document.visibilityState !== 'hidden') visibleSince = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { if (visibleSince !== null) visibleMs += Date.now() - visibleSince; visibleSince = null; }
      else visibleSince = Date.now();
      checkEngagement();
    });
    engagementTimer = setInterval(checkEngagement, 5000);
    checkEngagement();
  }

  // ---- Site events -------------------------------------------------------
  function bindCalculator() {
    const form = document.getElementById('energy-calculator');
    if (!form) return;
    let userActed = false;
    const onUserAction = () => {
      if (!userActed) { userActed = true; track('calculator_started', { page_type: 'calculator' }, true); }
      // The calculator renders its result synchronously; read the outcome after its own handlers.
      setTimeout(() => {
        const results = document.getElementById('calc-results');
        const error = document.getElementById('calc-error');
        if (userActed && results && !results.hidden && (!error || error.hidden)) {
          track('calculator_completed', { page_type: 'calculator' }, true);
          engagedByInteraction('calculation');
        }
      }, 0);
    };
    form.addEventListener('input', event => { if (event.isTrusted) onUserAction(); });
    form.addEventListener('change', event => { if (event.isTrusted) onUserAction(); });
    form.addEventListener('submit', event => { if (event.isTrusted) onUserAction(); });
    const example = document.getElementById('calc-example');
    if (example) example.addEventListener('click', event => { if (event.isTrusted) onUserAction(); });
    const share = document.getElementById('share-create');
    if (share) share.addEventListener('click', event => {
      if (!event.isTrusted) return;
      setTimeout(() => {
        const wrap = document.getElementById('share-url-wrap');
        const field = document.getElementById('share-url');
        if (wrap && !wrap.hidden && field && field.value) track('scenario_shared', { page_type: 'calculator' });
      }, 0);
    });
  }

  function bindGuideLinks() {
    if (pageType() !== 'guide') return;
    const main = document.getElementById('main') || document.querySelector('main');
    if (!main) return;
    main.addEventListener('click', event => {
      const link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
      if (!link || !main.contains(link)) return;
      let target;
      try { target = new URL(link.getAttribute('href'), location.href); } catch (e) { return; }
      if (target.origin !== location.origin) return;
      if (!/\/kalkulator\/(index\.html)?$/.test(target.pathname)) return;
      track('guide_to_calculator', { page_type: 'guide', link_placement: 'content' });
      engagedByInteraction('guide_interaction');
    });
  }

  function bindEnquiry() {
    const form = document.getElementById('lead-form');
    if (!form) return;
    const started = event => { if (event.isTrusted) track('enquiry_started', { page_type: 'demo', form_mode: 'demo' }, true); };
    form.addEventListener('focusin', started);
    form.addEventListener('input', started);
    // Demo submit is intentionally not tracked: enquiry_submitted is server-confirmed only.
  }

  // ---- Consent UI (Polish) ----------------------------------------------
  let banner = null;
  let lastFocus = null;
  function ensureStyles() {
    if (document.getElementById('cw-analytics-style')) return;
    const style = document.createElement('style');
    style.id = 'cw-analytics-style';
    style.textContent = '.cw-consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:90;max-width:760px;margin-inline:auto;background:#fff;color:#112d23;border:1px solid #c9d6bf;border-radius:16px;box-shadow:0 12px 32px #112d2326;padding:18px 20px;font:14px/1.55 system-ui,-apple-system,Segoe UI,sans-serif}'
      + '.cw-consent h2{font-size:17px;margin:0 0 6px;letter-spacing:0}.cw-consent p{margin:0 0 12px}'
      + '.cw-consent-actions{display:flex;flex-wrap:wrap;gap:10px}'
      + '.cw-consent-actions button,.cw-consent-settings{font:inherit;font-weight:600;min-height:44px;padding:10px 18px;border-radius:12px;border:2px solid #112d23;background:#fff;color:#112d23;cursor:pointer}'
      + '.cw-consent-actions button:hover{background:#eef2e7}'
      + '.cw-consent button:focus-visible,.cw-consent-settings:focus-visible{outline:3px solid #367e4e;outline-offset:3px}'
      + '.cw-consent-status{margin:10px 0 0;font-size:13px;color:#4d6349}'
      + '.cw-consent-settings{min-height:32px;padding:4px 10px;font-size:12px;border-width:1px;background:transparent}'
      + '@media (max-width:520px){.cw-consent{left:8px;right:8px;bottom:8px;padding:14px}.cw-consent-actions button{flex:1 1 100%}}';
    document.head.appendChild(style);
  }
  function statusText() {
    if (exclusionReason()) return 'Na tej przeglądarce pomiar jest wyłączony (środowisko lokalne, test, bot albo wyłączenie dla zespołu).';
    const state = readConsent();
    if (state === 'granted') return 'Obecny wybór: zgoda na analitykę.';
    if (state === 'denied') return 'Obecny wybór: brak zgody na analitykę.';
    return 'Nie wybrano jeszcze żadnej opcji. Bez wyboru analityka jest wyłączona.';
  }
  function closeBanner(restoreFocus) {
    if (!banner) return;
    banner.remove(); banner = null;
    if (restoreFocus && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function openBanner(fromSettings) {
    ensureStyles();
    if (banner) { banner.querySelector('button').focus(); return; }
    lastFocus = document.activeElement;
    banner = document.createElement('section');
    banner.className = 'cw-consent';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-labelledby', 'cw-consent-title');
    banner.setAttribute('aria-describedby', 'cw-consent-text');
    banner.innerHTML = '<h2 id="cw-consent-title">Analityka odwiedzin</h2>'
      + '<p id="cw-consent-text">Za Twoją zgodą używamy Google Analytics, aby liczyć odwiedziny i kilka działań: rozpoczęcie i ukończenie kalkulatora, udostępnienie scenariusza, przejście z poradnika do kalkulatora oraz rozpoczęcie formularza. Nie wysyłamy danych z formularzy, wartości z kalkulatora ani części adresu po znaku # lub ?. Funkcje reklamowe są wyłączone. Bez zgody nic nie jest wysyłane. Wybór możesz zmienić w każdej chwili przez „Ustawienia analityki” w stopce.</p>'
      + '<div class="cw-consent-actions"><button type="button" data-cw-consent="granted">Zgadzam się na analitykę</button><button type="button" data-cw-consent="denied">Nie zgadzam się</button>'
      + (fromSettings ? '<button type="button" data-cw-consent="close">Zamknij</button>' : '') + '</div>'
      + '<p class="cw-consent-status" role="status">' + statusText() + '</p>';
    banner.addEventListener('click', event => {
      const button = event.target.closest('button[data-cw-consent]');
      if (!button) return;
      const choice = button.getAttribute('data-cw-consent');
      if (choice === 'close') { closeBanner(true); return; }
      writeConsent(choice);
      if (choice === 'granted') activate(); else deactivate();
      closeBanner(true);
    });
    banner.addEventListener('keydown', event => { if (event.key === 'Escape' && fromSettings) closeBanner(true); });
    document.body.appendChild(banner);
    if (fromSettings) banner.querySelector('button').focus();
  }
  function addSettingsLink() {
    ensureStyles();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cw-consent-settings';
    button.textContent = 'Ustawienia analityki';
    button.addEventListener('click', () => openBanner(true));
    const footer = document.querySelector('footer');
    if (footer) { const holder = document.createElement('span'); holder.className = 'cw-consent-settings-wrap'; holder.appendChild(button); footer.appendChild(holder); }
    else document.body.appendChild(button);
  }

  function init() {
    addSettingsLink();
    bindCalculator();
    bindGuideLinks();
    bindEnquiry();
    const consent = readConsent();
    if (consent === 'granted') activate();
    else if (consent === null && !exclusionReason()) openBanner(false);
    else if (consent === 'denied') window['ga-disable-' + MEASUREMENT_ID] = true;
  }

  window.CenowattAnalytics = {
    measurementId: MEASUREMENT_ID,
    track,
    exclusionReason,
    consent: readConsent,
    openSettings: () => openBanner(true),
    pageContext
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
