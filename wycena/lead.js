/* Cenowatt: formularz wyceny PV + magazynu energii (/cenowatt/wycena/).
 *
 * Konfiguracja:
 *  - ENDPOINT: URL wdrożenia Google Apps Script (aplikacja internetowa, kod: apps-script/Code.gs).
 *    Dopóki jest tu znacznik [[PLACEHOLDER: APPS_SCRIPT_URL]], formularz NICZEGO nie wysyła,
 *    nie pokazuje komunikatu o sukcesie i nie wywołuje zdarzeń konwersji.
 *  - CONTACT_EMAIL: adres kontaktowy pokazywany w komunikatach awaryjnych.
 *  - Identyfikatory GA4 / Google Ads / Meta Pixel ([[PLACEHOLDER: GA4_ID]],
 *    [[PLACEHOLDER: GOOGLE_ADS_SEND_TO]], [[PLACEHOLDER: META_PIXEL_ID]]) są w /cenowatt/consent.js
 *    (wspólny baner zgód dla całej witryny).
 *
 * Nazwy pól odpowiadają kolumnom COLS w Code.gs.
 */
var CFG = {
  ENDPOINT: '[[PLACEHOLDER: APPS_SCRIPT_URL]]',
  CONTACT_EMAIL: '[[PLACEHOLDER: CONTACT_EMAIL]]',
  CONSENT_TEXT_VERSION: '2026-12-v1'
};

(function () {
  'use strict';

  function isPlaceholder(v) {
    return typeof v !== 'string' || v.trim() === '' || v.indexOf('[[PLACEHOLDER') !== -1;
  }
  /* Prawdziwy endpoint: bez znacznika i z poprawnym adresem https. */
  function endpointReady() {
    if (isPlaceholder(CFG.ENDPOINT)) return false;
    try {
      var u = new URL(CFG.ENDPOINT);
      return u.protocol === 'https:';
    } catch (e) {
      return false;
    }
  }
  function contactHint() {
    return isPlaceholder(CFG.CONTACT_EMAIL) ? '' : ' Możesz też napisać na adres: ' + CFG.CONTACT_EMAIL + '.';
  }
  function attribution() {
    if (window.CenowattConsent && typeof window.CenowattConsent.attribution === 'function') {
      return window.CenowattConsent.attribution();
    }
    try { return JSON.parse(localStorage.getItem('cw_attr') || '{}') || {}; } catch (e) { return {}; }
  }

  var form = document.getElementById('lead-form');
  if (!form) return;
  var st = document.getElementById('form-status');
  var btn = document.getElementById('submit-lead');
  var offline = document.getElementById('form-offline');
  var connected = endpointReady();
  var OFFLINE_MSG = 'Formularz nie jest jeszcze podłączony. Twoje dane nie zostały wysłane ani zapisane.' + contactHint();

  if (!connected && offline) offline.hidden = false;

  function show(msg, warning) {
    st.hidden = false;
    st.textContent = msg;
    st.classList.toggle('is-warning', !!warning);
    st.focus();
  }

  var postcode = form.elements.postcode;
  if (postcode) {
    postcode.addEventListener('input', function () {
      var d = postcode.value.replace(/[^0-9]/g, '').slice(0, 5);
      postcode.value = d.length > 2 ? d.slice(0, 2) + '-' + d.slice(2) : d;
    });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }

    var phone = form.elements.phone.value.replace(/[^0-9+]/g, '');
    var national = phone.replace(/^(\+48|0048)/, '');
    if (/^48[0-9]{9}$/.test(national)) national = national.slice(2);
    if (!/^[0-9]{9}$/.test(national)) {
      show('Podaj poprawny numer telefonu (9 cyfr, np. 600 000 000).', true);
      form.elements.phone.focus();
      return;
    }
    /* Honeypot: pole niewidoczne dla ludzi. Boty dostają neutralną odpowiedź, nic nie jest wysyłane. */
    if (form.elements.company_website.value) { show('Dziękujemy.'); return; }

    if (!connected) {
      /* Brak prawdziwego endpointu: nie udajemy wysyłki i nie wywołujemy konwersji. */
      show(OFFLINE_MSG, true);
      return;
    }

    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = typeof v === 'string' ? v.trim() : v; });
    data.phone = national;
    data.consent_share = !!form.elements.consent_share.checked;
    data.consent_contact = !!form.elements.consent_contact.checked;
    data.consent_text_version = CFG.CONSENT_TEXT_VERSION;
    data.submitted_at = new Date().toISOString();
    data.page = location.origin + location.pathname;
    var attr = attribution();
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'landing', 'referrer'].forEach(function (k) {
      if (attr[k]) data[k] = attr[k];
    });

    btn.disabled = true;
    show('Wysyłanie…');
    /* Apps Script nie zwraca nagłówków CORS, dlatego no-cors + text/plain (prosty request). */
    fetch(CFG.ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(data)
    })
      .then(function () {
        show('Dziękujemy! Zapytanie zostało wysłane. Skontaktujemy się telefonicznie, aby potwierdzić szczegóły.');
        form.reset();
        if (window.CenowattConsent && typeof window.CenowattConsent.trackLead === 'function') {
          window.CenowattConsent.trackLead({ interest: data.interest });
        }
      })
      .catch(function () {
        show('Nie udało się wysłać zapytania. Sprawdź połączenie z internetem i spróbuj ponownie.' + contactHint(), true);
      })
      .then(function () { btn.disabled = false; });
  });
})();
