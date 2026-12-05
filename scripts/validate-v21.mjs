import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { revisionedPath } from './asset-revisions.mjs';
import { socialProfiles } from './social-profiles.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function walk(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (['.git', 'node_modules'].includes(entry.name)) continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await walk(full));
    else result.push(full);
  }
  return result;
}

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

function tags(html, name) {
  return html.match(new RegExp('<' + name + '\\b[^>]*>', 'gi')) || [];
}

function attr(tag, name) {
  return tag?.match(new RegExp(`\\s${name}=["']([^"']*)["']`, 'i'))?.[1] || '';
}

function hasAttr(tag, name) {
  return new RegExp('\\s' + name + '(?=[\\s=>/])', 'i').test(tag || '');
}

function hasClass(tag, value) {
  return attr(tag, 'class').split(/\s+/).includes(value);
}

const files = await walk(root);
const htmlFiles = files.filter(file => file.endsWith('.html'));
const documents = await Promise.all(htmlFiles.map(async file => ({ file, html: await readFile(file, 'utf8') })));
const content = documents.filter(item => item.html.includes('<footer class="footer">'));

const blogEditions = { pl: 'pl', en: 'en', de: 'de', cs: 'cz', uk: 'ua' };
const postPath = /^(?:pl|en|de|cz|ua)\/blog\/[^/]+\/index\.html$/;
const posts = content.filter(({file}) => postPath.test(path.relative(root, file).split(path.sep).join('/')));
expect(htmlFiles.length - posts.length === 101, 'Nieoczekiwana liczba plików HTML poza artykułami bloga');
expect(content.length - posts.length === 62, 'Nieoczekiwana liczba stron treści poza artykułami bloga');

const polishTopics = new Set(posts.filter(({file}) => file.startsWith(path.join(root, 'pl', 'blog') + path.sep))
  .map(({file}) => '/pl/blog/' + path.basename(path.dirname(file)) + '/'));
expect(polishTopics.size >= 19, 'Brakuje opublikowanych poradników w polskim spisie');
for (const [language, directory] of Object.entries(blogEditions)) {
  const base = '/' + directory + '/blog/';
  const index = await readFile(path.join(root, directory, 'blog', 'index.html'), 'utf8');
  const main = index.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0] || '';
  const listed = tags(main, 'a').map(a => attr(a, 'href')).filter(href => href.startsWith(base) && href !== base);
  const pages = posts.filter(({file}) => file.startsWith(path.join(root, directory, 'blog') + path.sep));
  const listedSet = new Set(listed);
  expect(pages.length === polishTopics.size && listed.length === pages.length && listedSet.size === pages.length, 'Nierówny lub powielony spis poradników: ' + language);
  const topics = new Set();
  for (const {file, html} of pages) {
    expect(listedSet.has(base + path.basename(path.dirname(file)) + '/'), 'Poradnika nie ma w spisie: ' + file);
    const alternates = tags(html, 'link').filter(t => attr(t, 'rel') === 'alternate' && attr(t, 'hreflang'));
    for (const lang of Object.keys(blogEditions)) {
      expect(alternates.filter(t => attr(t, 'hreflang') === lang).length === 1, 'Brak jednoznacznego tłumaczenia ' + lang + ': ' + file);
    }
    const pl = alternates.find(t => attr(t, 'hreflang') === 'pl');
    const topic = new URL(attr(pl, 'href')).pathname;
    expect(polishTopics.has(topic) && !topics.has(topic), 'Nieprawidłowe powiązanie poradnika z polskim tematem: ' + file);
    topics.add(topic);
  }
}
for (const {file, html} of content) {
  const header = html.match(/<header\b[\s\S]*?<\/header>/i)?.[0] || '';
  const headerLinks = tags(header, 'a').filter(a => attr(a, 'data-placement') === 'header');
  expect(headerLinks.length === Object.keys(socialProfiles).length, 'Niepoprawna liczba profili w nagłówku: ' + file);
  for (const [name, url] of Object.entries(socialProfiles)) {
    expect(headerLinks.some(a => attr(a, 'href') === url && attr(a, 'aria-label') === name && attr(a, 'data-social') === name.toLowerCase()), 'Niepoprawny profil ' + name + ' w nagłówku: ' + file);
    const matches = tags(html, 'a').filter(a => attr(a, 'data-social') === name.toLowerCase() && attr(a, 'data-placement') === 'footer' && attr(a, 'href') === url);
    expect(matches.length === 1, 'Niepoprawny profil ' + name + ' w stopce: ' + file);
    if (file.endsWith(path.join('kontakt', 'index.html'))) {
      expect(tags(html, 'a').some(a => attr(a, 'data-placement') === 'contact' && attr(a, 'href') === url), 'Brak profilu w kontakcie: ' + name);
    }
  }
}
expect(content.filter(({html}) => tags(html, 'a').some(a => attr(a, 'data-social') === 'facebook' && attr(a, 'data-placement') === 'contact')).length === 5, 'Niepoprawna liczba stron kontaktu z Facebookiem');
const enquiries = content.filter(({html}) => tags(html, 'form').some(f => hasAttr(f, 'data-form-type')));
for (const {file, html} of enquiries) {
  expect(tags(html, 'div').some(tag => hasClass(tag, 'success-box') && attr(tag, 'role') === 'status'), 'Brak dostępnego komunikatu po zapytaniu: ' + file);
}
expect(documents.filter(item => item.html.includes('System rezerwacji IdoBooking') || item.html.includes('IdoBooking reservation system') || item.html.includes('Reservierungssystem IdoBooking') || item.html.includes('Rezervační systém IdoBooking') || item.html.includes('Система бронювання IdoBooking')).length === 10, 'Niepoprawna liczba polityk IdoBooking');

