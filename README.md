# Global Amigo — Astro website

Converted from the supplied PHP project. The original project remains unchanged.
This is a static, multi-page Astro site with vanilla JavaScript. React is not
needed for these pages. The original Bootstrap, CSS, fonts, images, and Swiper
and WOW browser libraries are retained for design and animation compatibility.

## Run locally

Use Node.js 24.18.0 (pinned in `.node-version`) or a compatible release satisfying the package's Node version.
Open a terminal in this folder:

```sh
npm ci
npm run dev
```

Open the local URL printed by Astro (typically http://localhost:4321).

## Build and test

```sh
npm run build
npm test
npm run preview
```

The generated static website is in `dist/` and does not require PHP or a
Node server in production. Deploy to Cloudflare Pages or use the supplied
Dockerfile on another host.

## Where to make changes

| Area | File or directory |
| --- | --- |
| Site-wide layout, SEO and stylesheets | src/layouts/BaseLayout.astro |
| Header and mobile navigation | src/components/Header.astro |
| Navigation links | src/components/Navigation.astro |
| Footer | src/components/Footer.astro |
| Home page composition | src/pages/index.astro |
| Individual homepage sections | src/components/home/ |
| About, services, product, contact pages | src/pages/ |
| Site interactions and carousels | src/scripts/site.js |
| Contact submission | src/scripts/contact.js |
| Original CSS, images and fonts | public/assets/ |
| Preserved older page drafts and product template | src/archive/ |

The backup drafts from the source are converted but not published as separate
pages because the original main navigation did not link to them.

## Routes

| PHP URL | Astro URL |
| --- | --- |
| /index.php | / |
| /about-us.php | /about-us/ |
| /service.php | /services/ |
| /product.php | /product/ |
| /contact.php | /contact/ |

Astro generates static fallback redirects. The provided Nginx configuration
also issues HTTP 301 redirects for the exact legacy paths. Cloudflare Pages uses
`public/_redirects`, which Astro copies to `dist/_redirects`. The custom 404
page builds to `dist/404.html` and Pages serves it for unknown URLs.

## Contact form

The original PHP contact page used a placeholder form ID and method, so the
existing Web3Forms handler did not attach to it. It now uses a valid form ID and
POST submission, client-side validation, and an accessible response status.
The original public Web3Forms access key is retained for continuity; override
it with `PUBLIC_WEB3FORMS_ACCESS_KEY` in a local `.env` file if necessary.
This is a client-side public form access key, not a server secret. No live test
email was sent; verify delivery with a real test after deployment.

## Deploy to GitHub and Cloudflare Pages

### 1. Push the source to GitHub

Create a new empty GitHub repository, for example `global-amigo-astro`. In this
project folder, run the following (replace the placeholder with your actual
GitHub username and repository):

```sh
git init -b main
git add .
git commit -m "Prepare Global Amigo for Cloudflare Pages"
git remote add origin https://github.com/YOUR-USERNAME/global-amigo-astro.git
git push -u origin main
```

If the folder is already a Git repository, use its configured remote and
normal commit/push workflow instead. Do not force-push an existing site.
Commit the source, `package.json`, `package-lock.json`, `.node-version` and
`public/`. Generated `dist/`, `node_modules/`, `.astro/`, and private
environment files are excluded through `.gitignore`.

### 2. Connect the repository to Cloudflare Pages

In the Cloudflare dashboard, open **Workers & Pages**, create a **Pages**
project, select Git integration, connect GitHub and choose the repository.

| Setting | Value |
| --- | --- |
| Production branch | main |
| Framework preset | Astro |
| Build command | npm run build |
| Build output directory | dist |
| Root directory | Leave blank (repository root) |
| Node version | 24.18.0, from .node-version |

Use the latest Pages build system. If the Node version is not picked up from
the version file, set the build variable `NODE_VERSION` to `24.18.0`.
If you need to override the existing public Web3Forms key, configure
`PUBLIC_WEB3FORMS_ACCESS_KEY` as a build environment variable.

Save and deploy. Cloudflare will install the dependencies, build Astro and
publish the static files. Future pushes to the production branch will trigger
builds. No Astro server adapter, PHP runtime, Docker, or Nginx is required.

### 3. Test and connect the domain

First test the assigned `*.pages.dev` URL, including all navigation links,
an invalid path such as `/thajd` (404), a legacy PHP URL (301), and a test
enquiry. The intended site/canonical domain is `https://globalamigo.in`.

After the preview works, go to your Pages project → **Custom domains** →
**Set up a custom domain** and enter `globalamigo.in`. For an apex domain
it must be an active Cloudflare zone in the same account. Review any existing
website DNS records before changing them; preserve email MX and TXT records.
This will switch website traffic to the new deployment, so do it only after
the preview has been approved.

See [Pages build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/),
[Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/),
and [custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/).

### Pre-launch checks

- The current source includes `src/pages/ss/index.astro`, so `/ss/` will be
  published too. If it is an experimental page, move it outside `src/pages/`
  before committing.
- Check the offcanvas contact email (it has a space in the original source),
  and verify actual Web3Forms email delivery from the deployed domain.
- A few images use third-party URLs; check they load on the deployed site.
- The missing decorative images from the old theme were removed from live
  markup, rather than replacing them with new artwork. CSS and present
  images were kept unchanged.

## Docker / Coolify

The included Dockerfile builds static files with Node 24 and serves them with
Nginx on container port 80. In Coolify, use the Dockerfile build pack, port 80,
and your chosen domain. No external host port binding is needed when using
Coolify's proxy. If running manually, choose a free host port, e.g.:

```sh
docker build -t global-amigo-astro .
docker run --rm -p 8085:80 global-amigo-astro
```

Then open http://localhost:8085. Docker execution was not tested in this
workspace.

## Media audit

```sh
npm run audit:media
```

This reports potential unused media without deleting it. The original PHP
cleanup utility was replaced with this safe JavaScript version.

## Verification and limitations

- Production build and eleven automated tests passed, including the custom
  404 and Cloudflare Pages redirects.
- All local asset references checked by the page tests exist.
- The GitHub push and Cloudflare deployment have not been performed yet.
- The original public Web3Forms key is still used unless explicitly overridden;
  a real email was not sent during testing.
