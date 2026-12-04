const adagoPendingAnalyticsEvents = [];

function adagoTrack(eventName, payload = {}) {
  try {
    document.dispatchEvent(new CustomEvent('adago:' + eventName, { detail: payload }));
    if (window.__adagoAnalyticsConsent === 'granted' && typeof window.gtag === 'function') {
      window.gtag('event', eventName, payload);
    } else if (window.__adagoAnalyticsConsent !== 'denied') {
      adagoPendingAnalyticsEvents.push({ eventName, payload });
      if (adagoPendingAnalyticsEvents.length > 20) adagoPendingAnalyticsEvents.shift();
    }
  } catch (e) {}
}
window.adagoTrack = adagoTrack;

const ADAGO_GA_ID = 'G-CR12PM6B8M';
const ADAGO_CONSENT_KEY = 'adago_analytics_consent_v1';
const ADAGO_MINIMUM_STAY_NIGHTS = 1;

function adagoLoadWebVitals() {
  const script = document.createElement('script');
  script.src = '/assets/js/vendor/web-vitals-5.1.0.iife.js';
  script.async = true;
  script.addEventListener('load', () => {
    const metrics = window.webVitals;
    if (!metrics) return;
    function report(metric) {
      if (window.__adagoAnalyticsConsent !== 'granted') return;
      adagoTrack('web_vital', {
        metric_name: metric.name,
        metric_value: metric.value,
        metric_rating: metric.rating,
        metric_id: metric.id
      });
    }
    metrics.onLCP(report);
    metrics.onINP(report);
    metrics.onCLS(report);
  });
  document.head.appendChild(script);
}

function adagoLoadAnalytics() {
  if (window.__adagoAnalyticsLoaded) {
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
      });
    }
    return;
  }
  window.__adagoAnalyticsLoaded = true;
  adagoLoadWebVitals();
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  });
  window.gtag('consent', 'update', { analytics_storage: 'granted' });
  window.gtag('js', new Date());
  window.gtag('config', ADAGO_GA_ID, {
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    linker: {
      domains: ['adagostay.pl', 'client60336.idobooking.com', 'engine60336.idobooking.com']
    }
  });
  while (adagoPendingAnalyticsEvents.length) {
    const event = adagoPendingAnalyticsEvents.shift();
    window.gtag('event', event.eventName, event.payload);
  }
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ADAGO_GA_ID);
  document.head.appendChild(script);
}

function adagoConsentCopy() {
  const lang = adagoLanguage();
  const copy = {
    pl: { title: 'Analityka i prywatność', text: 'Za zgodą używamy Google Analytics do ulepszania strony. Odmowa nie wpływa na rezerwację.', accept: 'Akceptuję', reject: 'Odrzucam', settings: 'Ustawienia cookies', policy: '/pl/polityka-cookies/' },
    en: { title: 'Analytics and privacy', text: 'With your consent, we use Google Analytics to improve the website. Refusal does not affect booking.', accept: 'Accept', reject: 'Reject', settings: 'Cookie settings', policy: '/en/polityka-cookies/' },
    de: { title: 'Analyse und Datenschutz', text: 'Mit Ihrer Einwilligung nutzen wir Google Analytics zur Verbesserung der Website. Eine Ablehnung hat keinen Einfluss auf die Buchung.', accept: 'Akzeptieren', reject: 'Ablehnen', settings: 'Cookie-Einstellungen', policy: '/de/polityka-cookies/' },
    cs: { title: 'Analytika a soukromí', text: 'S vaším souhlasem používáme Google Analytics ke zlepšení webu. Odmítnutí nemá vliv na rezervaci.', accept: 'Přijmout', reject: 'Odmítnout', settings: 'Nastavení cookies', policy: '/cz/polityka-cookies/' },
    uk: { title: 'Аналітика та конфіденційність', text: 'За згодою ми використовуємо Google Analytics для покращення сайту. Відмова не впливає на бронювання.', accept: 'Прийняти', reject: 'Відхилити', settings: 'Налаштування cookies', policy: '/ua/polityka-cookies/' }
  };
  return copy[lang] || copy.pl;
}