let jsonLdBlocks = 0;
let facebookSameAs = 0;
let homeSchemas = 0;
let forbiddenRatingSchemas = 0;
let providerOnApartment = 0;
let lodgingBusinessSchemas = 0;
let normalizedInformationPages = 0;
let normalizedOrganizations = 0;
let normalizedBusinessPages = 0;
const stableApartmentCounts = new Map();
for (const { file, html } of documents) {
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), match => match[1]);
  expect(new Set(ids).size === ids.length, `Powielony identyfikator HTML: ${file}`);

  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    jsonLdBlocks += 1;
    let data;
    try { data = JSON.parse(match[1]); }
    catch (error) { throw new Error(`Niepoprawny JSON-LD w ${file}: ${error.message}`); }
    const serialized = JSON.stringify(data);
    if (serialized.includes('"sameAs"') && serialized.includes('https://www.facebook.com/AdagoStayApartamenty')) facebookSameAs += 1;
    const graph = Array.isArray(data['@graph']) ? data['@graph'] : [data];
    if (/"(?:AggregateRating|Review|ratingValue|reviewRating)"/.test(serialized)) forbiddenRatingSchemas += 1;
    if (/"LodgingBusiness"/.test(serialized)) lodgingBusinessSchemas += 1;
    for (const node of graph) {
      if (node['@type'] === 'Organization') {
        expect(node['@id'] === 'https://adagostay.pl/#organization', `Niestabilne @id Organization: ${file}`);
        expect(node.legalName === 'Adam Grabczyński Adago Apartamenty' && node.taxID === '6922479250', `Niepełna identyfikacja firmy: ${file}`);
        expect(node.brand?.['@id'] === 'https://adagostay.pl/#brand', `Brak spójnej marki: ${file}`);
        expect(Array.isArray(node.sameAs) && Object.values(socialProfiles).every(url => node.sameAs.includes(url)), `Brak profili społecznościowych w Organization: ${file}`);
        expect(!node.sameAs.includes('https://wa.me/48786207695') && node.contactPoint?.[0]?.url === 'https://wa.me/48786207695', `WhatsApp powinien być ContactPoint: ${file}`);
        normalizedOrganizations += 1;
      }
      if (node['@type'] === 'Apartment') {
        if (Object.hasOwn(node, 'provider')) providerOnApartment += 1;
        const count = stableApartmentCounts.get(node['@id']) || 0;
        stableApartmentCounts.set(node['@id'], count + 1);
        expect(node.identifier === `adago-${node['@id'].split('-').at(-1)}`, `Niepoprawny identifier apartamentu: ${file}`);
        expect(node.occupancy?.minValue === 1 && node.occupancy?.unitCode === 'C62', `Niepełna occupancy: ${file}`);
        expect(node.petsAllowed === false && node.smokingAllowed === false, `Brak zasad pets/smoking w schema: ${file}`);
        expect(String(node.tourBookingPage || '').includes('?apartment='), `Brak tourBookingPage: ${file}`);
      }
    }
    if (['index.html', 'en/index.html', 'de/index.html', 'cz/index.html', 'ua/index.html'].includes(path.relative(root, file).replaceAll(path.sep, '/'))) {
      const types = new Set(graph.map(node => node['@type']));
      for (const type of ['Organization', 'Brand', 'ImageObject', 'WebSite', 'WebPage', 'ItemList']) {
        expect(types.has(type), `Brak ${type} w schema strony głównej: ${file}`);
      }
      expect(!types.has('LodgingBusiness'), `Strona główna nadal łączy trzy lokale jako LodgingBusiness: ${file}`);
      homeSchemas += 1;
    }
    const relativeSchemaFile = path.relative(root, file).replaceAll(path.sep, '/');
    if (/^(pl|en|de|cz|ua)\/(kontakt|polityka-cookies|polityka-prywatnosci|regulamin|rezerwacja-i-anulacja)\/index\.html$/.test(relativeSchemaFile)) {
      const types = new Set(graph.map(node => node['@type']));
      const page = graph.find(node => node['@type'] === 'WebPage');
      expect(['Organization', 'Brand', 'ImageObject', 'WebSite', 'WebPage'].every(type => types.has(type)), `Niepełny schemat strony informacyjnej: ${file}`);
      expect(page?.about?.['@id'] === 'https://adagostay.pl/#organization', `Błędne about strony informacyjnej: ${file}`);
      normalizedInformationPages += 1;
    }
    if (/^(pl\/dla-firm|en\/for-companies|de\/fuer-firmen|cz\/pro-firmy|ua\/dlia-kompanii)\/index\.html$/.test(relativeSchemaFile)) {
      const types = new Set(graph.map(node => node['@type']));
      expect(['Organization', 'Brand', 'ImageObject', 'WebSite', 'WebPage', 'Service'].every(type => types.has(type)), `Niepełny schemat strony firmowej: ${file}`);
      normalizedBusinessPages += 1;
    }
  }

  for (const link of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) {
    const rel = link[0].match(/rel="([^"]+)"/)?.[1] || '';
    expect(rel.includes('noopener') && rel.includes('noreferrer'), `Brak bezpiecznego rel przy target=_blank: ${file}`);
  }
}
expect(facebookSameAs >= 20, `Zbyt mało schematów sameAs z Facebookiem: ${facebookSameAs}`);
expect(homeSchemas === 5, `Oczekiwano 5 nowych schematów stron głównych, znaleziono ${homeSchemas}`);
expect(forbiddenRatingSchemas === 0, 'Oceny lub cudze recenzje nie mogą być deklarowane w JSON-LD');
expect(lodgingBusinessSchemas === 0, 'Marka nadal jest błędnie przedstawiana jako jeden LodgingBusiness');
expect(normalizedInformationPages === 25, `Oczekiwano 25 spójnych schematów stron informacyjnych, znaleziono ${normalizedInformationPages}`);
expect(normalizedBusinessPages === 5, `Oczekiwano 5 spójnych schematów stron firmowych, znaleziono ${normalizedBusinessPages}`);
expect(normalizedOrganizations === 50, `Oczekiwano 50 spójnych encji Organization, znaleziono ${normalizedOrganizations}`);
expect(providerOnApartment === 0, 'Niedozwolona właściwość provider pozostała przy Apartment');
expect(stableApartmentCounts.size === 3, `Oczekiwano 3 stabilnych encji apartamentów, znaleziono ${stableApartmentCounts.size}`);
for (const apartment of ['oaza', 'antracyt', 'gold']) {
  const id = `https://adagostay.pl/#apartment-${apartment}`;
  expect(stableApartmentCounts.get(id) === 5, `Encja ${apartment} nie występuje w 5 językach`);
}

