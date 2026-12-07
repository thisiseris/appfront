// Storefront country → main language of that storefront.
const COUNTRY_LANG = {
  us: 'en', gb: 'en', ca: 'en', au: 'en', nz: 'en', ie: 'en', in: 'en', sg: 'en', za: 'en',
  de: 'de', at: 'de', ch: 'de', li: 'de',
  fr: 'fr', be: 'fr', lu: 'fr',
  es: 'es', mx: 'es', ar: 'es', co: 'es', cl: 'es', pe: 'es',
  it: 'it', nl: 'nl', pt: 'pt', br: 'pt',
  jp: 'ja', kr: 'ko', cn: 'zh', tw: 'zh', hk: 'zh',
  ru: 'ru', ua: 'uk', pl: 'pl', cz: 'cs', sk: 'sk', hu: 'hu', ro: 'ro', gr: 'el', tr: 'tr',
  se: 'sv', no: 'nb', dk: 'da', fi: 'fi', il: 'he', sa: 'ar', ae: 'ar', eg: 'ar',
  th: 'th', vn: 'vi', id: 'id', my: 'ms', ph: 'en', al: 'en', xk: 'en', hr: 'hr', si: 'sl', rs: 'sr',
};

// Apple's `lang` parameter for the iTunes Lookup API (gives localized descriptions).
const LOOKUP_LANG = {
  en: 'en_us', de: 'de_de', fr: 'fr_fr', es: 'es_es', it: 'it_it', nl: 'nl_nl', pt: 'pt_br',
  ja: 'ja_jp', ko: 'ko_kr', zh: 'zh_cn', ru: 'ru_ru', pl: 'pl_pl', tr: 'tr_tr', sv: 'sv_se',
  da: 'da_dk', fi: 'fi_fi', nb: 'nb_no',
};

const RTL = new Set(['ar', 'he']);

export function langFor(country) {
  return COUNTRY_LANG[String(country).toLowerCase()] ?? 'en';
}

export function lookupLang(lang) {
  return LOOKUP_LANG[lang];
}

export function isRtl(lang) {
  return RTL.has(lang);
}

/** BCP-47 tag used for hreflang and <html lang>, e.g. de-DE. */
export function bcp47(country) {
  return `${langFor(country)}-${String(country).toUpperCase()}`;
}

/** Locale code for Apple's official "Download on the App Store" badge service. */
export function badgeLocale(country) {
  return `${langFor(country)}-${String(country).toLowerCase()}`;
}

