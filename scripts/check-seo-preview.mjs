import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const candidate = JSON.parse(await readFile(new URL('../docs/vercel-index-redirect.candidate.json', import.meta.url), 'utf8'));
assert.deepEqual(candidate.redirects, [{ source: '/index.html', destination: '/', statusCode: 301 }]);
console.log('PASS candidate file: exact /index.html -> /, HTTP 301');

// Fail closed: anything that may redirect /index.html but cannot be proven inactive is reported.
const active = reason => ({ state: 'ACTIVE', reason });
const unknown = reason => ({ state: 'CANNOT VERIFY', reason });
const inactive = { state: 'inactive' };
const rank = { inactive: 0, 'CANNOT VERIFY': 1, ACTIVE: 2 };

function sourceState(value, where) {
  if (typeof value !== 'string') return unknown(where + ' is not a string literal');
  const path = value.toLowerCase().replace(/\/+$/, '');
  if (path === '/index.html') return active(where + ' = ' + value);
  // A pattern can only match /index.html when its literal prefix is a prefix of /index.html.
  const special = path.search(/[:()*?+{}[\]\\|^$]/);
  return special >= 0 && '/index.html'.startsWith(path.slice(0, special))
    ? unknown(where + ' pattern ' + value + ' may match /index.html') : inactive;
}

function jsonState(config) {
  if (config.cleanUrls === true) return active('cleanUrls: true redirects /index.html to /');
  if (config.bulkRedirectsPath !== undefined) return unknown('bulkRedirectsPath is not inspected');
  if (config.redirects !== undefined && !Array.isArray(config.redirects)) return unknown('redirects is not an array');
  if (config.routes !== undefined && !Array.isArray(config.routes)) return unknown('routes is not an array');
  for (const [i, rule] of (config.redirects ?? []).entries()) {
    const state = sourceState(rule?.source, 'redirects[' + i + '].source');
    if (state !== inactive) return state;
  }
  for (const [i, route] of (config.routes ?? []).entries()) {
    const redirects = (route?.status >= 300 && route?.status < 400)
      || Object.keys(route?.headers ?? {}).some(key => key.toLowerCase() === 'location');
    if (!redirects) continue;
    if (typeof route.src !== 'string') return unknown('routes[' + i + '].src is not a string');
    let pattern;
    try { pattern = new RegExp(route.src, 'i'); } catch { return unknown('routes[' + i + '].src is not a valid regex'); }
    if (pattern.test('/index.html')) return active('routes[' + i + '].src ' + route.src + ' matches /index.html');
  }
  return inactive;
}

// Inspect vercel.ts statically; never import or run the deployment config.
async function tsState(text) {
  const { default: ts } = await import('typescript');
  let result = inactive;
  const flag = state => { if (rank[state.state] > rank[result.state]) result = state; };
  const unwrap = node => ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)
    ? unwrap(node.expression) : node;
  function visit(node, inRules) {
    if (ts.isImportDeclaration(node) || (ts.isExportDeclaration(node) && node.moduleSpecifier)) {
      const from = ts.isStringLiteral(node.moduleSpecifier) ? node.moduleSpecifier.text : '';
      if (!/^@vercel\/config(\/|$)/.test(from)) flag(unknown('imports ' + (from || 'a module')));
    }
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword
      || (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) flag(unknown('dynamic import or require'));
    if (ts.isStringLiteralLike(node) && node.text.toLowerCase().replace(/\/+$/, '') === '/index.html') {
      flag(active('string literal ' + node.text));
    }
    let startsRules = false;
    if (ts.isPropertyAssignment(node) || ts.isShorthandPropertyAssignment(node)) {
      const name = ts.isIdentifier(node.name) || ts.isStringLiteral(node.name) ? node.name.text : undefined;
      if (name === undefined) flag(unknown('computed property name'));
      if (name === 'bulkRedirectsPath') flag(unknown('bulkRedirectsPath is not inspected'));
      if (name === 'cleanUrls') {
        const value = ts.isPropertyAssignment(node) ? unwrap(node.initializer) : undefined;
        if (value?.kind === ts.SyntaxKind.TrueKeyword) flag(active('cleanUrls: true redirects /index.html to /'));
        else if (value?.kind !== ts.SyntaxKind.FalseKeyword) flag(unknown('cleanUrls is not a literal boolean'));
      }
      if (name === 'redirects' || name === 'routes') {
        startsRules = true;
        const value = ts.isPropertyAssignment(node) ? unwrap(node.initializer) : undefined;
        if (!value || !ts.isArrayLiteralExpression(value)) flag(unknown(name + ' is not an array literal'));
        else for (const element of value.elements) {
          const rule = unwrap(element);
          if (ts.isCallExpression(rule)) {
            // Helpers such as routes.redirect(source, destination) take the source first.
            const first = rule.arguments[0] && unwrap(rule.arguments[0]);
            flag(first && ts.isStringLiteralLike(first) ? sourceState(first.text, name + ' helper source') : unknown('dynamic helper source'));
          } else if (!ts.isObjectLiteralExpression(rule)) {
            flag(unknown(name + ' entry is not a literal object or helper call'));
          }
        }
      }
    }
    if (inRules) {
      if (ts.isShorthandPropertyAssignment(node) || ts.isSpreadElement(node) || ts.isSpreadAssignment(node)) {
        flag(unknown('shorthand or spread inside redirect rules'));
      }
      if (ts.isPropertyAssignment(node) && ['source', 'src'].includes(node.name.text)) {
        const value = unwrap(node.initializer);
        flag(ts.isStringLiteralLike(value) ? sourceState(value.text, node.name.text) : unknown('dynamic ' + node.name.text));
      }
    }
    ts.forEachChild(node, child => visit(child, inRules || startsRules));
  }
  visit(ts.createSourceFile('vercel.ts', text, ts.ScriptTarget.Latest, true), false);
  return result;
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
    const { state, reason } = file === 'vercel.ts' ? await tsState(text) : jsonState(JSON.parse(text));
    assert.equal(state, 'inactive', state + ' /index.html redirect in ' + file + ' at repository root: ' + reason);
    console.log('PASS ' + file + ': /index.html rule is inactive');
  }
  console.log('PENDING HTTP 301 on Vercel Preview (no active /index.html rule in root config, no requests sent)');
}
