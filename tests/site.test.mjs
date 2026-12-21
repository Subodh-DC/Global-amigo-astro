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

async function simulateContact({ result, throws = false, ok = true, action = 'http://localhost:4321/api/contact' }) {
  let listener, reset = false, request, timer, delay, closeListener;
  const title = {textContent:''}, message = {textContent:''}, announcement = {textContent:''};
  const close = {addEventListener: (event, fn) => { closeListener = fn; }};
  const toast = {hidden:true,dataset:{},querySelector: s => s.includes('title') ? title : s.includes('message') ? message : close};
  const button = { disabled: false };
  const form = {
    action,
    querySelector: s => s.includes('button') ? button : null,
    addEventListener: (name, fn) => { listener = fn; },
    setAttribute(){}, removeAttribute(){},
    reset() { reset = true; },
  };
  const data = new Map([['email', 'test@example.invalid']]);
  runInNewContext(readFileSync('src/scripts/contact.js', 'utf8'), {
    document: { querySelector: s => s === '#contactForm' ? form : s === '#contactToast' ? toast : announcement },
    window:{location:{href:'http://localhost:4321/contact/',search:''}},
    URL, URLSearchParams,
    setTimeout:(fn,ms)=>{timer=fn;delay=ms;return 1;}, clearTimeout:()=>{},
    FormData: class { constructor() { return data; } },
    fetch: async (url, options) => {
      request = { url, options, disabled: button.disabled, pending:toast.dataset.state };
      if (throws) throw Error('network');
      return { ok, json: async () => result };
    },
  });
  await listener({ preventDefault() {} });
  return { toast, title, message, announcement, reset, button, request, data, delay, timer, closeListener };
}
test('contact form: success toast automatically hides', async () => {
  const r = await simulateContact({ result: { success: true } });
  assert.equal(r.request.disabled,true);
  assert.equal(r.request.pending,'pending');
  assert.equal(r.request.options.method,'POST');
  assert.equal(r.request.options.body.get('email'),'test@example.invalid');
  assert.ok(r.request.url.endsWith('/api/contact'));
  assert.equal(r.toast.dataset.state,'success');
  assert.equal(r.toast.hidden,false);
  assert.equal(r.reset,true);
  assert.equal(r.button.disabled,false);
  assert.equal(r.delay,6000);
  r.timer(); assert.equal(r.toast.hidden,true);
});
test('contact form: API failure preserves input and can be manually dismissed', async () => {
  const r = await simulateContact({ result: { success:false,message:'Rejected' },ok:false });
  assert.equal(r.toast.dataset.state,'error');
  assert.equal(r.message.textContent,'Rejected');
  assert.equal(r.reset,false);
  assert.equal(r.button.disabled,false);
  assert.equal(r.delay,9000);
  r.closeListener(); assert.equal(r.toast.hidden,true);
});
test('contact form: network failure re-enables submit button', async () => {
  const r = await simulateContact({ throws:true });
  assert.equal(r.toast.dataset.state,'error');
  assert.match(r.message.textContent,/try again/);
  assert.equal(r.button.disabled,false);
});
test('contact form: Zoho endpoint uses URL-encoded data', async () => {
  const r = await simulateContact({result:{success:true},action:'http://localhost:4321/api/contact'});
  assert.ok(r.request.options.body instanceof URLSearchParams);
  assert.equal(r.request.options.body.get('email'),'test@example.invalid');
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


test('built contact page uses only the same-origin contact endpoint', () => {
  const html = readFileSync('dist/contact/index.html', 'utf8');
  assert.match(html, /action="\/api\/contact"/);
  assert.doesNotMatch(html, /name="access_key"|name="from_name"|name="replyto"/);
  assert.ok(existsSync('dist/_routes.json'));
  assert.equal(existsSync('dist/.dev.vars'), false);
});
