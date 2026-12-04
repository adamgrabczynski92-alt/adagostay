export const socialProfiles = {
  Instagram: 'https://www.instagram.com/adagostay/',
  TikTok: 'https://www.tiktok.com/@adagostay',
  Facebook: 'https://www.facebook.com/AdagoStayApartamenty'
};

export function socialLinks(placement) {
  return Object.entries(socialProfiles).map(([name, href]) => {
    const network = name.toLowerCase();
    const icon = `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><use href="/assets/img/social-icons.svg#${network}"></use></svg>`;
    return `<a href="${href}" data-social="${network}" data-placement="${placement}" target="_blank" rel="noopener noreferrer">${icon}<span>${name}</span></a>`;
  }).join(' ');
}
