import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { upscaleCandidates } from '../src/assets.js';
import { appSiteAssociation, buildSite } from '../src/build.js';
import { loadConfig, normalizeConfig } from '../src/config.js';
import { fetchAppData, lookupUrl, parseReviews, selectReviews } from '../src/fetch.js';
import { esc, markdownToHtml, parseAppId, textToHtml } from '../src/util.js';
import { crc32, createZip } from '../src/zip.js';
import { FIXTURES, mockFetch, quietLog } from './helpers.js';

const run = promisify(execFile);

async function buildFixture() {
  const cfg = await loadConfig(join(FIXTURES, 'appfront.config.json'));
  const fetchImpl = mockFetch();
  const data = await fetchAppData(cfg, { fetchImpl, log: quietLog });
  const out = await mkdtemp(join(tmpdir(), 'appfront-'));
  const res = await buildSite(cfg, data, out, { fetchImpl, log: quietLog });
  return { cfg, data, out, res };
}

test('parseAppId accepts IDs and App Store URLs', () => {
  assert.equal(parseAppId('284882215'), '284882215');
  assert.equal(parseAppId('https://apps.apple.com/de/app/facebook/id284882215?l=en'), '284882215');
  assert.equal(parseAppId('not an id'), null);
});

test('config validation reports useful errors', () => {
  assert.throws(() => normalizeConfig({ appId: 'x' }), /appId/);
  assert.throws(() => normalizeConfig({ appId: '123456789', countries: ['usa'] }), /country/);
  assert.throws(() => normalizeConfig({ appId: '123456789', universalLinks: { teamId: 'short' } }), /Team ID/);
  const cfg = normalizeConfig({ appId: '123456789', countries: 'US, de', customDomain: 'x.app' });
  assert.deepEqual(cfg.countries, ['us', 'de']);
  assert.equal(cfg.siteUrl, 'https://x.app');
  assert.equal(cfg.reviews.minRating, 4, 'nested defaults are kept');
});

test('lookup URL asks for the storefront language', () => {
  const u = new URL(lookupUrl('123456789', 'de'));
  assert.equal(u.searchParams.get('country'), 'de');
  assert.equal(u.searchParams.get('lang'), 'de_de');
});

test('reviews: parsed, filtered by rating and length, deduplicated', async () => {
  const raw = JSON.parse(await readFile(join(FIXTURES, 'reviews-us.json'), 'utf8'));
  const all = parseReviews(raw);
  assert.equal(all.length, 6);
  const picked = selectReviews(all, { minRating: 4, max: 6, minLength: 40 });
  assert.equal(picked.length, 3);
  assert.ok(picked.every((r) => r.rating >= 4));
  assert.ok(!picked.some((r) => r.content === 'good'));
});

