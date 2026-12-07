// Builds the Driftnote fixture site offline (no Apple requests) into ./demo-dist for previewing.
import { buildSite } from '../src/build.js';
import { loadConfig } from '../src/config.js';
import { fetchAppData } from '../src/fetch.js';
import { mockFetch, FIXTURES } from '../test/helpers.js';

const cfg = await loadConfig(FIXTURES + 'appfront.config.json');
const i = process.argv.indexOf('--site-url');
if (process.argv.includes('--local') || i > 0) { cfg.siteUrl = i > 0 ? process.argv[i + 1] : ''; cfg.customDomain = ''; }
const fetchImpl = mockFetch();
const data = await fetchAppData(cfg, { fetchImpl });
const res = await buildSite(cfg, data, 'demo-dist', { fetchImpl });
console.log(`Built ${res.pages.length} pages → demo-dist/`);