function adagoSaveConsent(value) {
  try { localStorage.setItem(ADAGO_CONSENT_KEY, value); } catch (e) {}
  window.__adagoAnalyticsConsent = value;
  if (value === 'denied' && typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
  }
  if (value === 'denied') adagoPendingAnalyticsEvents.length = 0;
  document.querySelector('.adago-consent')?.remove();
  if (value === 'granted') adagoLoadAnalytics();
}

function adagoShowConsent() {
  document.querySelector('.adago-consent')?.remove();
  const copy = adagoConsentCopy();
  const banner = document.createElement('section');
  banner.className = 'adago-consent';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-label', copy.title);
  banner.innerHTML = '<div class="adago-consent__copy"><strong>' + copy.title + '</strong><p>' + copy.text + ' <a href="' + copy.policy + '">' + copy.settings + '</a></p></div><div class="adago-consent__actions"><button type="button" data-consent="denied">' + copy.reject + '</button><button type="button" class="is-primary" data-consent="granted">' + copy.accept + '</button></div>';
  banner.addEventListener('click', function (event) {
    const button = event.target.closest('[data-consent]');
    if (button) adagoSaveConsent(button.dataset.consent);
  });
  document.body.appendChild(banner);
}

function adagoInitConsent() {
  let consent = '';
  try { consent = localStorage.getItem(ADAGO_CONSENT_KEY) || ''; } catch (e) {}
  window.__adagoAnalyticsConsent = consent;
  if (consent === 'granted') adagoLoadAnalytics();
  else if (consent !== 'denied') adagoShowConsent();

  const footer = document.querySelector('.footer .container') || document.querySelector('footer');
  if (footer && !document.querySelector('.adago-cookie-settings')) {
    const copy = adagoConsentCopy();
    const settings = document.createElement('button');
    settings.type = 'button';
    settings.className = 'adago-cookie-settings';
    settings.textContent = copy.settings;
    settings.addEventListener('click', adagoShowConsent);
    footer.appendChild(settings);
  }
}

window.adagoShowConsent = adagoShowConsent;

function adagoDecorateBookingUrl(url) {
  if (
    window.__adagoAnalyticsConsent !== 'granted' ||
    typeof window.gtag !== 'function'
  ) return Promise.resolve(url);

  return new Promise(resolve => {
    let settled = false;
    let clientId = '';
    let sessionId = '';
    const finish = () => {
      if (settled) return;
      settled = true;
      try {
        const decorated = new URL(url);
        if (clientId) decorated.searchParams.set('gClientId', clientId);
        if (sessionId) decorated.searchParams.set('gSessionId', sessionId);
        resolve(decorated.toString());
      } catch (e) {
        resolve(url);
      }
    };
    const done = () => {
      if (clientId && sessionId) finish();
    };
    window.gtag('get', ADAGO_GA_ID, 'client_id', value => {
      clientId = String(value || '');
      done();
    });
    window.gtag('get', ADAGO_GA_ID, 'session_id', value => {
      sessionId = String(value || '');
      done();
    });
    window.setTimeout(finish, 800);
  });
}
window.adagoDecorateBookingUrl = adagoDecorateBookingUrl;

function adagoLanguage() {
  const lang = (document.documentElement.lang || 'pl').toLowerCase();
  if (lang.startsWith('en')) return 'en';
  if (lang.startsWith('de')) return 'de';
  if (lang.startsWith('cs') || lang.startsWith('cz')) return 'cs';
  if (lang.startsWith('uk') || lang.startsWith('ua')) return 'uk';
  return 'pl';
}

