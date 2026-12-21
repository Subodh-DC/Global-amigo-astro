import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://globalamigo.in',
  output: 'static',
  // Accept both /page and /page/, including unknown paths.
  trailingSlash: 'ignore',
  redirects: {
    '/index.php': '/',
    '/about-us.php': '/about-us/',
    '/service.php': '/services/',
    '/service': '/services/',
    '/product.php': '/product/',
    '/contact.php': '/contact/',
  },
});
