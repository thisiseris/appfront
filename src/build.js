import { readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { collectAssets } from './assets.js';
import { taglineFor } from './config.js';
import { bcp47, langFor, strings } from './locales.js';
import { css } from './style.js';
import { landingPage, notFoundPage, pressPage, privacyPage, supportPage } from './templates.js';
import { joinUrl, rootPrefix, writeOut } from './util.js';
import { createZip } from './zip.js';

function slugify(s) {
  return String(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app';
}

function languageLabel(country, all) {
  const lang = langFor(country);
  let name;
  try {
    name = new Intl.DisplayNames([lang], { type: 'language' }).of(lang);
  } catch {
    name = lang;
  }
  name = name.charAt(0).toLocaleUpperCase(lang) + name.slice(1);
  if (all.filter((c) => langFor(c) === lang).length > 1) {
    try {
      name += ` (${new Intl.DisplayNames([lang], { type: 'region' }).of(country.toUpperCase())})`;
    } catch {
      name += ` (${country.toUpperCase()})`;
    }
  }
  return name;
}

/** Builds the Apple App Site Association file for Universal Links / shared web credentials. */
export function appSiteAssociation(cfg, bundleId) {
  const ul = cfg.universalLinks;
  const appIDs = ul.appIDs?.length ? ul.appIDs : ul.teamId && bundleId ? [`${ul.teamId}.${bundleId}`] : [];
  if (!appIDs.length) return null;
  const doc = {
    applinks: {
      details: [{ appIDs, components: (ul.paths ?? ['*']).map((p) => ({ '/': p })) }],
    },
  };
  if (ul.webcredentials) doc.webcredentials = { apps: appIDs };
  return JSON.stringify(doc, null, 2) + '\n';
}

export function sitemap(cfg, languages, extraPaths) {
  const urls = [];
  const alt = languages.length > 1
    ? languages.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${joinUrl(cfg.siteUrl, l.path)}"/>`).join('\n')
    : '';
  for (const l of languages) {
    urls.push(`  <url>\n    <loc>${joinUrl(cfg.siteUrl, l.path)}</loc>\n${alt ? alt + '\n' : ''}  </url>`);
  }
  for (const p of extraPaths) urls.push(`  <url>\n    <loc>${joinUrl(cfg.siteUrl, p)}</loc>\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

export async function buildSite(cfg, data, outDir, { fetchImpl = fetch, log = console, clean = true } = {}) {
  const countries = cfg.countries.filter((c) => data.locales[c]);
  if (!countries.length) throw new Error('No App Store listing data to build from.');
  const primary = countries[0];
  const primaryApp = data.locales[primary];
  // Apple appends tracking params (e.g. ?uo=4) to store links; publish the clean URL.
  for (const app of Object.values(data.locales)) if (app.trackViewUrl) app.trackViewUrl = app.trackViewUrl.replace(/\?.*$/, '');

  if (clean) await rm(outDir, { recursive: true, force: true });

  const languages = countries.map((c, i) => ({
    country: c,
    path: i === 0 ? '' : `${c}/`,
    hreflang: bcp47(c),
    label: languageLabel(c, countries),
  }));

  // Download every image once; pages reference local copies so the site never breaks when Apple rotates URLs.
  const requests = [];
  for (const c of countries) {
    const app = data.locales[c];
    requests.push({ url: app.artworkUrl512 || app.artworkUrl100, kind: 'icon' });
    for (const s of app.screenshotUrls ?? []) requests.push({ url: s, kind: 'iphone' });
    for (const s of app.ipadScreenshotUrls ?? []) requests.push({ url: s, kind: 'ipad' });
  }
  const assets = await collectAssets(requests, { fetchImpl, log });
  for (const { path, data: buf } of assets.values()) await writeOut(join(outDir, path), buf);
  await writeOut(join(outDir, 'assets/style.css'), css(cfg.accentColor));

  const makeCtx = (country, depth, extra = {}) => {
    const lang = langFor(country);
    const prefix = extra.rootOverride ?? rootPrefix(depth);
    return {
      cfg,
      app: data.locales[country],
      country,
      lang,
      t: strings(lang),
      depth,
      languages,
      reviews: data.reviews?.[country] ?? [],
      tagline: taglineFor(cfg, country),
      asset: (url) => (assets.has(url) ? prefix + assets.get(url).path : url),
      homePath: languages.find((l) => l.country === country)?.path ?? '',
      ...extra,
    };
  };

  const pages = [];
  const write = async (rel, html) => {
    await writeOut(join(outDir, rel), html);
    pages.push(rel);
  };

  for (const l of languages) {
    const depth = l.path ? 1 : 0;
    await write(`${l.path}index.html`, landingPage(makeCtx(l.country, depth, { pagePath: l.path })));
  }

  const extraPaths = [];
  if (cfg.privacy.enabled) {
    let custom;
    if (cfg.privacy.file) custom = await readFile(cfg.privacy.file, 'utf8');
    await write('privacy/index.html', privacyPage(makeCtx(primary, 1, { homePath: '' }), custom));
    extraPaths.push('privacy/');
  }
  if (cfg.support.enabled) {
    await write('support/index.html', supportPage(makeCtx(primary, 1, { homePath: '' })));
    extraPaths.push('support/');
  }
  if (cfg.press.enabled) {
    const slug = slugify(primaryApp.trackName);
    const zipName = `${slug}-press-kit.zip`;
    const list = [];
    const icon = assets.get(primaryApp.artworkUrl512 || primaryApp.artworkUrl100);
    if (icon) list.push({ ...icon, label: 'App icon', downloadName: `${slug}-icon.${icon.path.split('.').pop()}` });
    (primaryApp.screenshotUrls ?? []).forEach((u, i) => {
      const a = assets.get(u);
      if (a) list.push({ ...a, label: `iPhone screenshot ${i + 1}`, downloadName: `${slug}-iphone-${i + 1}.${a.path.split('.').pop()}` });
    });
    (primaryApp.ipadScreenshotUrls ?? []).forEach((u, i) => {
      const a = assets.get(u);
      if (a) list.push({ ...a, label: `iPad screenshot ${i + 1}`, downloadName: `${slug}-ipad-${i + 1}.${a.path.split('.').pop()}` });
    });
    const ctx = makeCtx(primary, 1, { homePath: '' });
    const factSheet = [
      `${primaryApp.trackName}`,
      `Developer: ${primaryApp.sellerName || primaryApp.artistName}`,
      `Category: ${primaryApp.primaryGenreName}`,
      `Version: ${primaryApp.version}`,
      `Price: ${!primaryApp.price ? 'Free' : primaryApp.formattedPrice}`,
      `App Store: ${primaryApp.trackViewUrl}`,
      cfg.siteUrl && `Website: ${cfg.siteUrl}`,
      (cfg.press.contactEmail || cfg.contactEmail) && `Press contact: ${cfg.press.contactEmail || cfg.contactEmail}`,
      '',
      'Description',
      '-----------',
      primaryApp.description,
      '',
    ].filter((l) => typeof l === 'string').join('\n');
    const zip = createZip([
      { name: `${slug}-press-kit/fact-sheet.txt`, data: factSheet },
      ...list.map((a) => ({ name: `${slug}-press-kit/${a.downloadName}`, data: a.data })),
    ]);
    await writeOut(join(outDir, 'press', zipName), zip);
    await write('press/index.html', pressPage(ctx, { assetsList: list, zipName }));
    extraPaths.push('press/');
  }

  const rootPath = cfg.siteUrl ? new URL(cfg.siteUrl).pathname.replace(/\/?$/, '/') : '/';
  await write('404.html', notFoundPage(makeCtx(primary, 0, { rootOverride: rootPath, homePath: '' })));

  await writeOut(join(outDir, '.nojekyll'), '');
  if (cfg.customDomain) await writeOut(join(outDir, 'CNAME'), cfg.customDomain + '\n');
  if (cfg.siteUrl) {
    await writeOut(join(outDir, 'sitemap.xml'), sitemap(cfg, languages, extraPaths));
    await writeOut(join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${joinUrl(cfg.siteUrl, 'sitemap.xml')}\n`);
  } else {
    await writeOut(join(outDir, 'robots.txt'), 'User-agent: *\nAllow: /\n');
  }
  const aasa = appSiteAssociation(cfg, primaryApp.bundleId);
  if (aasa) {
    await writeOut(join(outDir, '.well-known/apple-app-site-association'), aasa);
    pages.push('.well-known/apple-app-site-association');
  }

  return { pages, assetCount: assets.size, languages: languages.map((l) => l.country), app: primaryApp.trackName };
}