const adagoMessages = {
  pl: { required: 'Uzupełnij wymagane pola.', dates: 'Data wyjazdu musi być późniejsza niż data przyjazdu.', guests: 'Antracyt mieści 2 osoby. Dla tej grupy wybierz Oazę lub Gold albo zmień liczbę gości.', error: 'Nie udało się wysłać formularza automatycznie. Zadzwoń lub napisz do nas na WhatsApp.', success: 'Dziękujemy. Odezwiemy się możliwie szybko.' },
  en: { required: 'Please complete the required fields.', dates: 'Check-out must be after check-in.', guests: 'Antracyt sleeps 2. Choose Oaza or Gold for this group, or change the number of guests.', error: 'The form could not be sent automatically. Please call or contact us on WhatsApp.', success: 'Thank you. We will reply as soon as possible.' },
  de: { required: 'Bitte füllen Sie die Pflichtfelder aus.', dates: 'Das Abreisedatum muss nach dem Anreisedatum liegen.', guests: 'Antracyt bietet Platz für 2 Gäste. Wählen Sie für diese Gruppe Oaza oder Gold oder ändern Sie die Gästezahl.', error: 'Das Formular konnte nicht automatisch gesendet werden. Bitte rufen Sie an oder schreiben Sie uns über WhatsApp.', success: 'Vielen Dank. Wir melden uns so bald wie möglich.' },
  cs: { required: 'Vyplňte prosím povinná pole.', dates: 'Datum odjezdu musí být po datu příjezdu.', guests: 'Antracyt je pro 2 hosty. Pro tuto skupinu vyberte Oazu nebo Gold, případně upravte počet hostů.', error: 'Formulář se nepodařilo automaticky odeslat. Zavolejte nám nebo napište přes WhatsApp.', success: 'Děkujeme. Ozveme se co nejdříve.' },
  uk: { required: 'Будь ласка, заповніть обов’язкові поля.', dates: 'Дата виїзду має бути пізнішою за дату заїзду.', guests: 'Antracyt вміщує 2 гостей. Для цієї групи оберіть Oaza або Gold чи змініть кількість гостей.', error: 'Не вдалося автоматично надіслати форму. Зателефонуйте або напишіть нам у WhatsApp.', success: 'Дякуємо. Ми відповімо якнайшвидше.' }
};

const adagoWhatsAppMessages = {
  pl: {
    general: 'Dzień dobry, interesuje mnie pobyt w Adago Stay. Apartament: ___. Termin: od ___ do ___. Liczba gości: ___. Proszę o informację o dostępności i cenie.',
    business: 'Dzień dobry, interesuje mnie pobyt firmowy w Adago Stay. Termin: od ___ do ___. Liczba gości: ___. Potrzebuję faktury VAT. Proszę o informację o dostępności i ofercie.'
  },
  en: {
    general: 'Hello, I am interested in a stay at Adago Stay. Apartment: ___. Dates: from ___ to ___. Number of guests: ___. Please let me know about availability and price.',
    business: 'Hello, I am interested in a corporate stay at Adago Stay. Dates: from ___ to ___. Number of guests: ___. I need a VAT invoice. Please let me know about availability and the offer.'
  },
  de: {
    general: 'Guten Tag, ich interessiere mich für einen Aufenthalt bei Adago Stay. Apartment: ___. Zeitraum: von ___ bis ___. Anzahl der Gäste: ___. Bitte teilen Sie mir Verfügbarkeit und Preis mit.',
    business: 'Guten Tag, ich interessiere mich für einen Firmenaufenthalt bei Adago Stay. Zeitraum: von ___ bis ___. Anzahl der Gäste: ___. Ich benötige eine MwSt.-Rechnung. Bitte senden Sie mir Verfügbarkeit und Angebot.'
  },
  cs: {
    general: 'Dobrý den, mám zájem o pobyt v Adago Stay. Apartmán: ___. Termín: od ___ do ___. Počet hostů: ___. Prosím o informaci o dostupnosti a ceně.',
    business: 'Dobrý den, mám zájem o firemní pobyt v Adago Stay. Termín: od ___ do ___. Počet hostů: ___. Potřebuji fakturu s DPH. Prosím o informaci o dostupnosti a nabídce.'
  },
  uk: {
    general: 'Добрий день, мене цікавить проживання в Adago Stay. Апартаменти: ___. Дати: з ___ до ___. Кількість гостей: ___. Будь ласка, повідомте про наявність і ціну.',
    business: 'Добрий день, мене цікавить корпоративне проживання в Adago Stay. Дати: з ___ до ___. Кількість гостей: ___. Потрібен рахунок-фактура з ПДВ. Будь ласка, повідомте про наявність і пропозицію.'
  }
};

