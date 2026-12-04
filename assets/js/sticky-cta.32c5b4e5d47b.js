
// === CONVERSION BOOST: sticky CTA ===
(function () {
  var path = (location.pathname || "/").toLowerCase();

  function getLocale() {
    if (path.indexOf('/en/') === 0) return 'en';
    if (path.indexOf('/de/') === 0) return 'de';
    if (path.indexOf('/cz/') === 0) return 'cz';
    if (path.indexOf('/ua/') === 0) return 'ua';
    return 'pl';
  }

  var locale = getLocale();
  var labels = {
    pl: { text: 'Zarezerwuj pobyt', mobile: 'Zarezerwuj pobyt', href: '/#availability-search' },
    en: { text: 'Book your stay', mobile: 'Book your stay', href: '/en/#availability-search' },
    de: { text: 'Aufenthalt buchen', mobile: 'Aufenthalt buchen', href: '/de/#availability-search' },
    cz: { text: 'Rezervovat pobyt', mobile: 'Rezervovat pobyt', href: '/cz/#availability-search' },
    ua: { text: 'Забронювати проживання', mobile: 'Забронювати проживання', href: '/ua/#availability-search' }
  };
  var cfg = labels[locale] || labels.pl;
  var searchLink = document.querySelector('header nav a[href*="#availability-search"]');
  var bookingHref = searchLink ? searchLink.getAttribute('href') : cfg.href;

  if (document.querySelector('.sticky-cta') || document.querySelector('.sticky-cta-bar')) return;
  var mobileCtaBar = document.querySelector('.mobile-cta-bar');
  var homeActions = document.querySelector('.conversion-home-actions');

  if (homeActions && mobileCtaBar && mobileCtaBar.hasAttribute('data-after-home-actions')) {
    var header = document.querySelector('header.header');
    var scheduled = false;
    function updateHomeBar() {
      scheduled = false;
      var headerBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
      mobileCtaBar.hidden = homeActions.getBoundingClientRect().bottom > headerBottom;
    }
    function scheduleHomeBar() {
      if (!scheduled) {
        scheduled = true;
        window.requestAnimationFrame(updateHomeBar);
      }
    }
    updateHomeBar();
    window.addEventListener('scroll', scheduleHomeBar, { passive: true });
    window.addEventListener('resize', scheduleHomeBar);
    window.addEventListener('pageshow', scheduleHomeBar);
    window.addEventListener('load', scheduleHomeBar);
  }

  var desktop = document.createElement('a');
  desktop.className = 'sticky-cta';
  desktop.href = bookingHref;
  desktop.setAttribute('aria-label', cfg.text);
  desktop.innerHTML = '<span class="sticky-cta__dot"></span><span>' + cfg.text + '</span>';

  document.body.appendChild(desktop);

  if (!mobileCtaBar) {
    var mobile = document.createElement('a');
    mobile.className = 'sticky-cta-bar';
    mobile.href = bookingHref;
    mobile.setAttribute('aria-label', cfg.mobile);
    mobile.textContent = cfg.mobile;
    document.body.appendChild(mobile);
  }
})();
