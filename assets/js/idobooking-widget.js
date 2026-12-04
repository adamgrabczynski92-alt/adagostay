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

    const {arrival, departure, guests, apartment, city} = form.elements;
    const search = document.getElementById('availability-search');
    const capacityNotice = search.querySelector('#booking-capacity');
    const generalCapacityHint = capacityNotice.textContent;
    const submit = form.querySelector('button[type="submit"]');
    const apartmentOptions = Array.from(apartment.options);
    const anyApartmentLabel = apartmentOptions[0].textContent;
    const cardList = document.getElementById('apartment-list');
    const cityFilters = document.querySelector('.apartment-city-filters');
    const cards = document.querySelectorAll('#apartment-list > [data-city]');
    const cardStatus = document.querySelector('.city-filter-status');
    const enquiry = document.querySelector('form[data-form-type="availability_inquiry"]');
    const enquiryOptions = Array.from(enquiry?.elements.apartment?.options || []);
    const query = new URLSearchParams(location.search);
    const previous = history.state?.adagoAvailability;
    const requestedApartment = previous?.apartment ?? query.get('apartment');
    const requestedCity = previous?.city ?? query.get('city') ??
      apartmentOptions.find(option => option.value === requestedApartment)?.dataset.city;

    function selectInCity(select, allOptions, preferred) {
      const matches = allOptions.filter(option =>
        option.value && (!city.value || option.dataset.city === city.value)
      );
      select.replaceChildren(...(matches.length === 1 ? matches : [allOptions[0], ...matches]));
      select.value = matches.find(option => option.value === preferred)?.value ||
        (matches.length === 1 ? matches[0].value : '');
    }

    function applyCity(value, preferredApartment) {
      city.value = Array.from(city.options).some(option => option.value === value) ? value : '';
      selectInCity(apartment, apartmentOptions, preferredApartment);
      if (enquiryOptions.length && enquiry.elements.city) {
        selectInCity(enquiry.elements.apartment, enquiryOptions, enquiry.elements.apartment.value);
        enquiry.elements.city.disabled = !city.value;
        enquiry.elements.city.value = city.value ? city.selectedOptions[0].textContent : '';
      }

      const shown = [];
      for (const card of cards) {
        card.hidden = Boolean(city.value) && card.dataset.city !== city.value;
        if (!card.hidden) shown.push(card.querySelector('h3').textContent.trim());
      }
      if (cardStatus) cardStatus.textContent = shown.join(', ');
      if (cardList) cardList.dataset.count = String(shown.length);
      apartmentOptions[0].textContent = city.value && shown.length > 1
        ? shown.join(' / ') : anyApartmentLabel;
      for (const button of cityFilters?.querySelectorAll('button') || []) {
        button.setAttribute('aria-pressed', String(button.dataset.filterCity === city.value));
      }
    }

    applyCity(requestedCity, requestedApartment);
    const today = localDate(new Date());
    arrival.min = today;
    if (previous?.arrival >= today) arrival.value = previous.arrival;
    if (!arrival.value) arrival.value = nextDay(today);
    if (previous?.departure) departure.value = previous.departure;
    if (['1', '2', '3', '4'].includes(previous?.guests)) guests.value = previous.guests;

    function selection() {
      return {arrival: arrival.value, departure: departure.value, guests: guests.value,
        apartment: apartment.value, city: city.value};
    }

    function rememberSelection() {
      try {
        history.replaceState({...history.state, adagoAvailability: selection()}, '');
      } catch {
        // The search also works if a browser disallows history writes.
      }
    }

    function updateDeparture() {
      departure.min = nextDay(arrival.value || today);
      if (!departure.value || departure.value < departure.min) departure.value = departure.min;
    }

    function updateSelection() {
      const capacity = Number(apartment.selectedOptions[0].dataset.capacity);
      const overCapacity = capacity > 0 && Number(guests.value) > capacity;
      capacityNotice.textContent = city.value === 'szczawno-zdroj' ? capacityNotice.dataset.cityHint : generalCapacityHint;
      apartment.setCustomValidity(overCapacity ? capacityNotice.textContent : '');
      apartment.setAttribute('aria-invalid', String(overCapacity));
      capacityNotice.hidden = !overCapacity;
      document.dispatchEvent(new CustomEvent('adago:booking-selection', {
        detail: selection()
      }));
    }

    function offerUrl() {
      const url = new URL(form.action);
      const inCity = apartmentOptions.filter(option =>
        option.value && (!city.value || option.dataset.city === city.value)
      );
      const eligible = inCity.filter(option => (!apartment.value || option.value === apartment.value) &&
        Number(option.dataset.capacity) >= Number(guests.value));
      // IdoBooking combines location and object filters as a union. Use one scope per search.
      if (city.value && eligible.length === inCity.length) {
        url.pathname += '/location/' + city.selectedOptions[0].dataset.locationId;
      } else if (apartment.value || eligible.length < apartmentOptions.length - 1) {
        // Supplying showOtherOffers, even with value 0, adds properties outside the selection.
        for (const option of eligible) url.searchParams.set('ob[' + option.dataset.objectId + ']', '');
      }
      url.pathname += '/start_date/' + arrival.value + '/end_date/' + departure.value + '/persons-adult/' + guests.value;
      url.searchParams.set('from_own_button', '1');
      if (window.__adagoAnalyticsConsent === 'granted') {
        for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_content', 'utm_term']) {
          if (query.has(key)) url.searchParams.set(key, query.get(key));
        }
      }
      return url.href;
    }

    cityFilters?.addEventListener('click', event => {
      const button = event.target.closest('button[data-filter-city]');
      if (!button || button.dataset.filterCity === city.value) return;
      city.value = button.dataset.filterCity;
      city.dispatchEvent(new Event('change', {bubbles: true}));
    });
    city.addEventListener('change', () => applyCity(city.value, ''));
    arrival.addEventListener('change', updateDeparture);
    form.addEventListener('change', () => {
      updateSelection();
      rememberSelection();
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      updateSelection();
      if (!form.reportValidity()) return;

      submit.disabled = true;
      form.setAttribute('aria-busy', 'true');
      rememberSelection();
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
          apartment: apartment.value || 'all', city: city.value || 'all',
          item_id: apartment.selectedOptions[0].dataset.objectId || 'all',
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
      applyCity(city.value, apartment.value);
      updateSelection();
    });

    updateDeparture();
    updateSelection();
    if (cityFilters) cityFilters.hidden = false;
    search.querySelector('[data-booking-enhanced]').hidden = false;
    search.querySelector('[data-booking-fallback]').hidden = true;
  });
})();