function adagoApartmentFromPath() {
  const match = location.pathname.toLowerCase().match(/\/apartament\/(oaza|antracyt|gold)\//);
  return match ? match[1] : '';
}

function adagoInitWhatsAppLinks() {
  const lang = adagoLanguage();
  const copy = adagoWhatsAppMessages[lang] || adagoWhatsAppMessages.pl;
  const apartment = adagoApartmentFromPath();
  const isBusiness = document.body.classList.contains('page-business');
  let message = isBusiness ? copy.business : copy.general;
  if (apartment) {
    const label = apartment.charAt(0).toUpperCase() + apartment.slice(1);
    message = message.replace('___', label);
  }
  document.querySelectorAll('a[href^="https://wa.me/48786207695"]').forEach(link => {
    link.href = 'https://wa.me/48786207695?text=' + encodeURIComponent(message);
    if (!link.dataset.placement) {
      link.dataset.placement = link.closest('.footer') ? 'footer'
        : link.classList.contains('floating-whatsapp') ? 'floating'
          : link.closest('.mobile-cta-bar') ? 'mobile_bar' : 'content';
    }
  });
}

function adagoFormError(form) {
  let box = form.querySelector('.form-error');
  if (box) return box;
  box = document.createElement('div');
  box.className = 'form-error full';
  box.id = (form.id || 'adago-form') + '-error';
  box.hidden = true;
  box.setAttribute('role', 'alert');
  box.setAttribute('aria-live', 'assertive');
  box.setAttribute('aria-atomic', 'true');
  box.tabIndex = -1;
  form.appendChild(box);
  return box;
}

function localISODate(date) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}

function updateEnquiryCapacity(form) {
  const guests = form.elements.namedItem('guests');
  if (!guests) return;
  const apartment = form.elements.namedItem('apartment')?.value || '';
  const limited = Number(form.dataset.maxGuests) === 2 || apartment.toLowerCase().includes('antracyt');
  const message = limited && Number(guests.value) > 2 ? adagoMessages[adagoLanguage()].guests : '';
  guests.setCustomValidity(message);
  let hint = form.querySelector('[data-capacity-hint]');
  if (!hint && message) {
    hint = document.createElement('p');
    hint.dataset.capacityHint = '';
    hint.className = 'lead-capacity-hint';
    hint.id = guests.id + '-capacity';
    hint.setAttribute('role', 'status');
    guests.after(hint);
    guests.setAttribute('aria-describedby', hint.id);
  }
  if (hint) {
    hint.textContent = message;
    hint.hidden = !message;
  }
}

function syncAvailabilityEnquiry(form, selection) {
  if (!form || !selection) return;
  const input = form.elements;
  const apartment = input.namedItem('apartment');
  const slug = String(selection.apartment || '').toLowerCase();
  const option = Array.from(apartment.options).find(item =>
    slug ? item.value.toLowerCase().startsWith(slug) : !item.value
  );
  if (option) apartment.value = option.value;
  input.namedItem('check_in').value = selection.arrival || '';
  input.namedItem('check_out').value = selection.departure || '';
  input.namedItem('guests').value = String(selection.guests || 2);
  form.adagoSyncDates?.();
  updateEnquiryCapacity(form);
}

function initSearchEnquirySync() {
  const form = document.querySelector('.lead-enquiry form[data-form-type="availability_inquiry"]');
  if (!form) return;
  const syncFromSearch = () => {
    const quick = document.querySelector('.idobooking-quick-form');
    if (!quick) return;
    syncAvailabilityEnquiry(form, Object.fromEntries(new FormData(quick)));
  };
  document.addEventListener('adago:booking-selection', event => syncAvailabilityEnquiry(form, event.detail));
  window.setTimeout(syncFromSearch, 0);
}

