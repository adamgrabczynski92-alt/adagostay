import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const languages = { pl: 'PL', en: 'EN', de: 'DE', cs: 'CZ', uk: 'UA' };
const legacyAnchors = {
  en: ['en', 'reviews', 'for-companies'],
  de: ['de', 'bewertungen', 'fuer-firmen'],
  cs: ['cz', 'recenze', 'pro-firmy'],
  uk: ['ua', 'vidhuky', 'dlia-kompanii'],
};

const labels = {
  pl: 'Dostępne wersje językowe tej strony', en: 'Available translations of this page',
  de: 'Verfügbare Sprachversionen dieser Seite', cs: 'Dostupné překlady této stránky',
  uk: 'Доступні переклади цієї сторінки',
};

function attribute(markup, name) {
  return markup.match(new RegExp('(?:^|\\s)' + name + '\\s*=\\s*(["\'])(.*?)\\1', 'i'))?.[2];
}

async function update(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!entry.name.startsWith('.') && entry.name !== 'node_modules') await update(file);
      continue;
    }
    if (entry.name !== 'index.html') continue;
    const before = await readFile(file, 'utf8');
    const head = before.split('</head>')[0];
    const current = attribute(head.match(/<html\b[^>]*>/i)?.[0] || '', 'lang');
    if (!languages[current]) continue;
    const alternates = new Map();
    for (const tag of head.match(/<link\b[^>]*>/gi) || []) {
      if (!(attribute(tag,'rel') || '').split(/\s+/).includes('alternate')) continue;
      const lang = attribute(tag,'hreflang');
      if (!languages[lang]) continue;
      const target = new URL(attribute(tag,'href'), 'https://adagostay.pl');
      if (target.origin !== 'https://adagostay.pl') throw Error('Unexpected alternate '+target.href);
      alternates.set(lang,target.pathname);
    }
    if (!alternates.has(current)) continue;
    const label = labels[current];
    const links = Object.entries(languages)
      .filter(([lang]) => alternates.has(lang))
      .map(([lang, short]) => {
        const active = lang === current ? ' class="active" aria-current="page"' : '';
        return '<a'+active+' href="'+alternates.get(lang)+'" hreflang="'+lang+'">'+short+'</a>';
      }).join('');
    let after = before.replace(/<div\b(?=[^>]*\bclass=["']lang-switch["'])[^>]*>[\s\S]*?<\/div>/,
      '<div class="lang-switch" role="group" aria-label="'+label+'" title="'+label+'">'+links+'</div>');
    if (legacyAnchors[current]) {
      const [directory, reviews, business] = legacyAnchors[current];
      after = after
        .replaceAll(`href="/${directory}/#reviews"`, `href="/${directory}/${reviews}/"`)
        .replaceAll(`href="/${directory}/#benefits"`, `href="/${directory}/${business}/"`);
    }
    if (after !== before) {
      await writeFile(file,after);
      console.log(relative(root,file).split(sep).join('/'));
    }
  }
}

await update(root);
