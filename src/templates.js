import { badgeLocale, bcp47, fmt, isRtl } from './locales.js';
import { esc, firstSentence, formatBytes, joinUrl, markdownToHtml, rootPrefix, textToHtml, truncate } from './util.js';

const PROJECT_URL = 'https://github.com/thisiseris/appfront';

function stars(rating) {
  const pct = Math.max(0, Math.min(100, (Number(rating) / 5) * 100));
  return `<span class="stars" role="img" aria-label="${Number(rating).toFixed(1)} / 5">★★★★★<span style="width:${pct.toFixed(1)}%">★★★★★</span></span>`;
}

function badge(ctx, height = 54) {
  const loc = badgeLocale(ctx.country);
  const base = 'https://tools.applemarketingtools.com/api/badges/download-on-the-app-store';
  return `<a class="badge" href="${esc(ctx.app.trackViewUrl)}" rel="noopener">
<picture><source srcset="${base}/white/${loc}?size=250x83" media="(prefers-color-scheme: dark)"><img src="${base}/black/${loc}?size=250x83" alt="${esc(ctx.t.download)}" height="${height}" width="${Math.round(height * 3)}"></picture></a>`;
}

function priceLabel(ctx) {
  const { app, t } = ctx;
  return !app.price ? t.free : app.formattedPrice;
}

export function iconSrc(ctx) {
  return ctx.asset(ctx.app.artworkUrl512 || ctx.app.artworkUrl100);
}

function jsonLd(ctx, pageUrl) {
  const { app } = ctx;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'MobileApplication',
    name: app.trackName,
    operatingSystem: `iOS ${app.minimumOsVersion ?? ''}`.trim(),
    applicationCategory: app.primaryGenreName,
    description: truncate(app.description, 500),
    url: pageUrl || undefined,
    downloadUrl: app.trackViewUrl,
    image: app.artworkUrl512,
    screenshot: (app.screenshotUrls ?? []).slice(0, 5),
    softwareVersion: app.version,
    author: { '@type': 'Organization', name: app.sellerName || app.artistName, url: app.sellerUrl || undefined },
    offers: { '@type': 'Offer', price: String(app.price ?? 0), priceCurrency: app.currency || 'USD' },
  };
  if (app.userRatingCount > 0) {
    ld.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(app.averageUserRating).toFixed(1),
      ratingCount: app.userRatingCount,
    };
  }
  return JSON.stringify(ld).replace(/</g, '\\u003c');
}

