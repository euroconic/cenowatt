/* Cenowatt: zgoda na pliki cookie + Google Consent Mode v2 (cała witryna).
 * Ładowany synchronicznie w <head>, zanim pojawi się jakikolwiek tag Google.
 * Domyślnie wszystkie zgody są odrzucone (denied). Skrypty GA4 / Google Ads / Meta Pixel
 * ładują się dopiero po kliknięciu "Akceptuję" i tylko wtedy, gdy identyfikator
 * nie jest znacznikiem [[PLACEHOLDER: ...]].
 */
(function () {
  'use strict';
  var TRACKING = {
    GA4_ID: '[[PLACEHOLDER: GA4_ID]]',                         /* np. G-XXXXXXXXXX */
    GOOGLE_ADS_SEND_TO: '[[PLACEHOLDER: GOOGLE_ADS_SEND_TO]]', /* np. AW-123456789/AbCdEfGh */
    META_PIXEL_ID: '[[PLACEHOLDER: META_PIXEL_ID]]'            /* np. 123456789012345 */
  };
  var CONSENT_KEY = 'cw_consent';
  var ATTR_KEY = 'cw_attr';
  var PRIVACY_URL = '/cenowatt/prywatnosc/';

  function isReal(v) {
    return typeof v === 'string' && v.trim() !== '' && v.indexOf('[[PLACEHOLDER') === -1;
  }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function () { window.dataLayer.push(arguments); };
  }
  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    analytics_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  });
  window.gtag('set', 'ads_data_redaction', true);

  var state = read(CONSENT_KEY);

  /* Atrybucja kampanii (UTM, gclid, fbclid) dla formularza wyceny. Wysyłana wyłącznie razem
   * z formularzem, który użytkownik sam wyśle. Bez zgody na cookies trzymamy ją tylko w pamięci
   * bieżącej strony; zapis w localStorage (między stronami) dopiero po zgodzie. */
  function loadAttr() {
    try { return JSON.parse(read(ATTR_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  var attrMem = (function captureAttribution() {
    var attr = state === 'yes' ? loadAttr() : {};
    try {
      var p = new URLSearchParams(location.search);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid', 'fbclid'].forEach(function (k) {
        var v = p.get(k);
        if (v) attr[k] = v.slice(0, 200);
      });
    } catch (e) {}
    if (!attr.landing) {
      attr.landing = location.pathname + location.search;
      attr.referrer = document.referrer || '';
      attr.first_seen = new Date().toISOString();
    }
    if (state === 'yes') store(ATTR_KEY, JSON.stringify(attr));
    return attr;
  })();

  var loaded = false;
  function loadTags() {
    if (loaded) return;
    var ga = isReal(TRACKING.GA4_ID) ? TRACKING.GA4_ID : '';
    var ads = isReal(TRACKING.GOOGLE_ADS_SEND_TO) ? TRACKING.GOOGLE_ADS_SEND_TO.split('/')[0] : '';
    if (ga || ads) {
      loaded = true;
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga || ads);
      document.head.appendChild(s);
      window.gtag('js', new Date());
      if (ga) window.gtag('config', ga);
      if (ads) window.gtag('config', ads);
    }
    if (isReal(TRACKING.META_PIXEL_ID)) {
      loaded = true;
      /* eslint-disable */
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
      /* eslint-enable */
      window.fbq('init', TRACKING.META_PIXEL_ID);
      window.fbq('track', 'PageView');
    }
  }

  function grant() {
    window.gtag('consent', 'update', {
      ad_storage: 'granted',
      analytics_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted'
    });
    loadTags();
  }

  if (state === 'yes') grant();

  function hideBar(bar) { if (bar) bar.hidden = true; }
  function showBar() {
    var bar = document.getElementById('cw-cookie-bar');
    if (!bar) bar = buildBar();
    bar.hidden = false;
    var first = bar.querySelector('button');
    if (first) first.focus();
  }
  function buildBar() {
    var bar = document.createElement('div');
    bar.id = 'cw-cookie-bar';
    bar.className = 'cookie-bar';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-label', 'Zgoda na pliki cookie');
    bar.hidden = true;
    bar.innerHTML =
      '<p>Za Twoją zgodą używamy plików cookie i podobnych technologii do statystyk odwiedzin (Google Analytics) ' +
      'i mierzenia skuteczności reklam (Google Ads, Meta). Bez zgody strona działa normalnie, a narzędzia te się nie ładują. ' +
      'Zgodę możesz zmienić w każdej chwili w stopce („Ustawienia cookies”). ' +
      '<a href="' + PRIVACY_URL + '#cookies">Polityka prywatności</a>.</p>' +
      '<div class="cookie-actions"><button type="button" class="cookie-btn" data-cw-consent="no">Odrzuć</button>' +
      '<button type="button" class="cookie-btn" data-cw-consent="yes">Akceptuję</button></div>';
    bar.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('[data-cw-consent]') : null;
      if (!btn) return;
      var choice = btn.getAttribute('data-cw-consent');
      var previous = read(CONSENT_KEY);
      store(CONSENT_KEY, choice);
      state = choice;
      hideBar(bar);
      if (choice === 'yes') {
        store(ATTR_KEY, JSON.stringify(attrMem));
        grant();
      } else {
        try { localStorage.removeItem(ATTR_KEY); } catch (e) {}
        window.gtag('consent', 'update', {
          ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
        });
        /* Wycofanie wcześniejszej zgody: przeładuj, aby wyładować już wczytane skrypty. */
        if (previous === 'yes' && loaded) location.reload();
      }
    });
    document.body.appendChild(bar);
    return bar;
  }

  function init() {
    if (state !== 'yes' && state !== 'no') showBar();
    document.addEventListener('click', function (ev) {
      var link = ev.target.closest ? ev.target.closest('[data-cw-cookie-settings]') : null;
      if (!link) return;
      ev.preventDefault();
      showBar();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* API dla formularza wyceny (wycena/lead.js). */
  window.CenowattConsent = {
    hasConsent: function () { return state === 'yes'; },
    isReal: isReal,
    attribution: function () {
      return state === 'yes' ? loadAttr() : attrMem;
    },
    /* Zdarzenia konwersji wysyłane tylko po zgodzie i tylko przy prawdziwych identyfikatorach. */
    trackLead: function (detail) {
      if (state !== 'yes') return false;
      var sent = false;
      window.dataLayer.push({ event: 'generate_lead', lead_interest: (detail && detail.interest) || '' });
      if (isReal(TRACKING.GA4_ID)) { window.gtag('event', 'generate_lead', { currency: 'PLN', value: 1 }); sent = true; }
      if (isReal(TRACKING.GOOGLE_ADS_SEND_TO)) { window.gtag('event', 'conversion', { send_to: TRACKING.GOOGLE_ADS_SEND_TO }); sent = true; }
      if (isReal(TRACKING.META_PIXEL_ID) && typeof window.fbq === 'function') { window.fbq('track', 'Lead'); sent = true; }
      return sent;
    }
  };
})();
