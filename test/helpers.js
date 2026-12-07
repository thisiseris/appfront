import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const FIX = fileURLToPath(new URL('./fixtures/', import.meta.url));

/** Offline stand-in for Apple's endpoints, serving the files in test/fixtures. */
export function mockFetch({ log = [] } = {}) {
  return async (url) => {
    log.push(url);
    const u = new URL(url);
    let file;
    let type = 'application/json';
    if (u.hostname === 'itunes.apple.com' && u.pathname === '/lookup') {
      file = `lookup-${u.searchParams.get('country')}.json`;
    } else if (u.hostname === 'itunes.apple.com' && u.pathname.includes('/rss/customerreviews/')) {
      file = `reviews-${u.pathname.split('/')[1]}.json`;
    } else if (u.hostname.endsWith('mzstatic.com')) {
      const parts = u.pathname.split('/');
      file = `images/${parts[parts.length - 2]}`;
      type = file.endsWith('.png') ? 'image/png' : 'image/jpeg';
    }
    try {
      const body = await readFile(FIX + file);
      return new Response(body, { status: 200, headers: { 'content-type': type } });
    } catch {
      return new Response('not found', { status: 404 });
    }
  };
}

export const quietLog = { log() {}, warn() {} };
export const FIXTURES = FIX;