function initDateRules(form) {
  if (typeof form.adagoSyncDates === 'function') {
    form.adagoSyncDates();
    return;
  }
  const dateInputs = Array.from(form.querySelectorAll('input[type="date"]'));
  if (!dateInputs.length) return;
  const today = localISODate(new Date());
  dateInputs.forEach(input => { if (!input.min || input.min < today) input.min = today; });
  const checkIn = form.querySelector('input[name="check_in"]');
  const checkOut = form.querySelector('input[name="check_out"]');
  if (!checkIn || !checkOut) return;

  const sync = () => {
    const base = checkIn.value ? new Date(checkIn.value + 'T12:00:00') : new Date();
    base.setDate(base.getDate() + ADAGO_MINIMUM_STAY_NIGHTS);
    const minCheckout = localISODate(base);
    checkOut.min = minCheckout;
    if (checkOut.value && checkOut.value < minCheckout) checkOut.value = '';
  };
  form.adagoSyncDates = sync;
  checkIn.addEventListener('change', sync);
  sync();
}

function validateDates(form) {
  const checkIn = form.querySelector('input[name="check_in"]');
  const checkOut = form.querySelector('input[name="check_out"]');
  if (!checkIn || !checkOut || !checkIn.value || !checkOut.value) return true;
  const minimumCheckout = new Date(checkIn.value + 'T12:00:00');
  minimumCheckout.setDate(minimumCheckout.getDate() + ADAGO_MINIMUM_STAY_NIGHTS);
  return checkOut.value >= localISODate(minimumCheckout);
}

