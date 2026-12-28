import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const candidate = JSON.parse(await readFile(new URL('../docs/vercel-index-redirect.candidate.json', import.meta.url), 'utf8'));
assert.deepEqual(candidate.redirects, [{ source: '/index.html', destination: '/', statusCode: 301 }]);
console.log('PASS inactive Vercel redirect candidate: exact /index.html -> /, HTTP 301; no chained source or loop');

if (process.argv[2]) {
  const preview = new URL(process.argv[2]);
  assert.ok(preview.protocol === 'https:' && preview.hostname.endsWith('.vercel.app')
    && preview.pathname === '/' && !preview.username && !preview.password && !preview.search && !preview.hash,
  'Provide the authorized Vercel Preview origin (https://...vercel.app), not production');
  const get = pathname => fetch(new URL(pathname, preview), {
    redirect: 'manual', signal: AbortSignal.timeout(15000)
  });

  const old = await get('/index.html');
  assert.equal(old.status, 301, 'Vercel Preview alias must return 301');
  assert.ok(old.headers.get('location'), 'Vercel redirect must have Location');
  assert.equal(new URL(old.headers.get('location'), preview).href, new URL('/', preview).href,
    'Location must point directly to the same Preview root');
  await old.body?.cancel();

  const root = await get('/');
  assert.equal(root.status, 200, 'Preview root must return 200 (no chain or loop)');
  assert.match(await root.text(), /<link\b[^>]*rel=["']canonical["'][^>]*href=["']https:\/\/www\.fairyshousehue\.com\/["']/i,
    'Preview root must retain the production canonical');
  const english = await get('/en/index.html');
  assert.equal(english.status, 200, 'English homepage must remain 200');
  assert.match(await english.text(), /<link\b[^>]*rel=["']canonical["'][^>]*href=["']https:\/\/www\.fairyshousehue\.com\/en\/index\.html["']/i,
    'English homepage must retain its own canonical');
  console.log('PASS authorized Preview: /index.html 301 -> / 200 in one hop; English remains 200');
} else {
  console.log('PENDING real HTTP 301 on Vercel Preview (candidate is NOT active; no deployment or external request performed)');
}
