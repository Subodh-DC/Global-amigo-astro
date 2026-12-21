import { products, services, productLink, serviceLink } from "../data/catalog.js";
export const prerender = true;
export function GET({ site }) {
  const paths = ["/", "/about-us/", "/services/", "/product/", "/contact/", "/gallery/", "/brochure/",
    ...products.map(p => productLink(p.slug)), ...services.map(s => serviceLink(s.slug))];
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    paths.map(path => '<url><loc>' + new URL(path, site).href + '</loc></url>').join('') + '</urlset>';
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