/** Shared <html> shell for every page. */
export function layout(ctx, { title, description, path, body, alternates = [], structuredData = true }) {
  const { cfg, app, t, depth } = ctx;
  const root = ctx.rootOverride ?? rootPrefix(depth);
  const pageUrl = cfg.siteUrl ? joinUrl(cfg.siteUrl, path) : '';
  const icon = iconSrc(ctx);
  const ogImage = cfg.siteUrl && !/^https?:/.test(icon) ? joinUrl(cfg.siteUrl, icon.replace(/^(\.\.\/|\.\/)+/, '')) : icon;
  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width,initial-scale=1">`,
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<meta name="apple-itunes-app" content="app-id=${esc(cfg.appId)}">`,
    `<meta name="theme-color" content="${esc(cfg.accentColor)}">`,
    `<link rel="icon" href="${esc(icon)}">`,
    `<link rel="apple-touch-icon" href="${esc(icon)}">`,
    `<link rel="stylesheet" href="${root}assets/style.css">`,
    pageUrl && `<link rel="canonical" href="${esc(pageUrl)}">`,
    ...alternates.map((a) => `<link rel="alternate" hreflang="${esc(a.hreflang)}" href="${esc(cfg.siteUrl ? joinUrl(cfg.siteUrl, a.path) : root + a.path)}">`),
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    pageUrl && `<meta property="og:url" content="${esc(pageUrl)}">`,
    `<meta property="og:image" content="${esc(ogImage)}">`,
    `<meta name="twitter:card" content="summary">`,
    structuredData && `<script type="application/ld+json">${jsonLd(ctx, pageUrl)}</script>`,
    cfg.headHtml || '',
  ].filter(Boolean);

  const navLinks = [
    cfg.press.enabled && `<a href="${root}press/">${esc(t.press)}</a>`,
    cfg.support.enabled && `<a href="${root}support/">${esc(t.support)}</a>`,
  ].filter(Boolean).join('');

  return `<!doctype html>
<html lang="${esc(bcp47(ctx.country))}"${isRtl(ctx.lang) ? ' dir="rtl"' : ''}>
<head>
${head.join('\n')}
</head>
<body>
<div class="wrap">
<header class="nav"><a class="brand" href="${root}${ctx.homePath ?? ''}"><img src="${esc(icon)}" alt="" width="32" height="32">${esc(app.trackName)}</a><nav class="nav-links">${navLinks}</nav></header>
<main>
${body}
</main>
${footer(ctx)}
</div>
</body>
</html>
`;
}

function footer(ctx) {
  const { cfg, app, t, depth } = ctx;
  const root = ctx.rootOverride ?? rootPrefix(depth);
  const links = [
    cfg.privacy.enabled && `<a href="${root}privacy/">${esc(t.privacy)}</a>`,
    cfg.support.enabled && `<a href="${root}support/">${esc(t.support)}</a>`,
    cfg.press.enabled && `<a href="${root}press/">${esc(t.press)}</a>`,
    ...cfg.links.map((l) => `<a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>`),
  ].filter(Boolean);
  const langs = ctx.languages?.length > 1
    ? `<div class="langs" aria-label="${esc(t.language)}">${ctx.languages
        .map((l) => `<a href="${root}${l.path}" hreflang="${esc(l.hreflang)}"${l.country === ctx.country ? ' aria-current="page"' : ''}>${esc(l.label)}</a>`)
        .join('')}</div>`
    : '';
  const year = new Date().getFullYear();
  const built = cfg.showBuiltWith ? ` · ${esc(t.builtWith)} <a href="${PROJECT_URL}" rel="noopener">appfront</a>` : '';
  return `<footer><div class="cols"><div>© ${year} ${esc(app.sellerName || app.artistName)}${built}</div><nav>${links.join('')}</nav></div>${langs}</footer>`;
}

export function landingPage(ctx) {
  const { app, t, reviews } = ctx;
  const tagline = ctx.tagline || firstSentence(app.description);
  const shots = (app.screenshotUrls?.length ? app.screenshotUrls : app.ipadScreenshotUrls) ?? [];
  const ratingMeta = app.userRatingCount > 0
    ? `<span>${stars(app.averageUserRating)} ${Number(app.averageUserRating).toFixed(1)} · ${esc(fmt(t.ratings, { n: app.userRatingCount.toLocaleString(ctx.lang) }))}</span>`
    : '';
  const hero = `<div class="hero">
<div>
<img class="hero-icon" src="${esc(iconSrc(ctx))}" alt="${esc(app.trackName)} icon" width="112" height="112">
<h1>${esc(app.trackName)}</h1>
<p class="tagline">${esc(tagline)}</p>
<div class="cta">${badge(ctx)}</div>
<div class="meta">${ratingMeta}<span>${esc(priceLabel(ctx))}</span><span>${esc(app.primaryGenreName ?? '')}</span></div>
</div>
${shots[0] ? `<div class="device"><img src="${esc(ctx.asset(shots[0]))}" alt="${esc(app.trackName)} screenshot 1"></div>` : ''}
</div>`;

  const shotSection = shots.length > 1
    ? `<section id="screenshots"><h2>${esc(t.screenshots)}</h2><div class="shots">${shots
        .map((s, i) => `<img src="${esc(ctx.asset(s))}" alt="${esc(app.trackName)} screenshot ${i + 1}" loading="lazy">`)
        .join('')}</div></section>`
    : '';

  const descHtml = textToHtml(app.description);
  const parts = descHtml.split('\n');
  const about = parts.length > 3
    ? `${parts.slice(0, 2).join('\n')}<details><summary>${esc(t.readMore)}</summary>${parts.slice(2).join('\n')}</details>`
    : descHtml;
  const aboutSection = `<section id="about"><h2>${esc(t.about)}</h2><div class="prose">${about}</div></section>`;

  const reviewSection = reviews?.length
    ? `<section id="reviews"><h2>${esc(t.reviews)}</h2><div class="reviews">${reviews
        .map((r) => `<figure class="review">${stars(r.rating)}<h3>${esc(r.title)}</h3><p>${esc(truncate(r.content, 320))}</p><cite>— ${esc(r.author)}</cite></figure>`)
        .join('')}</div></section>`
    : '';

  const date = app.currentVersionReleaseDate ? new Date(app.currentVersionReleaseDate).toLocaleDateString(ctx.lang, { year: 'numeric', month: 'long', day: 'numeric' }) : '';
  const notesSection = app.releaseNotes
    ? `<section id="whats-new"><h2>${esc(t.whatsNew)}</h2><div class="notes"><p class="ver">${esc(t.version)} ${esc(app.version)}${date ? ' · ' + esc(date) : ''}</p><div class="prose">${textToHtml(app.releaseNotes)}</div></div></section>`
    : '';

  const languages = (app.languageCodesISO2A ?? []).map((c) => {
    try {
      return new Intl.DisplayNames([ctx.lang], { type: 'language' }).of(c.toLowerCase());
    } catch {
      return c;
    }
  });
  const facts = [
    [t.developer, app.sellerName || app.artistName],
    [t.category, app.primaryGenreName],
    [t.price, priceLabel(ctx)],
    [t.size, formatBytes(app.fileSizeBytes)],
    [t.compatibility, app.minimumOsVersion ? fmt(t.requires, { v: app.minimumOsVersion }) : ''],
    [t.languages, languages.length > 6 ? `${languages.slice(0, 5).join(', ')} +${languages.length - 5}` : languages.join(', ')],
    [t.ageRating, app.trackContentRating || app.contentAdvisoryRating],
    [t.version, app.version],
  ].filter(([, v]) => v);
  const infoSection = `<section id="info"><h2>${esc(t.information)}</h2><dl class="facts">${facts
    .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
    .join('')}</dl></section>`;

  const finalCta = `<section class="final"><img class="hero-icon" src="${esc(iconSrc(ctx))}" alt="" width="112" height="112"><h2>${esc(app.trackName)}</h2><div class="cta">${badge(ctx)}</div></section>`;

  return layout(ctx, {
    title: `${app.trackName} — ${truncate(tagline, 70)}`,
    description: truncate(tagline, 155),
    path: ctx.pagePath,
    alternates: ctx.languages?.length > 1 ? ctx.languages.concat([{ hreflang: 'x-default', path: ctx.languages[0].path }]) : [],
    body: [hero, shotSection, aboutSection, reviewSection, notesSection, infoSection, finalCta].join('\n'),
  });
}

function defaultPrivacyMarkdown(ctx) {
  const { cfg, app } = ctx;
  const p = cfg.privacy;
  const owner = p.company || app.sellerName || app.artistName;
  const email = p.contactEmail || cfg.contactEmail;
  const lines = [];
  lines.push(`This privacy policy explains how ${owner} ("we") handles information when you use ${app.trackName} (the "App").`);
  lines.push('');
  lines.push('## Information we collect');
  if (!p.collectsData && !p.dataCollected.length) {
    lines.push(`${app.trackName} does not collect, store or share any personal information. Data you create in the App stays on your device${p.icloud ? ' and, if you enable it, in your private iCloud account, which we cannot access' : ''}.`);
  } else {
    lines.push('We collect only the information needed to provide and improve the App:');
    for (const d of p.dataCollected) lines.push(`- ${typeof d === 'string' ? d : `**${d.type}**: ${d.purpose}`}`);
  }
  lines.push('');
  lines.push('## Third-party services');
  if (p.thirdParties.length) {
    lines.push('The App uses the following third-party services, which process data under their own privacy policies:');
    for (const s of p.thirdParties) lines.push(`- ${typeof s === 'string' ? s : s.url ? `[${s.name}](${s.url})` : s.name}${s.purpose ? ` — ${s.purpose}` : ''}`);
  } else {
    lines.push('The App does not include third-party analytics, advertising or tracking services.');
  }
  lines.push('');
  lines.push('## Purchases');
  lines.push('Downloads, purchases and subscriptions are processed by Apple. We do not receive your payment details. Apple\'s handling of your data is described in the [Apple Privacy Policy](https://www.apple.com/legal/privacy/).');
  lines.push('');
  lines.push('## Children');
  lines.push('The App is not directed at children under 13, and we do not knowingly collect information from them.');
  lines.push('');
  lines.push('## Your rights');
  lines.push('Depending on where you live (for example under the EU GDPR), you may have the right to access, correct or delete personal data we hold about you, and to object to its processing. Contact us to make a request.');
  lines.push('');
  lines.push('## Changes');
  lines.push('We may update this policy. The date below shows when it was last changed.');
  lines.push('');
  lines.push('## Contact');
  if (owner) lines.push(`**${owner}**${p.address ? ` — ${p.address}` : ''}`);
  if (email) lines.push(`Email: [${email}](mailto:${email})`);
  return lines.join('\n');
}

export function privacyPage(ctx, customMarkdown) {
  const { cfg, app, t } = ctx;
  const md = customMarkdown ?? defaultPrivacyMarkdown(ctx);
  const date = cfg.privacy.effectiveDate || new Date().toISOString().slice(0, 10);
  return layout(ctx, {
    title: `${t.privacy} — ${app.trackName}`,
    description: `${t.privacy}: ${app.trackName}`,
    path: 'privacy/',
    structuredData: false,
    body: `<article class="page prose"><h1>${esc(t.privacy)}</h1><p class="small">${esc(app.trackName)} · Last updated ${esc(date)}</p>${markdownToHtml(md)}</article>`,
  });
}

export function supportPage(ctx) {
  const { cfg, app, t } = ctx;
  const email = cfg.contactEmail;
  const subject = encodeURIComponent(`${app.trackName} ${app.version} – Support`);
  const faq = cfg.support.faq?.length
    ? `<h2>FAQ</h2><div class="faq">${cfg.support.faq
        .map((f) => `<details><summary>${esc(f.q)}</summary><div>${markdownToHtml(f.a)}</div></details>`)
        .join('')}</div>`
    : '';
  const contact = email
    ? `<div class="card"><h2 style="margin-top:0">Contact</h2><p>Questions, bugs or feature ideas? Email us and include your device model and iOS version if something isn't working.</p><p><a class="button" href="mailto:${esc(email)}?subject=${subject}">${esc(email)}</a></p></div>`
    : '';
  const billing = `<h2>Purchases &amp; subscriptions</h2><ul>
<li><a href="https://apps.apple.com/account/subscriptions" rel="noopener">Manage or cancel a subscription</a> (opens your Apple account settings)</li>
<li><a href="https://reportaproblem.apple.com" rel="noopener">Request a refund from Apple</a> — refunds are handled by Apple, not by us</li>
<li>Restore purchases on a new device from within the app's settings, signed in with the same Apple ID</li>
</ul>`;
  return layout(ctx, {
    title: `${t.support} — ${app.trackName}`,
    description: `Get help with ${app.trackName}: contact, FAQ and purchases.`,
    path: 'support/',
    structuredData: false,
    body: `<article class="page prose"><h1>${esc(t.support)}</h1><p class="lead">Help for ${esc(app.trackName)} on iPhone and iPad.</p>${contact}${faq}${billing}<h2>Current version</h2><p>${esc(app.trackName)} ${esc(app.version)} · requires iOS ${esc(app.minimumOsVersion ?? '')} or later · <a href="${esc(app.trackViewUrl)}">View on the App Store</a></p></article>`,
  });
}

