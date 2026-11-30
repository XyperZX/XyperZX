// URL slugs per language
export const LANGS = ['el', 'en', 'de', 'fr'];
export const SITE = 'https://linearedge.gr';

export const slugs = {
  products: { el: 'proionta', en: 'products', de: 'produkte', fr: 'produits' },
  architects: { el: 'architektones', en: 'architects', de: 'architekten', fr: 'architectes' },
  projects: { el: 'efarmoges', en: 'applications', de: 'anwendungen', fr: 'applications' },
  guides: { el: 'odigoi', en: 'guides', de: 'ratgeber', fr: 'guides' },
  resources: { el: 'pistopoiitika', en: 'certificates', de: 'zertifikate', fr: 'certificats' },
  about: { el: 'etaireia', en: 'company', de: 'unternehmen', fr: 'entreprise' },
  contact: { el: 'epikoinonia', en: 'contact', de: 'kontakt', fr: 'contact' },
  portal: { el: 'portal', en: 'portal', de: 'portal', fr: 'portal' },
  terms: { el: 'oroi-xrisis', en: 'terms', de: 'nutzungsbedingungen', fr: 'conditions' },
  privacy: { el: 'aporrito', en: 'privacy', de: 'datenschutz', fr: 'confidentialite' },
  cookies: { el: 'cookies', en: 'cookies', de: 'cookies', fr: 'cookies' },
};

export const url = (lang, key, ...rest) => {
  const parts = [lang];
  if (key && key !== 'home') parts.push(slugs[key][lang]);
  parts.push(...rest.filter(Boolean));
  return '/' + parts.join('/') + '/';
};
