import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { partners } from '../src/data/partners.js';
import { galleryEvents } from '../src/data/gallery.js';
import { services } from '../src/data/services.js';
import { productDetails } from '../src/data/product-details.js';

const products = Object.keys(productDetails);
const routes = ['/','/about-us/','/contact/','/product/','/services/','/gallery/','/brochure/',...products.map(slug=>'/product/'+slug+'/'),...services.map(service=>'/services/'+service.slug+'/')];
const html = route => readFileSync('dist'+route+'index.html','utf8');

test('every product has a complete indexed detail page and listing link',()=>{
  assert.ok(products.length > 0);
  const listing=html('/product/');
  for(const slug of products){
    const path='/product/'+slug+'/';
    const page=html(path);
    assert.ok(listing.includes('href="'+path+'"'),slug);
    assert.match(page,/Frequently asked question/);
    assert.match(page,/Request information/);
    assert.match(page,/<img src="\/assets\/img\/catalog\//);
    assert.ok(page.includes('https://globalamigo.in'+path));
    assert.ok(page.includes('"@type":"Product"'));
  }
});
test('every service has three correct, distinct, existing recommendation links and two local photos',()=>{
  assert.ok(services.length > 0);
  for(const service of services){
    const path='/services/'+service.slug+'/';
    const page=html(path);
    assert.ok(html('/services/').includes('href="'+path+'"'));
    assert.ok(html('/').includes('href="'+path+'"'));
    assert.equal(new Set(service.recommendations).size,3);
    const recommendations=page.split('class="catalog-band catalog-recommendations"')[1];
    assert.equal((recommendations.match(/class="it-service-item catalog-card/g)||[]).length,3);
    for(const slug of service.recommendations){
      assert.ok(products.includes(slug),slug);
      assert.ok(recommendations.includes('href="/product/'+slug+'/"'),slug);
    }
    for(const [url] of service.images) assert.ok(page.includes(url.replaceAll('&','&amp;')));
    assert.ok(page.includes('"@type":"Service"'));
  }
});
test('all public pages have unique title/description, one H1, canonical, social metadata and valid JSON-LD',()=>{
  const titles=new Set(),descriptions=new Set();
  for(const path of routes){
    const page=html(path);
    const title=page.match(/<title>(.*?)<\/title>/)[1];
    const desc=page.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.ok(!titles.has(title),path); titles.add(title);
    assert.ok(!descriptions.has(desc),path); descriptions.add(desc);
    assert.equal((page.match(/<h1(?:\s|>)/g)||[]).length,1,path);
    assert.ok(page.includes('rel="canonical" href="https://globalamigo.in'+path+'"'),path);
    assert.match(page,/property="og:image"/);
    assert.match(page,/name="twitter:card"/);
    const data=JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.ok(data['@graph'].some(node=>node['@type']==='WebPage'));
  }
});
test('sitemap lists exactly the public indexable routes and robots links to it',()=>{
  const sitemap=readFileSync('dist/sitemap.xml','utf8');
  const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]);
  assert.deepEqual(new Set(urls),new Set(routes.map(route=>'https://globalamigo.in'+route)));
  assert.equal(urls.length,routes.length);
  assert.match(readFileSync('dist/robots.txt','utf8'),/Sitemap: https:\/\/globalamigo.in\/sitemap.xml/);
});
test('all internal navigation links resolve, local assets exist, and drafts are excluded',()=>{
  for(const path of routes){
    const page=html(path);
    for(const [,href] of page.matchAll(/href="(\/[^"#?]*)(?:[?#][^"]*)?"/g)){
      if(href.startsWith('/assets/') || href.startsWith('/_astro/')) assert.ok(existsSync('dist'+decodeURIComponent(href)),href);
      else assert.ok(existsSync('dist'+href.replace(/\/?$/,'/')+'index.html'),path+' → '+href);
    }
    for(const [,src] of page.matchAll(/(?:src|data-background)="(\/(?:assets|_astro)\/[^"]+)"/g)) assert.ok(existsSync('dist'+decodeURIComponent(src)),src);
  }
  assert.equal(existsSync('dist/ss/index.html'),false);
  assert.equal(existsSync('src/archive'),false);
  assert.doesNotMatch(html('/about-us/'),/Discover More/);
  assert.match(html('/'),/Discover More/);
});

test('gallery displays approved event text and every local event photograph',()=>{
  const page=html('/gallery/');
  assert.match(page,/gallery-lightbox/);
  assert.ok(galleryEvents.length>0);
  let count=0;
  for(const event of galleryEvents){
    assert.ok(page.includes(event.title.replaceAll('&','&amp;')),event.slug);
    for(const paragraph of event.description) assert.ok(page.includes(paragraph.replaceAll('&','&amp;')),event.slug);
    const folder='public/assets/img/gallery/'+event.slug;
    const files=existsSync(folder) ? readdirSync(folder,{withFileTypes:true}).filter(file=>file.isFile() && /\.(webp|jpe?g|png|avif)$/i.test(file.name)).map(file=>file.name) : [];
    for(const photo of event.photos || []) assert.ok(files.includes(photo.file),photo.file);
    for(const file of files){
      const path='/assets/img/gallery/'+event.slug+'/'+encodeURIComponent(file);
      assert.ok(page.includes('src="'+path+'"'),file);
      assert.ok(existsSync('dist'+decodeURIComponent(path)),file);
      count++;
    }
  }
  assert.equal((page.match(/data-lightbox(?:[ =])/g)||[]).length,count);
});
test('brochure library includes all PDFs, view and download links, and Cloudflare-safe sizes',()=>{
  const files=readdirSync('public/assets/pdf').filter(f=>f.toLowerCase().endsWith('.pdf'));
  assert.ok(files.length > 0);
  const page=html('/brochure/');
  assert.match(page,/data-resource-search/);
  for(const file of files){
    const link='/assets/pdf/'+encodeURIComponent(file);
    assert.ok(page.includes('href="'+link+'"'),file);
    assert.ok(readFileSync('dist/assets/pdf/'+file).length<=25*1024*1024,file);
  }
  assert.equal((page.match(/class="brochure-card"/g)||[]).length,files.length);
});
test('all authorised partner cards resolve to local logo and product page',()=>{
  for (const route of ['/','/about-us/']) {
    const page=html(route);
    assert.equal((page.match(/class="partner-card"/g)||[]).length,partners.length);
    for(const {slug,product} of partners){
      assert.ok(products.includes(product),product);
      assert.ok(page.includes('/assets/img/partners/'+slug+'.png'));
      assert.ok(existsSync('dist/assets/img/partners/'+slug+'.png'));
    }
  }
});
test('all public pages load pictures from the local website, not remote URLs',()=>{
  for(const route of routes) assert.doesNotMatch(html(route),/<img\b[^>]*\bsrc="https?:\/\//i,route);
});
