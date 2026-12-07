#!/usr/bin/env node
import { access, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { buildSite } from '../src/build.js';
import { loadConfig } from '../src/config.js';
import { fetchAppData } from '../src/fetch.js';
import { parseAppId } from '../src/util.js';

const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

const HELP = `appfront ${pkg.version} — turn your App Store listing into a complete app website

Usage
  appfront init <app-id-or-url> [--country us,de] [--site-url https://…]
  appfront build [--config appfront.config.json] [--out dist] [--data data.json] [--save-data data.json]
  appfront fetch [--config appfront.config.json] [--out data.json]

Commands
  init    Create appfront.config.json for your app
  build   Fetch the live listing and generate the site into ./dist
  fetch   Only download the listing data (useful for debugging or offline builds)

Options
  -c, --config      Path to the config file (default: appfront.config.json)
  -o, --out         Output directory for build (default: dist) or file for fetch
      --data        Build from a saved data file instead of calling Apple
      --save-data   Also save the fetched listing data to this file
      --country     Comma-separated storefronts for init (first one is the default language)
      --site-url    Public URL of the site for init (enables canonical URLs and the sitemap)
  -h, --help        Show this help
  -v, --version     Show the version
`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    config: { type: 'string', short: 'c', default: 'appfront.config.json' },
    out: { type: 'string', short: 'o' },
    data: { type: 'string' },
    'save-data': { type: 'string' },
    country: { type: 'string' },
    'site-url': { type: 'string' },
    force: { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h' },
    version: { type: 'boolean', short: 'v' },
  },
});

const [command, arg] = positionals;

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function init() {
  const appId = parseAppId(arg);
  if (!appId) throw new Error('Usage: appfront init <app-id-or-app-store-url>\nExample: appfront init https://apps.apple.com/us/app/id1234567890');
  const path = resolve(values.config);
  if ((await exists(path)) && !values.force) throw new Error(`${values.config} already exists (use --force to overwrite).`);
  const cfg = {
    appId,
    countries: (values.country ?? 'us').split(',').map((s) => s.trim()).filter(Boolean),
    siteUrl: values['site-url'] ?? '',
    customDomain: '',
    tagline: '',
    accentColor: '#0a84ff',
    contactEmail: '',
    reviews: { enabled: true, minRating: 4, max: 6 },
    privacy: { enabled: true, company: '', address: '', effectiveDate: new Date().toISOString().slice(0, 10), collectsData: false, dataCollected: [], thirdParties: [] },
    support: { enabled: true, faq: [{ q: 'How do I restore my purchases?', a: 'Open Settings in the app and tap **Restore Purchases** while signed in with the same Apple ID.' }] },
    press: { enabled: true },
    universalLinks: { teamId: '', paths: ['*'] },
    links: [],
    showBuiltWith: true,
  };
  await writeFile(path, JSON.stringify(cfg, null, 2) + '\n');
  console.log(`✓ Created ${values.config}\n\nNext: add your contact email and tagline, then run \`npx github:thisiseris/appfront build\`.`);
}

async function loadData(cfg) {
  if (values.data) return JSON.parse(await readFile(resolve(values.data), 'utf8'));
  const data = await fetchAppData(cfg);
  if (values['save-data']) {
    await writeFile(resolve(values['save-data']), JSON.stringify(data, null, 2));
    console.log(`✓ Saved listing data to ${values['save-data']}`);
  }
  return data;
}

async function main() {
  if (values.version) return console.log(pkg.version);
  if (values.help || !command) return console.log(HELP);
  if (command === 'init') return init();
  if (command === 'fetch') {
    const cfg = await loadConfig(values.config);
    const data = await fetchAppData(cfg);
    const out = values.out ?? 'appfront-data.json';
    await writeFile(resolve(out), JSON.stringify(data, null, 2));
    return console.log(`✓ Saved listing data to ${out}`);
  }
  if (command === 'build') {
    const cfg = await loadConfig(values.config);
    const data = await loadData(cfg);
    const out = resolve(values.out ?? 'dist');
    const started = Date.now();
    const res = await buildSite(cfg, data, out);
    console.log(`\n✓ Built ${res.app}: ${res.pages.length} pages, ${res.assetCount} images, languages: ${res.languages.join(', ')} (${Date.now() - started} ms)`);
    console.log(`  Output: ${out}`);
    return;
  }
  throw new Error(`Unknown command "${command}". Run \`appfront --help\`.`);
}

main().catch((err) => {
  console.error(`\n✗ ${err.message}`);
  if (process.env.APPFRONT_DEBUG && err.stack) console.error(err.stack);
  process.exit(1);
});