export function pressPage(ctx, { assetsList, zipName }) {
  const { cfg, app, t } = ctx;
  const email = cfg.press.contactEmail || cfg.contactEmail;
  const short = ctx.tagline || firstSentence(app.description);
  const medium = firstSentence(app.description, 400) === app.description ? app.description : (app.description ?? '').split(/\n{2,}/)[0];
  const release = app.releaseDate ? new Date(app.releaseDate).toISOString().slice(0, 10) : '';
  const facts = [
    ['App', app.trackName],
    ['Developer', app.sellerName || app.artistName],
    ['Category', app.primaryGenreName],
    ['First released', release],
    ['Current version', app.version],
    ['Price', !app.price ? 'Free' : app.formattedPrice],
    ['Platform', `iPhone${app.ipadScreenshotUrls?.length ? ', iPad' : ''} · iOS ${app.minimumOsVersion ?? ''}+`],
    ['App Store', app.trackViewUrl],
    ['Website', cfg.siteUrl],
    ['Press contact', email],
    ...cfg.press.extraFacts.map((f) => [f.label, f.value]),
  ].filter(([, v]) => v);
  const gallery = assetsList
    .map((a) => `<a href="../${esc(a.path)}" download="${esc(a.downloadName)}"><img src="../${esc(a.path)}" alt="${esc(a.label)}" loading="lazy">${esc(a.label)}</a>`)
    .join('');
  return layout(ctx, {
    title: `${t.press} — ${app.trackName}`,
    description: `Press kit for ${app.trackName}: fact sheet, descriptions, icon and screenshots.`,
    path: 'press/',
    structuredData: false,
    body: `<article class="page"><h1>${esc(t.press)}</h1><p class="lead">Everything you need to write about ${esc(app.trackName)}. All assets are free to use in coverage of the app.</p>
<p><a class="button" href="${esc(zipName)}" download>Download press kit (.zip)</a></p>
<h2>Fact sheet</h2><dl class="facts">${facts
      .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${/^https?:\/\//.test(v) ? `<a href="${esc(v)}">${esc(v.replace(/^https?:\/\//, '').replace(/\?.*$/, ''))}</a>` : /@/.test(v) ? `<a href="mailto:${esc(v)}">${esc(v)}</a>` : esc(v)}</dd></div>`)
      .join('')}</dl>
<h2>Descriptions</h2>
<h3>Short</h3><div class="copy">${esc(short)}</div>
<h3>Medium</h3><div class="copy">${esc(medium)}</div>
<h3>Full (App Store)</h3><div class="copy">${esc(app.description)}</div>
<h2>Icon &amp; screenshots</h2><div class="gallery">${gallery}</div>
</article>`,
  });
}

export function notFoundPage(ctx) {
  const { t } = ctx;
  return layout(ctx, {
    title: `${t.notFound} — ${ctx.app.trackName}`,
    description: t.notFound,
    path: '404.html',
    structuredData: false,
    body: `<article class="page" style="text-align:center"><h1>${esc(t.notFound)}</h1><p><a class="button" href="${esc(ctx.rootOverride ?? '/')}">${esc(t.backHome)}</a></p></article>`,
  });
}