test('description text becomes paragraphs and bullet lists, escaped', () => {
  const html = textToHtml('Intro <b>\n\nFEATURES\n• One\n• Two');
  assert.match(html, /<p>Intro &lt;b&gt;<\/p>/);
  assert.match(html, /<p>FEATURES<\/p><ul><li>One<\/li><li>Two<\/li><\/ul>/);
  assert.equal(esc(`"'<>&`), '&quot;&#39;&lt;&gt;&amp;');
  assert.match(markdownToHtml('## Title\n- **a** [x](https://x.y)'), /<h3>Title<\/h3>\n<ul><li><strong>a<\/strong> <a href="https:\/\/x.y">x<\/a><\/li><\/ul>/);
  assert.doesNotMatch(markdownToHtml('[x](javascript:alert(1))'), /href="javascript/);
});

test('artwork URLs are upscaled with a fallback to the original', () => {
  const u = 'https://is1-ssl.mzstatic.com/image/thumb/a/b.jpg/392x696bb.jpg';
  assert.deepEqual(upscaleCandidates(u, 'iphone'), ['https://is1-ssl.mzstatic.com/image/thumb/a/b.jpg/1290x0w.jpg', u]);
  assert.match(upscaleCandidates(u.replace('392x696bb.jpg', '512x512bb.png'), 'icon')[0], /1024x1024bb\.png$/);
});

test('zip writer produces a valid archive', async () => {
  assert.equal(crc32(Buffer.from('hello')), 0x3610a686);
  const zip = createZip([{ name: 'a/b.txt', data: 'hello' }, { name: 'c.bin', data: Buffer.from([1, 2, 3]) }]);
  const dir = await mkdtemp(join(tmpdir(), 'zip-'));
  const file = join(dir, 't.zip');
  await (await import('node:fs/promises')).writeFile(file, zip);
  const { stdout } = await run('python3', ['-c', `import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(",".join(z.namelist()));print(z.read("a/b.txt").decode())`, file]);
  assert.equal(stdout.trim(), 'a/b.txt,c.bin\nhello');
});

test('AASA file uses team ID + bundle ID', () => {
  const cfg = normalizeConfig({ appId: '123456789', universalLinks: { teamId: 'ABCDE12345', paths: ['/x/*'] } });
  const doc = JSON.parse(appSiteAssociation(cfg, 'com.example.app'));
  assert.deepEqual(doc.applinks.details[0].appIDs, ['ABCDE12345.com.example.app']);
  assert.deepEqual(doc.applinks.details[0].components, [{ '/': '/x/*' }]);
  assert.equal(appSiteAssociation(normalizeConfig({ appId: '123456789' }), 'com.example.app'), null);
});

test('full build from fixtures produces a complete site', async () => {
  const { out, res } = await buildFixture();
  for (const f of ['index.html', 'de/index.html', 'privacy/index.html', 'support/index.html', 'press/index.html', '404.html',
    'sitemap.xml', 'robots.txt', 'CNAME', '.nojekyll', 'assets/style.css', '.well-known/apple-app-site-association', 'press/driftnote-press-kit.zip']) {
    await stat(join(out, f));
  }
  assert.deepEqual(res.languages, ['us', 'de']);
  // icon + 5 US + 5 DE iPhone shots + 2 iPad shots, all downloaded locally
  assert.equal(res.assetCount, 13);

  const home = await readFile(join(out, 'index.html'), 'utf8');
  assert.match(home, /<html lang="en-US">/);
  assert.match(home, /<title>Driftnote — Capture a thought in seconds\. Keep a journal for years\.<\/title>/);
  assert.match(home, /<meta name="apple-itunes-app" content="app-id=6470000001">/);
  assert.match(home, /<link rel="canonical" href="https:\/\/driftnote\.example\.com\/">/);
  assert.match(home, /hreflang="de-DE" href="https:\/\/driftnote\.example\.com\/de\/"/);
  assert.match(home, /hreflang="x-default"/);
  assert.match(home, /Finally a journal I stick with/);
  assert.doesNotMatch(home, /Crashes when I add a photo/, 'low ratings are not shown');
  assert.match(home, /src="\.\/assets\/iphone-[0-9a-f]+\.jpg"/);
  assert.doesNotMatch(home, /src="https:\/\/is1-ssl\.mzstatic/, 'images are served locally');
  const ld = JSON.parse(home.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(ld['@type'], 'MobileApplication');
  assert.equal(ld.aggregateRating.ratingCount, 1284);

  const de = await readFile(join(out, 'de/index.html'), 'utf8');
  assert.match(de, /<html lang="de-DE">/);
  assert.match(de, /Gedanken in Sekunden notieren/);
  assert.match(de, /Neuerungen/);
  assert.match(de, /src="\.\.\/assets\//);
  assert.match(de, /badges\/download-on-the-app-store\/black\/de-de/);

  const sitemap = await readFile(join(out, 'sitemap.xml'), 'utf8');
  assert.match(sitemap, /<loc>https:\/\/driftnote\.example\.com\/press\/<\/loc>/);
  const privacy = await readFile(join(out, 'privacy/index.html'), 'utf8');
  assert.match(privacy, /TelemetryDeck/);
  assert.match(privacy, /Vechta, Germany/);
  const support = await readFile(join(out, 'support/index.html'), 'utf8');
  assert.match(support, /mailto:hello@driftnote\.example\.com\?subject=Driftnote%202\.4\.0/);
  assert.match(support, /Restore Purchases/);
  const notFound = await readFile(join(out, '404.html'), 'utf8');
  assert.match(notFound, /href="\/assets\/style\.css"/, '404 uses root-absolute paths');

  const { stdout } = await run('python3', ['-c', 'import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(len(z.namelist()))', join(out, 'press/driftnote-press-kit.zip')]);
  assert.equal(stdout.trim(), '9', 'fact sheet + icon + 5 iPhone + 2 iPad');
});

test('CLI builds from a saved data file', async () => {
  const { data } = await buildFixture();
  const dir = await mkdtemp(join(tmpdir(), 'cli-'));
  // Point image URLs at the local fixture files so the CLI runs without network.
  const img = (u) => 'file://' + join(FIXTURES, 'images', u.split('/').slice(-2)[0]);
  for (const app of Object.values(data.locales)) {
    app.artworkUrl512 = img(app.artworkUrl512);
    app.screenshotUrls = app.screenshotUrls.map(img);
    app.ipadScreenshotUrls = app.ipadScreenshotUrls.map(img);
  }
  const dataFile = join(dir, 'data.json');
  await (await import('node:fs/promises')).writeFile(dataFile, JSON.stringify(data));
  const bin = fileURLToPath(new URL('../bin/appfront.js', import.meta.url));
  const { stdout } = await run('node', [bin, 'build', '-c', join(FIXTURES, 'appfront.config.json'), '--data', dataFile, '--out', join(dir, 'site')]);
  assert.match(stdout, /Built Driftnote: \d+ pages, 13 images, languages: us, de/);
  const files = await readdir(join(dir, 'site', 'assets'));
  assert.equal(files.length, 14);
});

test('CLI init writes a starter config', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'init-'));
  const bin = fileURLToPath(new URL('../bin/appfront.js', import.meta.url));
  await run('node', [bin, 'init', 'https://apps.apple.com/us/app/x/id123456789', '--country', 'us,de', '-c', join(dir, 'c.json')]);
  const cfg = JSON.parse(await readFile(join(dir, 'c.json'), 'utf8'));
  assert.equal(cfg.appId, '123456789');
  assert.deepEqual(cfg.countries, ['us', 'de']);
  await assert.rejects(run('node', [bin, 'init', '123456789', '-c', join(dir, 'c.json')]), /already exists/);
});