const STRINGS = {
  en: {
    download: 'Download on the App Store', screenshots: 'Screenshots', about: 'About', whatsNew: "What's new",
    version: 'Version', reviews: 'What people say', information: 'Information', developer: 'Developer',
    category: 'Category', size: 'Size', compatibility: 'Compatibility', requires: 'Requires iOS {v} or later',
    languages: 'Languages', ageRating: 'Age rating', price: 'Price', free: 'Free', ratings: '{n} ratings',
    privacy: 'Privacy Policy', support: 'Support', press: 'Press Kit', builtWith: 'Site built with',
    language: 'Language', readMore: 'Read more', notFound: 'Page not found', backHome: 'Back to the homepage',
  },
  de: {
    download: 'Laden im App Store', screenshots: 'Screenshots', about: 'Über die App', whatsNew: 'Neuerungen',
    version: 'Version', reviews: 'Das sagen Nutzer', information: 'Informationen', developer: 'Entwickler',
    category: 'Kategorie', size: 'Größe', compatibility: 'Kompatibilität', requires: 'Erfordert iOS {v} oder neuer',
    languages: 'Sprachen', ageRating: 'Altersfreigabe', price: 'Preis', free: 'Gratis', ratings: '{n} Bewertungen',
    privacy: 'Datenschutz', support: 'Support', press: 'Pressekit', builtWith: 'Website erstellt mit',
    language: 'Sprache', readMore: 'Mehr lesen', notFound: 'Seite nicht gefunden', backHome: 'Zur Startseite',
  },
  fr: {
    download: "Télécharger dans l'App Store", screenshots: "Captures d'écran", about: 'À propos', whatsNew: 'Nouveautés',
    version: 'Version', reviews: 'Ce qu’en disent les utilisateurs', information: 'Informations', developer: 'Développeur',
    category: 'Catégorie', size: 'Taille', compatibility: 'Compatibilité', requires: 'Nécessite iOS {v} ou version ultérieure',
    languages: 'Langues', ageRating: 'Âge', price: 'Prix', free: 'Gratuit', ratings: '{n} notes',
    privacy: 'Confidentialité', support: 'Assistance', press: 'Kit presse', builtWith: 'Site créé avec',
    language: 'Langue', readMore: 'Lire la suite', notFound: 'Page introuvable', backHome: "Retour à l'accueil",
  },
  es: {
    download: 'Descargar en el App Store', screenshots: 'Capturas de pantalla', about: 'Acerca de', whatsNew: 'Novedades',
    version: 'Versión', reviews: 'Lo que dicen los usuarios', information: 'Información', developer: 'Desarrollador',
    category: 'Categoría', size: 'Tamaño', compatibility: 'Compatibilidad', requires: 'Requiere iOS {v} o posterior',
    languages: 'Idiomas', ageRating: 'Edad', price: 'Precio', free: 'Gratis', ratings: '{n} valoraciones',
    privacy: 'Privacidad', support: 'Soporte', press: 'Kit de prensa', builtWith: 'Sitio creado con',
    language: 'Idioma', readMore: 'Leer más', notFound: 'Página no encontrada', backHome: 'Volver al inicio',
  },
  it: {
    download: "Scarica su App Store", screenshots: 'Screenshot', about: 'Informazioni', whatsNew: 'Novità',
    version: 'Versione', reviews: 'Cosa dicono gli utenti', information: 'Informazioni', developer: 'Sviluppatore',
    category: 'Categoria', size: 'Dimensioni', compatibility: 'Compatibilità', requires: 'Richiede iOS {v} o versioni successive',
    languages: 'Lingue', ageRating: 'Età', price: 'Prezzo', free: 'Gratis', ratings: '{n} valutazioni',
    privacy: 'Privacy', support: 'Supporto', press: 'Press kit', builtWith: 'Sito creato con',
    language: 'Lingua', readMore: 'Leggi di più', notFound: 'Pagina non trovata', backHome: 'Torna alla home',
  },
  pt: {
    download: 'Baixar na App Store', screenshots: 'Capturas de tela', about: 'Sobre', whatsNew: 'Novidades',
    version: 'Versão', reviews: 'O que dizem os usuários', information: 'Informações', developer: 'Desenvolvedor',
    category: 'Categoria', size: 'Tamanho', compatibility: 'Compatibilidade', requires: 'Requer iOS {v} ou posterior',
    languages: 'Idiomas', ageRating: 'Classificação', price: 'Preço', free: 'Grátis', ratings: '{n} avaliações',
    privacy: 'Privacidade', support: 'Suporte', press: 'Kit de imprensa', builtWith: 'Site criado com',
    language: 'Idioma', readMore: 'Leia mais', notFound: 'Página não encontrada', backHome: 'Voltar ao início',
  },
  nl: {
    download: 'Download in de App Store', screenshots: 'Schermafbeeldingen', about: 'Over', whatsNew: 'Nieuw',
    version: 'Versie', reviews: 'Wat gebruikers zeggen', information: 'Informatie', developer: 'Ontwikkelaar',
    category: 'Categorie', size: 'Grootte', compatibility: 'Compatibiliteit', requires: 'Vereist iOS {v} of nieuwer',
    languages: 'Talen', ageRating: 'Leeftijd', price: 'Prijs', free: 'Gratis', ratings: '{n} beoordelingen',
    privacy: 'Privacybeleid', support: 'Ondersteuning', press: 'Perskit', builtWith: 'Website gemaakt met',
    language: 'Taal', readMore: 'Lees meer', notFound: 'Pagina niet gevonden', backHome: 'Terug naar home',
  },
  ja: {
    download: 'App Storeからダウンロード', screenshots: 'スクリーンショット', about: '概要', whatsNew: '新機能',
    version: 'バージョン', reviews: 'ユーザーの声', information: '情報', developer: 'デベロッパ',
    category: 'カテゴリ', size: 'サイズ', compatibility: '互換性', requires: 'iOS {v}以降が必要',
    languages: '言語', ageRating: '年齢', price: '価格', free: '無料', ratings: '{n}件の評価',
    privacy: 'プライバシーポリシー', support: 'サポート', press: 'プレスキット', builtWith: 'このサイトの作成:',
    language: '言語', readMore: '続きを読む', notFound: 'ページが見つかりません', backHome: 'ホームに戻る',
  },
};

export function strings(lang) {
  return { ...STRINGS.en, ...(STRINGS[lang] ?? {}) };
}

export function fmt(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