document.addEventListener('DOMContentLoaded', () => {
  adagoInitConsent();
  adagoInitWhatsAppLinks();
  const toggle = document.querySelector('.mobile-toggle');
  const nav = document.querySelector('.nav');
  if (toggle && nav) {
    function setMenuOpen(isOpen) {
      nav.classList.toggle('open', isOpen);
      toggle.setAttribute('aria-expanded', String(isOpen));
    }

    toggle.addEventListener('click', () => setMenuOpen(!nav.classList.contains('open')));

    nav.addEventListener('click', event => {
      if (!nav.classList.contains('open') || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href]');
      if (!link || link.origin !== location.origin || link.pathname !== location.pathname || link.search !== location.search) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;

      setMenuOpen(false);
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });

    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !nav.classList.contains('open')) return;
      if (event.target !== toggle && !nav.contains(event.target)) return;
      setMenuOpen(false);
      toggle.focus();
    });
  }

  const contactForms = Array.from(document.querySelectorAll('form[data-form-type]'));
  contactForms.forEach(form => {
    initDateRules(form);
    updateEnquiryCapacity(form);
    form.elements.namedItem('apartment')?.addEventListener('change', () => updateEnquiryCapacity(form));
    form.elements.namedItem('guests')?.addEventListener('change', () => updateEnquiryCapacity(form));
  });
  initSearchEnquirySync();

  document.querySelectorAll('a[href^="https://wa.me"], a[href*="whatsapp"]').forEach(link => link.addEventListener('click', () => adagoTrack('click_whatsapp', {
    page_path: location.pathname,
    placement: link.dataset.placement || 'unknown',
    apartment: adagoApartmentFromPath() || 'unspecified'
  })));
  const socialEvents = { facebook: 'click_facebook', instagram: 'click_instagram', tiktok: 'click_tiktok' };
  document.querySelectorAll('a[data-social]').forEach(link => {
    const eventName = socialEvents[link.dataset.social];
    if (eventName) link.addEventListener('click', () => adagoTrack(eventName, {
      page_path: location.pathname,
      placement: link.dataset.placement || 'unknown'
    }));
  });
  document.querySelectorAll('a[href^="tel:"]').forEach(link => link.addEventListener('click', () => adagoTrack('click_phone', { href: link.getAttribute('href') || '' })));
  document.querySelectorAll('a[href^="mailto:"]').forEach(link => link.addEventListener('click', () => adagoTrack('click_email', { href: link.getAttribute('href') || '' })));
  document.querySelectorAll('a[href*="#availability-search"], a[href*="#booking-widget"], a[href*="idobooking.com/book-now"]').forEach(link => link.addEventListener('click', () => adagoTrack('booking_cta_click', { link_url: link.href, page_path: location.pathname })));
  if (location.pathname.includes('/apartament/')) adagoTrack('view_apartment', { path: location.pathname });

  contactForms.forEach(form => {
    const successBox = form.querySelector('.success-box');
    const errorBox = adagoFormError(form);
    if (successBox) {
      successBox.setAttribute('role', 'status');
      successBox.setAttribute('aria-live', 'polite');
      successBox.setAttribute('aria-atomic', 'true');
      successBox.tabIndex = -1;
    }
    const clearStatus = field => {
      errorBox.hidden = true;
      errorBox.textContent = '';
      if (successBox) successBox.style.display = 'none';
      if (field) {
        field.removeAttribute('aria-invalid');
        if (field.getAttribute('aria-describedby') === errorBox.id) field.removeAttribute('aria-describedby');
      }
    };
    const showError = (message, field) => {
      errorBox.textContent = message;
      errorBox.hidden = false;
      if (field) {
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', errorBox.id);
      }
      errorBox.focus();
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (form.getAttribute('aria-busy') === 'true') return;
      const lang = adagoLanguage();
      const msg = adagoMessages[lang] || adagoMessages.pl;
      const submit = form.querySelector('button[type="submit"]');
      clearStatus();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      if (!validateDates(form)) {
        showError(msg.dates, form.querySelector('input[name="check_out"]'));
        return;
      }
      const formData = new FormData(form);
      const filledHoney = String(formData.get('_honey') || '').trim();
      if (filledHoney) return;
      if (!formData.has('_subject')) formData.append('_subject', form.dataset.subject || 'New enquiry from adagostay.pl');
      if (!formData.has('_captcha')) formData.append('_captcha', 'false');
      form.setAttribute('aria-busy', 'true');
      if (submit) {
        if (!submit.dataset.default) submit.dataset.default = submit.textContent;
        submit.disabled = true;
        submit.textContent = submit.dataset.loading || 'Sending...';
      }
      try {
        const res = await fetch('https://formsubmit.co/ajax/adagostay@gmail.com', {
          method: 'POST', headers: { Accept: 'application/json' }, body: formData
        });
        let data = {};
        try { data = await res.json(); } catch (e) {}
        if (!res.ok || data.success !== true && data.success !== 'true') throw new Error(data.message || 'Form error');
        const formType = form.dataset.formType || 'contact';
        adagoTrack('form_submit', { form_type: formType });
        adagoTrack('generate_lead', { form_type: formType });
        form.reset();
        form.querySelectorAll('select').forEach(sel => sel.dispatchEvent(new Event('change', { bubbles: true })));
        updateEnquiryCapacity(form);
        form.adagoSyncDates?.();
        if (successBox) {
          if (!successBox.textContent.trim()) successBox.textContent = form.dataset.alertSuccess || msg.success;
          successBox.style.display = 'block';
          successBox.focus();
        } else {
          const fallbackSuccess = document.createElement('div');
          fallbackSuccess.className = 'success-box full';
          fallbackSuccess.setAttribute('role', 'status');
          fallbackSuccess.setAttribute('aria-live', 'polite');
          fallbackSuccess.tabIndex = -1;
          fallbackSuccess.textContent = form.dataset.alertSuccess || msg.success;
          form.appendChild(fallbackSuccess);
          fallbackSuccess.focus();
        }
      } catch (err) {
        showError(form.dataset.errorMessage || msg.error);
      } finally {
        form.removeAttribute('aria-busy');
        if (submit) {
          submit.disabled = false;
          submit.textContent = submit.dataset.default || submit.textContent;
        }
      }
    });
    form.addEventListener('input', event => clearStatus(event.target));
    form.addEventListener('change', event => clearStatus(event.target));
  });
});
