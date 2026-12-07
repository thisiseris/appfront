import { langFor, lookupLang } from './locales.js';

const UA = 'appfront (+https://github.com/thisiseris/appfront)';

async function getJson(url, { fetchImpl = fetch, retries = 3 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchImpl(url, { headers: { 'user-agent': UA, accept: 'application/json' } });
      if (res.ok) return await res.json();
      lastErr = new Error(`HTTP ${res.status} for ${url}`);
      if (![403, 429, 500, 502, 503, 504].includes(res.status)) break;
    } catch (e) {
      lastErr = e;
    }
    if (attempt < retries) await new Promise((r) => setTimeout(r, 800 * 2 ** attempt));
  }
  throw lastErr;
}

export function lookupUrl(appId, country) {
  const params = new URLSearchParams({ id: appId, country, entity: 'software' });
  const lang = lookupLang(langFor(country));
  if (lang) params.set('lang', lang);
  return `https://itunes.apple.com/lookup?${params}`;
}

export function reviewsUrl(appId, country, sort = 'mosthelpful') {
  return `https://itunes.apple.com/${country}/rss/customerreviews/page=1/id=${appId}/sortby=${sort}/json`;
}

/** Normalizes Apple's customer-review RSS JSON into plain review objects. */
export function parseReviews(json) {
  let entries = json?.feed?.entry ?? [];
  if (!Array.isArray(entries)) entries = [entries];
  return entries
    .filter((e) => e?.['im:rating'])
    .map((e) => ({
      id: e.id?.label ?? '',
      author: e.author?.name?.label ?? '',
      rating: Number(e['im:rating']?.label ?? 0),
      title: e.title?.label ?? '',
      content: e.content?.label ?? '',
      version: e['im:version']?.label ?? '',
      updated: e.updated?.label ?? '',
    }));
}

/** Picks the reviews worth showing on a marketing page: high rating, readable length, no duplicates. */
export function selectReviews(reviews, { minRating = 4, max = 6, minLength = 40 } = {}) {
  const seen = new Set();
  return reviews
    .filter((r) => r.rating >= minRating && r.content.trim().length >= minLength && r.content.length <= 600)
    .filter((r) => {
      const key = r.content.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => b.rating - a.rating)
    .slice(0, max);
}

/**
 * Fetches the listing for every configured storefront, plus reviews.
 * Throws if the first (default) storefront has no listing; other missing storefronts are skipped with a warning.
 */
export async function fetchAppData(cfg, { fetchImpl = fetch, log = console } = {}) {
  const data = { fetchedAt: new Date().toISOString(), appId: cfg.appId, locales: {}, reviews: {} };
  for (const country of cfg.countries) {
    const json = await getJson(lookupUrl(cfg.appId, country), { fetchImpl });
    const app = json?.results?.find((r) => String(r.trackId) === String(cfg.appId)) ?? json?.results?.[0];
    if (!app) {
      if (country === cfg.countries[0]) {
        throw new Error(`App ${cfg.appId} was not found in the "${country}" App Store. Check the ID and that the app is live in that storefront.`);
      }
      log.warn(`! App not available in the "${country}" storefront — skipping that language.`);
      continue;
    }
    data.locales[country] = app;
    log.log(`✓ Listing fetched: ${app.trackName} (${country.toUpperCase()}, v${app.version})`);
    if (cfg.reviews.enabled) {
      try {
        const all = [];
        for (const sort of ['mosthelpful', 'mostrecent']) {
          all.push(...parseReviews(await getJson(reviewsUrl(cfg.appId, country, sort), { fetchImpl, retries: 1 })));
        }
        data.reviews[country] = selectReviews(all, cfg.reviews);
        log.log(`  ${data.reviews[country].length} review(s) selected for ${country.toUpperCase()}`);
      } catch (e) {
        log.warn(`! Could not load reviews for ${country.toUpperCase()} (${e.message}) — continuing without them.`);
        data.reviews[country] = [];
      }
    }
  }
  return data;
}
