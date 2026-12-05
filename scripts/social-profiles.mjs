export const socialProfiles = {
  Instagram: 'https://www.instagram.com/adagostay/',
  TikTok: 'https://www.tiktok.com/@adagostay',
  Facebook: 'https://www.facebook.com/AdagoStayApartamenty'
};

export function socialLinks(placement) {
  const iconOnly = placement === 'header';
  return Object.entries(socialProfiles).map(([name, href]) => {
    const network = name.toLowerCase();
    const icon = `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><use href="/assets/img/social-icons.svg#${network}"></use></svg>`;
    const attributes = iconOnly ? ` aria-label="${name}" title="${name}"` : '';
    const content = iconOnly ? icon : `${icon}<span>${name}</span>`;
    return `<a href="${href}" data-social="${network}" data-placement="${placement}" target="_blank" rel="noopener noreferrer"${attributes}>${content}</a>`;
  }).join(' ');
}

const socialGroupLabels = {
  pl: 'Adago Stay w mediach społecznościowych',
  en: 'Adago Stay on social media',
  de: 'Adago Stay in den sozialen Medien',
  cs: 'Adago Stay na sociálních sítích',
  uk: 'Adago Stay у соціальних мережах'
};

export function headerTools(languageSwitch, language) {
  return `<div class="nav-secondary">${languageSwitch}<div class="header-social" role="group" aria-label="${socialGroupLabels[language]}">${socialLinks('header')}</div></div>`;
}
