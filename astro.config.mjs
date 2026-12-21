import { defineConfig } from 'astro/config';
import localContact from './scripts/local-contact.mjs';

export default defineConfig({
  site: 'https://globalamigo.in',
  output: 'static',
  integrations: [localContact()],
  // Vite's normal environment-file deny list plus Cloudflare local secrets.
  vite: { server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem,key}', '**/.git/**', '**/.dev.vars', '**/.dev.vars.*'] } } },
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
