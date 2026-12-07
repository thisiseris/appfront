import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { shortHash } from './util.js';

/**
 * Apple's image CDN serves artwork at any size via the last path segment
 * (".../392x696bb.jpg"). Ask for a sharper version first, fall back to the original.
 */
export function upscaleCandidates(url, kind) {
  if (!/mzstatic\.com/.test(url)) return [url];
  const target = kind === 'icon' ? '1024x1024bb' : '1290x0w';
  const bigger = url.replace(/\/[^/]+?\.(jpg|jpeg|png|webp)$/i, (m, ext) => `/${target}.${ext.toLowerCase() === 'png' ? 'png' : 'jpg'}`);
  return bigger !== url ? [bigger, url] : [url];
}

function extFrom(url, contentType = '') {
  if (/png/i.test(contentType) || /\.png($|\?)/i.test(url)) return 'png';
  if (/webp/i.test(contentType) || /\.webp($|\?)/i.test(url)) return 'webp';
  return 'jpg';
}

async function loadOne(url, fetchImpl) {
  if (url.startsWith('file://') || url.startsWith('/') || url.startsWith('./')) {
    const path = url.startsWith('file://') ? fileURLToPath(url) : url;
    return { data: await readFile(path), ext: extFrom(url) };
  }
  const res = await fetchImpl(url, { headers: { 'user-agent': 'appfront' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return { data: Buffer.from(await res.arrayBuffer()), ext: extFrom(url, res.headers.get('content-type') ?? '') };
}

/** Downloads images once (deduplicated) and returns a map of source URL → { path, data }. */
export async function collectAssets(requests, { fetchImpl = fetch, log = console, concurrency = 6 } = {}) {
  const unique = new Map();
  for (const r of requests) if (r.url && !unique.has(r.url)) unique.set(r.url, r);
  const out = new Map();
  const queue = [...unique.values()];
  async function worker() {
    while (queue.length) {
      const { url, kind } = queue.shift();
      let lastErr;
      for (const candidate of upscaleCandidates(url, kind)) {
        try {
          const { data, ext } = await loadOne(candidate, fetchImpl);
          out.set(url, { path: `assets/${kind}-${shortHash(url)}.${ext}`, data });
          lastErr = null;
          break;
        } catch (e) {
          lastErr = e;
        }
      }
      if (lastErr) log.warn(`! Could not download ${url} (${lastErr.message}) — linking to Apple's copy instead.`);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, queue.length || 1) }, worker));
  return out;
}
