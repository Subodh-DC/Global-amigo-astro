import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const routes = ['index.html', 'about-us/index.html', 'services/index.html', 'product/index.html', 'contact/index.html'];
for (const route of routes) {
  test('built page: ' + route, () => {
    const html = readFileSync('dist/' + route, 'utf8');
    assert.match(html, /<!doctype html>/i);
    assert.match(html, /<header>/);
    assert.match(html, /<footer>/);
    assert.match(html, /<main>/);
    assert.match(html, /rel="canonical"/);
    assert.doesNotMatch(html, /<\?php|jquery\.js/);
    for (const path of ['/', '/about-us/', '/services/', '/product/', '/contact/']) {
      assert.ok(html.includes('href="' + path + '"'), path);
    }
    for (const match of html.matchAll(/(?:src|href|data-background)="(\/assets\/[^"]+)"/g)) {
      assert.ok(existsSync('dist' + match[1]), match[1]);
    }
  });
}
test('legacy PHP URLs redirect to clean routes', () => {
  for (const [old, next] of Object.entries({'index.php':'/','about-us.php':'/about-us/','service.php':'/services/','product.php':'/product/','contact.php':'/contact/','service':'/services/'})) {
    assert.ok(readFileSync('dist/' + old + '/index.html', 'utf8').includes('url=' + next));
  }
});

async function simulateContact({ result, throws = false, ok = true }) {
  let listener, reset = false, request;
  const classes = new Set();
  const status = { textContent: '', classList: { add: x => classes.add(x), remove: (...xs) => xs.forEach(x => classes.delete(x)) } };
  const button = { disabled: false };
  const form = {
    action: 'https://api.web3forms.com/submit',
    querySelector: s => s.includes('button') ? button : status,
    addEventListener: (name, fn) => { listener = fn; },
    reset() { reset = true; },
  };
  const data = new Map([['email', 'test@example.invalid']]);
  runInNewContext(readFileSync('src/scripts/contact.js', 'utf8'), {
    document: { querySelector: () => form },
    FormData: class { constructor() { return data; } },
    fetch: async (url, options) => {
      request = { url, options, disabled: button.disabled };
      if (throws) throw Error('network');
      return { ok, json: async () => result };
    },
  });
  await listener({ preventDefault() {} });
  return { status, classes, reset, button, request, data };
}
test('contact form: successful mocked submission', async () => {
  const r = await simulateContact({ result: { success: true } });
  assert.equal(r.request.disabled, true);
  assert.equal(r.request.options.method, 'POST');
  assert.equal(r.data.get('replyto'), 'test@example.invalid');
  assert.ok(r.classes.has('success'));
  assert.equal(r.reset, true);
  assert.equal(r.button.disabled, false);
});
test('contact form: API failure preserves form input', async () => {
  const r = await simulateContact({ result: { success: false, message: 'Rejected' }, ok: false });
  assert.ok(r.classes.has('error'));
  assert.equal(r.status.textContent, 'Rejected');
  assert.equal(r.reset, false);
  assert.equal(r.button.disabled, false);
});
test('contact form: network failure re-enables submit button', async () => {
  const r = await simulateContact({ throws: true });
  assert.ok(r.classes.has('error'));
  assert.match(r.status.textContent, /try again/);
  assert.equal(r.button.disabled, false);
});

test('custom 404 page is built and excluded from search indexing', () => {
  const html = readFileSync('dist/404.html', 'utf8');
  assert.match(html, /Oops! page not found/);
  assert.match(html, /The page you are looking for does not exist\./);
  assert.match(html, /name="robots" content="noindex, follow"/);
  assert.match(html, /href="\/"/);
  assert.doesNotMatch(html, /rel="canonical"/);
  assert.match(readFileSync('nginx.conf', 'utf8'), /error_page 404 \/404\.html;/);
});

test('Cloudflare Pages configuration is included in the production build', () => {
  const redirects = readFileSync('dist/_redirects', 'utf8');
  for (const [old, next] of Object.entries({
    '/index.php': '/',
    '/about-us.php': '/about-us/',
    '/service.php': '/services/',
    '/service': '/services/',
    '/product.php': '/product/',
    '/contact.php': '/contact/',
  })) {
    assert.ok(redirects.split(/\r?\n/).includes(old + ' ' + next + ' 301'));
    assert.ok(redirects.split(/\r?\n/).includes(old + '/ ' + next + ' 301'));
  }
  assert.ok(existsSync('dist/404.html'));
  assert.match(readFileSync('.node-version', 'utf8').trim(), /^24\.\d+\.\d+$/);
});
