/* The calendar is served as a first-party page at IdoBooking, outside an iframe. */
(() => {
  'use strict';

  function localDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return [year, month, day].join('-');
  }

  function nextDay(dateString) {
    const [year, month, day] = dateString.split('-').map(Number);
    return localDate(new Date(year, month - 1, day + 1, 12));
  }

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('#availability-search .idobooking-quick-form');
    if (!form) return;

    const {arrival, departure, guests, apartment} = form.elements;
    const search = document.getElementById('availability-search');
    const capacityNotice = search.querySelector('#booking-capacity');
    const submit = form.querySelector('button[type="submit"]');
    const query = new URLSearchParams(location.search);
    const previous = history.state?.adagoAvailability;
    const requestedApartment = previous?.apartment ?? query.get('apartment');

    if (Array.from(apartment.options).some(option => option.value === requestedApartment)) {
      apartment.value = requestedApartment;
    }
    const today = localDate(new Date());
    arrival.min = today;
    if (previous?.arrival >= today) arrival.value = previous.arrival;
    if (!arrival.value) arrival.value = nextDay(today);
    if (previous?.departure) departure.value = previous.departure;
    if (['1', '2', '3', '4'].includes(previous?.guests)) guests.value = previous.guests;

    function selection() {
      return {arrival: arrival.value, departure: departure.value, guests: guests.value, apartment: apartment.value};
    }

    function updateDeparture() {
      departure.min = nextDay(arrival.value || today);
      if (!departure.value || departure.value < departure.min) departure.value = departure.min;
    }

    function updateSelection() {
      const overCapacity = apartment.value === 'antracyt' && Number(guests.value) > 2;
      apartment.setCustomValidity(overCapacity ? capacityNotice.textContent : '');
      apartment.setAttribute('aria-invalid', String(overCapacity));
      capacityNotice.hidden = !overCapacity;
      document.dispatchEvent(new CustomEvent('adago:booking-selection', {
        detail: selection()
      }));
    }

    function offerUrl() {
      const url = new URL(form.action);
      url.pathname += '/start_date/' + arrival.value + '/end_date/' + departure.value + '/persons-adult/' + guests.value;
      url.searchParams.set('from_own_button', '1');
      const objectId = apartment.selectedOptions[0].dataset.objectId;
      if (objectId) {
        url.searchParams.set('ob[' + objectId + ']', '');
        url.searchParams.set('showOtherOffers', '0');
      }
      if (window.__adagoAnalyticsConsent === 'granted') {
        for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_content', 'utm_term']) {
          if (query.has(key)) url.searchParams.set(key, query.get(key));
        }
      }
      return url.href;
    }

    arrival.addEventListener('change', updateDeparture);
    form.addEventListener('change', updateSelection);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      updateSelection();
      if (!form.reportValidity()) return;

      submit.disabled = true;
      form.setAttribute('aria-busy', 'true');
      // Retain the search for Back even if this browser evicts the page from its cache.
      try {
        history.replaceState({...history.state, adagoAvailability: selection()}, '');
      } catch {
        // Private or sandboxed browsers may restrict history writes.
      }
      let url = offerUrl();
      try {
        if (typeof window.adagoDecorateBookingUrl === 'function') {
          url = await window.adagoDecorateBookingUrl(url);
        }
      } catch {
        // A tracking service failure must still allow the guest to see available stays.
      }
      try {
        window.adagoTrack?.('booking_start', {
          link_url: url, page_path: location.pathname, guests: Number(guests.value),
          apartment: apartment.value || 'all', item_id: apartment.selectedOptions[0].dataset.objectId || 'all',
          booking_mode: 'top_level'
        });
      } finally {
        window.location.assign(url);
      }
    });

    // A guest returning from the calendar can change the dates and search again.
    window.addEventListener('pageshow', () => {
      submit.disabled = false;
      form.removeAttribute('aria-busy');
      updateSelection();
    });

    updateDeparture();
    updateSelection();
    search.querySelector('[data-booking-enhanced]').hidden = false;
    search.querySelector('[data-booking-fallback]').hidden = true;
  });
})();
