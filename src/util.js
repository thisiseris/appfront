import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function shortHash(input) {
  return createHash('sha1').update(String(input)).digest('hex').slice(0, 10);
}

export async function writeOut(path, content) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

/** Relative prefix to the site root from a page `depth` folders deep. */
export function rootPrefix(depth) {
  return depth === 0 ? './' : '../'.repeat(depth);
}

/** Joins a site URL and a path, keeping exactly one slash between them. */
export function joinUrl(base, path = '') {
  if (!base) return path;
  return base.replace(/\/+$/, '') + '/' + String(path).replace(/^\/+/, '');
}

/** Turns plain App Store description text into safe HTML paragraphs and lists. */
export function textToHtml(text) {
  const blocks = String(text ?? '').replace(/\r\n?/g, '\n').split(/\n{2,}/);
  const out = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const bullet = /^([•●▪◦\-–*✓✔★])\s*/;
    const bulletLines = lines.filter((l) => bullet.test(l));
    if (bulletLines.length >= 2 && bulletLines.length >= lines.length - 1) {
      let lead = '';
      let items = lines;
      if (!bullet.test(lines[0])) {
        lead = `<p>${esc(lines[0])}</p>`;
        items = lines.slice(1);
      }
      out.push(lead + '<ul>' + items.map((l) => `<li>${esc(l.replace(bullet, ''))}</li>`).join('') + '</ul>');
    } else {
      out.push(`<p>${lines.map(esc).join('<br>')}</p>`);
    }
  }
  return out.join('\n');
}

/** First sentence (or first line) of a text, trimmed to `max` characters. */
export function firstSentence(text, max = 160) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  const m = clean.match(/^(.+?[.!?])(\s|$)/);
  let s = m ? m[1] : clean;
  if (s.length > max) s = s.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
  return s;
}

export function truncate(text, max) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

/** Minimal Markdown → HTML for privacy policies and FAQ answers (headings, lists, links, bold). */
export function markdownToHtml(md) {
  const inline = (s) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+|\/[^)\s]*)\)/g, '<a href="$2">$1</a>');
  const lines = String(md ?? '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let list = null;
  let para = [];
  const flushPara = () => {
    if (para.length) out.push(`<p>${para.map(inline).join(' ')}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list) out.push(`<ul>${list.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`);
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trim();
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    const li = line.match(/^[-*]\s+(.*)$/);
    if (!line) {
      flushPara();
      flushList();
    } else if (h) {
      flushPara();
      flushList();
      const level = Math.min(h[1].length + 1, 4);
      out.push(`<h${level}>${inline(h[2])}</h${level}>`);
    } else if (li) {
      flushPara();
      (list ??= []).push(li[1]);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return out.join('\n');
}

export function formatBytes(bytes) {
  const n = Number(bytes);
  if (!n) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let v = n;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : 1)} ${units[i]}`;
}

/** Extracts a numeric App Store ID from an ID or an apps.apple.com URL. */
export function parseAppId(input) {
  const s = String(input ?? '').trim();
  if (/^\d{6,}$/.test(s)) return s;
  const m = s.match(/id(\d{6,})/);
  return m ? m[1] : null;
}
