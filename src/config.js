import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parseAppId } from './util.js';

export const DEFAULT_CONFIG = {
  appId: '',
  countries: ['us'],
  siteUrl: '',
  customDomain: '',
  accentColor: '#0a84ff',
  tagline: '',
  contactEmail: '',
  reviews: { enabled: true, minRating: 4, max: 6, minLength: 40 },
  privacy: {
    enabled: true,
    file: '',
    effectiveDate: '',
    company: '',
    address: '',
    collectsData: false,
    dataCollected: [],
    thirdParties: [],
  },
  support: { enabled: true, faq: [] },
  press: { enabled: true, contactEmail: '', extraFacts: [] },
  universalLinks: { teamId: '', appIDs: [], paths: ['*'], webcredentials: false },
  links: [],
  headHtml: '',
  showBuiltWith: true,
};

function merge(base, over) {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return over ?? base;
  const out = { ...base };
  for (const [k, v] of Object.entries(over ?? {})) {
    out[k] = typeof base[k] === 'object' && base[k] !== null && !Array.isArray(base[k]) && v && typeof v === 'object' && !Array.isArray(v)
      ? merge(base[k], v)
      : v;
  }
  return out;
}

export function normalizeConfig(raw, baseDir = process.cwd()) {
  const cfg = merge(DEFAULT_CONFIG, raw);
  const errors = [];
  const id = parseAppId(cfg.appId);
  if (!id) errors.push('`appId` must be a numeric App Store ID (or an apps.apple.com URL).');
  cfg.appId = id;
  if (typeof cfg.countries === 'string') cfg.countries = cfg.countries.split(',');
  cfg.countries = [...new Set((cfg.countries ?? []).map((c) => String(c).trim().toLowerCase()).filter(Boolean))];
  if (!cfg.countries.length) cfg.countries = ['us'];
  for (const c of cfg.countries) if (!/^[a-z]{2}$/.test(c)) errors.push(`Invalid country code "${c}" — use two-letter storefront codes like "us" or "de".`);
  if (cfg.siteUrl && !/^https?:\/\//.test(cfg.siteUrl)) errors.push('`siteUrl` must start with http:// or https://');
  if (cfg.customDomain && !cfg.siteUrl) cfg.siteUrl = `https://${cfg.customDomain}`;
  if (!/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(cfg.accentColor)) errors.push('`accentColor` must be a hex color like "#0a84ff".');
  if (cfg.universalLinks.teamId && !/^[A-Z0-9]{10}$/.test(cfg.universalLinks.teamId)) {
    errors.push('`universalLinks.teamId` must be your 10-character Apple Team ID.');
  }
  if (cfg.privacy.file) cfg.privacy.file = resolve(baseDir, cfg.privacy.file);
  if (errors.length) {
    const err = new Error('Invalid appfront config:\n  - ' + errors.join('\n  - '));
    err.code = 'CONFIG';
    throw err;
  }
  return cfg;
}

export async function loadConfig(path) {
  const full = resolve(path);
  let text;
  try {
    text = await readFile(full, 'utf8');
  } catch {
    const err = new Error(`Config file not found: ${full}\nRun \`appfront init <your App Store ID>\` to create one.`);
    err.code = 'CONFIG';
    throw err;
  }
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    const err = new Error(`Could not parse ${full}: ${e.message}`);
    err.code = 'CONFIG';
    throw err;
  }
  return normalizeConfig(raw, dirname(full));
}

/** Tagline for a country: config string, per-country map, or empty. */
export function taglineFor(cfg, country) {
  const t = cfg.tagline;
  if (!t) return '';
  if (typeof t === 'string') return t;
  return t[country] ?? t.default ?? Object.values(t)[0] ?? '';
}
