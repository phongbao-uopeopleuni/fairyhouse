import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { preview } from 'vite';

const canonicalOrigin = 'https://www.fairyshousehue.com';
const internalHosts = new Set(['www.fairyshousehue.com', 'fairyshousehue.com']);
const dist = path.resolve('dist');

function tags(html, name) {
  return [...html.matchAll(new RegExp('<' + name + '\\b[^>]*>', 'gi'))].map(match => {
    const attributes = {};
    for (const [, key, double, single, bare] of match[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
      attributes[key.toLowerCase()] = double ?? single ?? bare;
    }
    return attributes;
  });
}

function assertIndexable(html, headers, canonical) {
  const links = tags(html, 'link').filter(tag => tag.rel?.toLowerCase().split(/\s+/).includes('canonical'));
  assert.deepEqual(links.map(tag => tag.href), [canonical], canonical + ': canonical mismatch');
  const robots = tags(html, 'meta')
    .filter(tag => ['robots', 'googlebot', 'googlebot-news'].includes(tag.name?.toLowerCase()))
    .map(tag => tag.content ?? '');
  robots.push(headers.get('x-robots-tag') ?? '');
  assert.ok(!robots.some(value => /\b(?:noindex|none)\b/i.test(value)), canonical + ': blocked by robots directive');
}

function checkLink(value, page) {
  if (!value) return;
  let url;
  try { url = new URL(value, page); } catch { return; }
  if (!internalHosts.has(url.hostname)) return;
  assert.notEqual(url.pathname, '/index.html', page + ': internal link to deprecated /index.html: ' + value);
  assert.ok(!['/en', '/en/'].includes(url.pathname),
    page + ': use /en/index.html instead of the English homepage alias: ' + value);
}

function checkJsonLd(value, page) {
  if (typeof value === 'string') checkLink(value, page);
  else if (value !== null && typeof value === 'object') {
    for (const item of Object.values(value)) checkJsonLd(item, page);
  }
}

async function htmlFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(file));
    else if (entry.name.endsWith('.html')) files.push(file);
  }
  return files;
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false } });
try {
  const { port } = server.httpServer.address();
  const origin = 'http://127.0.0.1:' + port;
  const get = pathname => fetch(origin + pathname, { redirect: 'manual', signal: AbortSignal.timeout(10000) });

  const sitemap = await get('/sitemap.xml');
  assert.equal(sitemap.status, 200, 'Sitemap must return HTTP 200');
  const urls = [...(await sitemap.text()).matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(match => match[1]);
  assert.equal(urls.length, 25, 'Expected exactly 25 sitemap URLs');
  assert.equal(new Set(urls).size, urls.length, 'Duplicate sitemap URLs');
  assert.ok(urls.includes(canonicalOrigin + '/'), 'Vietnamese homepage missing from sitemap');
  assert.ok(urls.includes(canonicalOrigin + '/en/index.html'), 'English homepage missing from sitemap');

  let indexableCount = 0;
  for (const canonical of urls) {
    const url = new URL(canonical);
    assert.equal(url.origin, canonicalOrigin, 'Noncanonical sitemap domain: ' + canonical);
    assert.notEqual(url.pathname, '/index.html', 'Deprecated homepage appears in sitemap');
    const response = await get(url.pathname + url.search);
    assert.equal(response.status, 200, canonical + ': must return HTTP 200 without redirect');
    assertIndexable(await response.text(), response.headers, canonical);
    indexableCount++;
  }
  console.log('PASS sitemap 200, self-canonical, no noindex: ' + indexableCount + '/' + urls.length);

  let pageCount = 0;
  for (const file of await htmlFiles(dist)) {
    const relative = path.relative(dist, file).split(path.sep).join('/');
    const page = canonicalOrigin + (relative === 'index.html' ? '/' : '/' + relative);
    const html = await readFile(file, 'utf8');
    for (const tag of [...tags(html, 'a'), ...tags(html, 'link')]) checkLink(tag.href, page);
    for (const tag of tags(html, 'meta')) {
      if (['og:url', 'twitter:url'].includes(tag.property ?? tag.name)) checkLink(tag.content, page);
    }
    for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      checkJsonLd(JSON.parse(match[1]), page);
    }
    pageCount++;
  }
  console.log('PASS no Vietnamese or English homepage aliases in ' + pageCount + ' built HTML files (anchors, metadata, JSON-LD)');

  const alias = await get('/index.html');
  assert.equal(alias.status, 200, 'Vite serves the original homepage alias');
  assertIndexable(await alias.text(), alias.headers, canonicalOrigin + '/');
  console.log('PASS /index.html on local Vite serves HTTP 200 with canonical /; Vercel redirect is a separate gate');
  console.log('PASS English homepage remains HTTP 200 and self-canonical (included in sitemap above)');
} finally {
  await server.close();
}