let apartmentPages = 0;
for (const lang of ['pl', 'en', 'de', 'cz', 'ua']) {
  for (const apartment of ['oaza', 'antracyt', 'gold']) {
    const file = path.join(root, lang, 'apartament', apartment, 'index.html');
    const html = await readFile(file, 'utf8');
    expect(html.includes(`?apartment=${apartment}#availability-search`), `Brak preselekcji ${apartment}: ${file}`);
    expect(!html.includes('href="/#availability-search"') || lang !== 'pl', `Pozostało ogólne CTA: ${file}`);
    expect(/href=["'](?:https:\/\/www\.google\.com\/maps\?|\/(?:[a-z]{2}\/)?(?:opinie|reviews|bewertungen|recenze|vidhuky)\/)/i.test(html), 'Brak odnośnika do źródła lub zasad opinii: ' + file);
    if (apartment === 'gold' && lang !== 'pl') {
      const unsupportedFreeParking = /free parking|kostenloser Parkplatz|parkování zdarma|безкоштовне паркування/i;
      expect(!unsupportedFreeParking.test(html), `Niepotwierdzona informacja o bezpłatnym parkingu Gold w ${file}`);
    }
    apartmentPages += 1;
  }
}
expect(apartmentPages === 15, 'Niepoprawna liczba stron apartamentów');

const homepage = await readFile(path.join(root, 'index.html'), 'utf8');
expect(/<h1\b[^>]*>[\s\S]*?Szczawnie-Zdroju[\s\S]*?Wałbrzychu[\s\S]*?<\/h1>/i.test(homepage), 'Główny H1 powinien wskazywać obie lokalizacje');
expect(!homepage.includes('Zaufanie przed decyzją'), 'Pozostała powtórzona sekcja opinii na stronie głównej');

const directBooking = [
  ['index.html', '/language/1'],
  ['en/index.html', '/language/2'],
  ['de/index.html', '/language/3'],
  ['cz/index.html', '/language/37'],
  ['ua/index.html', '/language/171']
];
for (const [relative, languageToken] of directBooking) {
  const html = await readFile(path.join(root, relative), 'utf8');
  const bookingForm = tags(html, 'form').find(tag => hasClass(tag, 'idobooking-quick-form'));
  const entry = 'https://client60336.idobooking.com/book-now/booking/defaultchoice/currency/0' + languageToken;
  expect(attr(bookingForm, 'action') === entry, 'Niewłaściwa strona lub język rezerwacji: ' + relative);
  const fallback = html.match(/<div\b[^>]*\sdata-booking-fallback\b[^>]*>([\s\S]*?)<\/div>/)?.[1] || '';
  const fallbackLinks = tags(fallback, 'a').map(link => attr(link, 'href'));
  expect(fallbackLinks.some(href => href.split('?')[0] === entry) && fallbackLinks.some(href => href.startsWith('tel:')), 'Brak kalendarza i telefonu dla gościa bez JavaScript: ' + relative);
  for (const [apartment, objectId, city, capacity] of [
    ['oaza', '10', 'szczawno-zdroj', '4'], ['antracyt', '11', 'szczawno-zdroj', '2'], ['gold', '12', 'walbrzych', '4']
  ]) {
    const option = tags(html, 'option').find(tag => attr(tag, 'data-object-id') === objectId);
    expect(attr(option, 'value') === apartment && attr(option, 'data-city') === city && attr(option, 'data-capacity') === capacity, 'Błędne przypisanie apartamentu: ' + apartment + ' w ' + relative);
    expect(tags(html, 'article').some(card => attr(card, 'data-apartment') === apartment && attr(card, 'data-city') === city), 'Brak karty apartamentu w lokalizacji: ' + apartment + ' w ' + relative);
  }
  for (const [city, locationId] of [['szczawno-zdroj', '1'], ['walbrzych', '2']]) {
    expect(tags(html, 'option').some(option => attr(option, 'value') === city && attr(option, 'data-location-id') === locationId), 'Błędna lokalizacja IdoBooking: ' + city + ' w ' + relative);
  }
  expect(!tags(html, 'iframe').some(frame => hasClass(frame, 'idobooking-engine-frame')), 'Zamiast cen gość może zobaczyć blokadę ramki: ' + relative);
  expect(!/9[.,]6\s*(?:<[^>]+>\s*)*Booking\b/i.test(html), 'Nieudokumentowana zbiorcza ocena Booking: ' + relative);
}
for (const city of ['szczawno-zdroj', 'walbrzych']) {
  const landing = await readFile(path.join(root, 'pl/noclegi-' + city, 'index.html'), 'utf8');
  const calendarLinks = tags(landing, 'a').map(link => attr(link, 'href')).filter(href => href.endsWith('#availability-search'));
  expect(calendarLinks.length > 0 && calendarLinks.every(href => href === '/?city=' + city + '#availability-search'), 'Kalendarz musi zachować miasto: ' + city);
}
const splitForms = [
  'index.html', 'en/index.html', 'de/index.html', 'cz/index.html', 'ua/index.html',
  ...['oaza', 'antracyt', 'gold'].map(slug => 'pl/apartament/' + slug + '/index.html')
];
const businessForms = ['pl/dla-firm', 'en/for-companies', 'de/fuer-firmen', 'cz/pro-firmy', 'ua/dlia-kompanii'];
const siteForms = new Map(
  content.map(({file, html}) => [path.relative(root, file).split(path.sep).join('/'), [...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/gi)].map(match => match[0])])
);
function getForm(relative, type) {
  const form = siteForms.get(relative)?.find(block => attr(tags(block, 'form')[0], 'data-form-type') === type);
  expect(form, 'Brak formularza ' + type + ': ' + relative);
  const fields = tags(form, 'input');
  const email = fields.find(input => attr(input, 'name') === 'email');
  const phone = fields.find(input => attr(input, 'name') === 'phone');
  expect(attr(email, 'type') === 'email' && hasAttr(email, 'required'), 'Brak wymaganego e-maila: ' + relative);
  if (phone) expect(attr(phone, 'type') === 'tel' && !hasAttr(phone, 'required'), 'Nieprawidłowe opcjonalne pole telefonu: ' + relative);
  expect(!fields.some(input => attr(input, 'name') === 'contact'), 'Niejednoznaczne pole kontaktu: ' + relative);
  return form;
}
for (const relative of splitForms) {
  const form = getForm(relative, 'availability_inquiry');
  for (const name of ['check_in', 'check_out']) {
    const date = tags(form, 'input').find(input => attr(input, 'name') === name);
    expect(attr(date, 'type') === 'date' && hasAttr(date, 'required'), 'Brak daty zapytania ' + name + ': ' + relative);
  }
  expect(tags(form, 'input').some(input => attr(input, 'type') === 'tel'), 'Brak telefonu przy zapytaniu o pobyt: ' + relative);
}
for (const [relative] of directBooking) {
  const general = getForm(relative, 'general_question');
  expect(!tags(general, 'input').some(input => attr(input, 'type') === 'date' && hasAttr(input, 'required')), 'Pytanie ogólne nie wymaga dat: ' + relative);
  expect(tags(general, 'textarea').some(field => attr(field, 'name') === 'message' && hasAttr(field, 'required')), 'Brak wiadomości w pytaniu ogólnym: ' + relative);
}
for (const directory of businessForms) {
  const form = getForm(directory + '/index.html', 'business_quote');
  const guests = tags(form, 'input').find(input => attr(input, 'name') === 'party_size');
  expect(attr(guests, 'type') === 'number' && attr(guests, 'min') === '1', 'Niepoprawna liczba osób w zapytaniu firmowym: ' + directory);
}

const styledDocuments = documents.filter(item => item.html.includes('/assets/css/'));
const scriptedDocuments = styledDocuments;
function assertVersionedAsset(pages, asset, tagName, attribute) {
  const versions = new Set();
  for (const {html, file} of pages) {
    const references = tags(html, tagName).map(tag => attr(tag, attribute)).filter(value => value.split('?')[0] === asset);
    expect(references.length === 1, 'Niepoprawna liczba odwołań do ' + asset + ': ' + file);
    const version = new URL(references[0], 'https://adagostay.pl').searchParams.get('v');
    expect(version, 'Brak wersji zasobu ' + asset + ': ' + file);
    versions.add(version);
  }
  expect(versions.size === 1, 'Niespójna wersja zasobu ' + asset);
}
for (const [pages, source, tag, attribute] of [
  [styledDocuments, '/assets/css/style.min.css', 'link', 'href'],
  [scriptedDocuments, '/assets/js/site.js', 'script', 'src'],
  [content, '/assets/js/sticky-cta.js', 'script', 'src']
]) {
  const revision = await revisionedPath(root, source);
  const published = await readFile(path.join(root, revision));
  expect(published.equals(await readFile(path.join(root, source))), 'Niezgodna zawartość: ' + revision);
  for (const {file, html} of pages) {
    expect(tags(html, tag).filter(el => attr(el, attribute) === revision).length === 1, 'Brak aktualnego zasobu ' + revision + ': ' + file);
  }
}
const widgetDocuments = directBooking.map(([relative]) => documents.find(({file}) => file === path.join(root, relative)));
assertVersionedAsset(widgetDocuments, '/assets/js/idobooking-widget.js', 'script', 'src');
await access(path.join(root, 'assets/css/style.min.css'));

const privacyDates = {
  pl: '6 września 2026 r.', en: '6 September 2026.', de: '6. September 2026.',
  cz: '6. září 2026.', ua: '6 вересня 2026 року.'
};
for (const [lang, originalDate] of Object.entries(privacyDates)) {
  for (const policy of ['polityka-prywatnosci', 'polityka-cookies']) {
    const html = await readFile(path.join(root, lang, policy, 'index.html'), 'utf8');
    const datedPolicy = tags(html, 'time').some(tag => /^\d{4}-\d{2}-\d{2}$/.test(attr(tag, 'datetime')));
    expect(datedPolicy || (policy === 'polityka-prywatnosci' && html.includes(originalDate)), 'Brak daty aktualizacji: ' + lang + '/' + policy);
  }
}

let internalReferences = 0;
for (const { file, html } of documents) {
  for (const match of html.matchAll(/(?:href|src)="(\/[^"#?]*)(?:[?#][^"]*)?"/g)) {
    const reference = match[1];
    if (!reference || reference === '/') {
      await access(path.join(root, 'index.html'));
      internalReferences += 1;
      continue;
    }
    const relative = reference.replace(/^\//, '');
    const target = reference.endsWith('/') ? path.join(root, relative, 'index.html') : path.join(root, relative);
    try { await access(target); }
    catch { throw new Error(`Uszkodzone odwołanie ${reference} w ${file}`); }
    internalReferences += 1;
  }
}

const siteJs = await readFile(path.join(root, 'assets/js/site.js'), 'utf8');
const bookingJs = await readFile(path.join(root, 'assets/js/idobooking-widget.js'), 'utf8');
const reviewsJs = await readFile(path.join(root, 'assets/js/reviews-carousel.js'), 'utf8');
expect(!siteJs.includes('alert('), 'Pozostały alerty blokujące w formularzach');
expect(siteJs.includes("domains: ['adagostay.pl', 'client60336.idobooking.com', 'engine60336.idobooking.com']"), 'Brak konfiguracji międzydomenowej GA4');
expect(Object.keys(socialProfiles).every(name => siteJs.includes("'click_" + name.toLowerCase() + "'")) && siteJs.includes('adagoTrack(eventName,'), 'Brak pomiaru kliknięć profili');
expect(siteJs.includes("encodeURIComponent(message)"), 'Brak bezpiecznego kodowania wiadomości WhatsApp');
expect(bookingJs.includes("booking_mode: 'top_level'") && bookingJs.includes('window.location.assign('), 'Wyszukiwarka musi przejść do pełnego systemu rezerwacji');
expect(bookingJs.includes('setCustomValidity(') && bookingJs.includes('form.reportValidity()'), 'Brak walidacji liczby gości przed otwarciem oferty');
expect(bookingJs.includes('departure.min = nextDay('), 'Wyszukiwarka musi umożliwiać pobyt na jedną noc');
expect(/ADAGO_MINIMUM_STAY_NIGHTS\s*=\s*1\b/.test(siteJs), 'Formularz powinien umożliwiać zapytanie o jedną noc');
expect(siteJs.includes("window.gtag('consent', 'update'"), 'Brak aktualizacji zgody po ponownej akceptacji analityki');
expect(reviewsJs.includes('userPaused'), 'Brak trwałej pauzy opinii');

console.log(JSON.stringify({
  htmlFiles: htmlFiles.length,
  contentPages: content.length,
  jsonLdBlocks,
  facebookSameAs,
  homeSchemas,
  normalizedInformationPages,
  normalizedBusinessPages,
  normalizedOrganizations,
  stableApartmentEntities: stableApartmentCounts.size,
  apartmentPages,
  directBookingLinks: directBooking.length,
  splitContactForms: splitForms.length,
  styledDocuments: styledDocuments.length,
  internalReferences,
  result: 'OK'
}, null, 2));
