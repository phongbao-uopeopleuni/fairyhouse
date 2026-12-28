import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const candidate = JSON.parse(await readFile(new URL('../docs/vercel-index-redirect.candidate.json', import.meta.url), 'utf8'));
assert.deepEqual(candidate.redirects, [{ source: '/index.html', destination: '/', statusCode: 301 }]);
console.log('PASS candidate file: exact /index.html -> /, HTTP 301');

async function hasIndexRule(file, text) {
  if (file !== 'vercel.ts') {
    const config = JSON.parse(text);
    return config.redirects?.some(rule => rule.source === '/index.html')
      || config.routes?.some(rule => rule.src === '/index.html');
  }

  // Inspect literal rules without importing or running the deployment config.
  const { default: ts } = await import('typescript');
  const config = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
  function containsRule(node) {
    if (ts.isPropertyAssignment(node) && ['source', 'src'].includes(node.name.text)) {
      assert.ok(ts.isStringLiteralLike(node.initializer), 'Cannot verify a dynamic source in vercel.ts');
      return node.initializer.text === '/index.html';
    }
    return ts.forEachChild(node, containsRule);
  }
  return containsRule(config);
}

if (process.argv.length > 2) {
  assert.ok(process.argv.length === 3 && /^https:\/\/(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+vercel\.app\/?$/i.test(process.argv[2]),
    'Provide only an authorized https://<deployment>.vercel.app Preview origin');
  const preview = new URL(process.argv[2]);
  const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  const headers = secret ? { 'x-vercel-protection-bypass': secret } : {};
  async function get(pathname) {
    try {
      return await fetch(new URL(pathname, preview), {
        headers, redirect: 'manual', signal: AbortSignal.timeout(15000)
      });
    } catch {
      throw new Error('Preview request failed or timed out for ' + pathname);
    }
  }

  for (const query of ['', '?utm_source=test']) {
    const source = new URL('/index.html' + query, preview);
    const old = await get(source.pathname + source.search);
    assert.equal(old.status, 301, 'Vercel Preview alias must return 301');
    const location = old.headers.get('location');
    await old.body?.cancel();
    assert.ok(location, 'Vercel redirect must have Location');
    assert.ok(new URL(location, source).href === new URL('/' + query, preview).href,
      'Location must point directly to the same Preview root and preserve the query');

    const root = await get('/' + query);
    assert.equal(root.status, 200, 'Preview root must return 200 (no chain or loop)');
    assert.match(await root.text(), /<link\b[^>]*rel=["']canonical["'][^>]*href=["']https:\/\/www\.fairyshousehue\.com\/["']/i,
      'Preview root must retain the production canonical');
  }
  const english = await get('/en/index.html');
  assert.equal(english.status, 200, 'English homepage must remain 200');
  assert.match(await english.text(), /<link\b[^>]*rel=["']canonical["'][^>]*href=["']https:\/\/www\.fairyshousehue\.com\/en\/index\.html["']/i,
    'English homepage must retain its own canonical');
  console.log('PASS authorized Preview: /index.html 301 -> / 200 with and without query in one hop; English remains 200');
} else {
  for (const file of ['vercel.json', 'vercel.ts', 'now.json']) {
    let text;
    try {
      text = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT') continue;
      throw error;
    }
    assert.ok(!await hasIndexRule(file, text), 'ACTIVE /index.html rule in ' + file + ' at repository root');
    console.log('PASS ' + file + ': /index.html rule is inactive');
  }
  console.log('PENDING HTTP 301 on Vercel Preview (no active /index.html rule in root config, no requests sent)');
}
