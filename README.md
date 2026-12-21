# Global Amigo

Corporate website for Global Amigo, presenting scientific research instruments, human performance technologies, consultancy services, exhibitions, brochures and authorised partners.

Built with **Astro, HTML, CSS and vanilla JavaScript**. The site is statically generated and hosted on Cloudflare Pages. A single Pages Function sends contact enquiries through the Zoho Mail API. No PHP server, React runtime, database or separate backend hosting is required.

- Live website: [globalamigo.in](https://globalamigo.in)
- Source repository: [Global-amigo-astro](https://github.com/Subodh-DC/Global-amigo-astro)

## 1. Run the website locally

Install Node.js **24.18.0** (see `.node-version`) and Git, then open the project in VS Code.

```bash
git clone https://github.com/Subodh-DC/Global-amigo-astro.git
cd Global-amigo-astro
npm ci
npm run dev
```

Open [http://localhost:4321](http://localhost:4321), or the address displayed in the terminal. If you already have the project, skip the clone step.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start local development with hot reload |
| `npm run build` | Generate the production site in `dist/` |
| `npm run preview` | Preview the static production build (no email backend) |
| `npm test` | Check built pages, links, SEO, contact behavior and Zoho integration |
| `npm run audit:media` | Report potentially unused images without deleting them |

Run `npm run build` before `npm test`.

## 2. Website owner: email settings

All form messages are sent to a fixed recipient through the authenticated Zoho mailbox. The visitor's email, name, phone and enquiry are included in the message body. The visitor's address is not the destination or the sender.

### Change the recipient email

**Live website:** Open Cloudflare → Workers & Pages → your Pages project → Settings → Variables and Secrets → Production. Edit `CONTACT_TO_EMAIL` to the new destination, save it and redeploy (retry the latest production deployment). Submit a test enquiry and check the new inbox. No source-code change, new Zoho token or GitHub commit is needed.

**Local website:** Edit the existing private `.dev.vars` file:

```dotenv
CONTACT_TO_EMAIL="enquiries@example.com"
```

Stop the server with Ctrl+C and run `npm run dev` again. Local and production recipients are independent. Keep `ZOHO_FROM_EMAIL` unchanged unless you intend to change the authenticated sending mailbox. A different sender may require new OAuth authorization and a new mailbox account ID.

To change the **publicly displayed** business email or phone, update the visible contact details separately in `src/pages/contact.astro`, `src/components/Header.astro`, `src/components/Footer.astro` and any corresponding metadata in `src/layouts/BaseLayout.astro`. Search the source for the old address or number and update its remaining references as necessary.

### One-time Zoho setup (only if not already configured)

1. In Cloudflare, open **Turnstile** and create a managed widget. Add the actual production hostname(s). Copy the public **site key** and private **secret key**.
2. Sign in to the [Zoho API Console](https://api-console.zoho.in/) using the mailbox that will send email. Use the API console for the correct data center. Create a Self Client and obtain its Client ID and Client Secret.
3. In the project terminal, run:

   ```bash
   node scripts/setup-zoho.mjs
   ```

   Enter the region, Client ID, secret, sending and receiving addresses, and Turnstile secret. When asked for the grant code at the end, generate a fresh authorization code using these two scopes:

   ```text
   ZohoMail.messages.CREATE,ZohoMail.accounts.READ
   ```

   Paste the raw code or the one-line JSON export. Codes expire quickly and can only be used once. The script exchanges it for a refresh token and discovers the mailbox account ID; it saves the values to **`.dev.vars`** without sending mail. Do not rerun the setup if the existing credentials work. If changing the Zoho account or credentials, securely back up the existing local file before generating a new one.

4. Run `npm run dev` to test. With `.dev.vars` present, the localhost-only development adapter uses the same Zoho handler and official Turnstile test keys. **Local form submissions send real email.** Without `.dev.vars`, the local form is disabled. Never expose the dev server publicly.

### Cloudflare production variables

In the Pages project's Settings → Variables and Secrets, select **Production**. Copy each value from your already-configured `.dev.vars` without the surrounding quotes. Add the real Turnstile **site key** separately (it is not in `.dev.vars`).

| Name | Value | Type |
| --- | --- | --- |
| `PUBLIC_TURNSTILE_SITE_KEY` | Real public widget site key | Text / build variable |
| `ZOHO_REGION` | Account's data center (`in`, `us`, `eu`, `au`) | Text |
| `ZOHO_CLIENT_ID` | Self Client ID | Secret |
| `ZOHO_CLIENT_SECRET` | Self Client secret | Secret |
| `ZOHO_REFRESH_TOKEN` | OAuth refresh token | Secret |
| `ZOHO_ACCOUNT_ID` | Mailbox ID | Text |
| `ZOHO_FROM_EMAIL` | Authenticated sending mailbox | Text |
| `CONTACT_TO_EMAIL` | Destination for website enquiries | Text |
| `TURNSTILE_SECRET_KEY` | Private widget secret key | Secret |

Use Cloudflare's encrypted secret option for secret values. Do not prefix any private value with `PUBLIC_`. Complete the configuration before deploying. The production contact form is disabled if its public key is missing or is a known test key; missing server credentials cause a safe error, not a false success.

`.env.example` and `.dev.vars.example` document configuration names only. Actual `.env` and `.dev.vars` files are ignored by Git and excluded from the browser and Docker build context. Never commit them or share screenshots of their contents. If credentials are exposed, rotate them immediately. For Preview deployments, configure separate test credentials and allow the preview hostname only if needed.

### Troubleshooting enquiries

| Symptom | Check |
| --- | --- |
| Submit button disabled | Local `.dev.vars` or production public Turnstile site key is missing |
| Security verification fails | Correct widget keys and allowed hostnames; reload and retry |
| Email service unavailable | Cloudflare runtime variables, Zoho region, refresh token, authorized sender and Mail API access |
| Email accepted but not in Inbox | Check Zoho Sent, Spam, filters and delivery logs; verify `CONTACT_TO_EMAIL` |
| Local form fails after config edit | Restart `npm run dev`; check the terminal for safe diagnostics |

An accepted send request is not proof of inbox delivery. No new message is automatically sent to visitors. The form uses a dismissible toast and keeps input on errors. Zoho and Cloudflare usage limits still apply.

## 3. Deploy and update the live website

The repository is already configured to use the `main` branch. In Cloudflare Pages, connect the GitHub repository if it is not already connected, and ensure automatic production deployments are enabled under Settings → Build → Branch control.

| Build setting | Value |
| --- | --- |
| Repository | `Subodh-DC/Global-amigo-astro` |
| Production branch | `main` |
| Framework preset | Astro |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | Repository root |
| `NODE_VERSION` build variable | `24.18.0` |

Configure the email variables in section 2 **before** pushing the update, so the first deployment has a working contact form. The `/functions` directory is deployed by Pages together with the static output, and `public/_routes.json` limits function invocation to `/api/contact`. Do not upload only the `dist/` folder for production.

For each update:

```bash
npm run build
npm test
git status
git add -A
git diff --cached --stat
git commit -m "Update Global Amigo website"
git push origin main
```

Review the staged changes before committing. Never force-add private environment files, `node_modules/` or `dist/`. Cloudflare automatically builds and deploys the new commit when Git integration and production deployments are enabled. Watch **Deployments** in Cloudflare and check that it shows Success. Test the live contact form, navigation, photos, downloadable PDFs, mobile layout and an invalid URL. If needed, retry or roll back to an earlier successful deployment from the Cloudflare dashboard.

## 4. Developer: project map

```text
src/
  pages/              Astro routes, SEO sitemap and 404
    product/[slug].astro, services/[slug].astro  Static detail templates
  layouts/            Base layout, SEO and shared scripts
  components/         Header, Navigation, Footer, homepage and catalog UI
  data/               Products, services, events, brochures, partners
  scripts/            Contact form and resource/gallery interactions
  styles/             Catalog, event, resource and notification styles
public/
  assets/             Local CSS, fonts, images, icons and PDFs
  _redirects          Legacy URL redirects
  _routes.json        Pages Function routing
  robots.txt          Search engine instructions
functions/api/contact.js   Validate form, verify Turnstile and send via Zoho
scripts/              Local contact adapter, setup and asset audit
tests/                Automated checks
astro.config.mjs      Canonical site, routing and dev integration
```

The site currently has 38 indexable pages (7 main pages, 23 products and 8 services), plus the custom 404 page. Astro constructs product and service URLs at build time.

### Company details, navigation and design

- Homepage content: `src/components/home/` and `src/pages/index.astro`.
- Company overview, mission, vision and philosophy: `src/pages/about-us.astro` and shared homepage components.
- Header links: `src/components/Navigation.astro`. Footer links: `src/components/Footer.astro`.
- Theme: existing `public/assets/css/`; new section-specific styles live in `src/styles/`. Keep the shared layout and responsive breakpoints intact.

### Products and services

- Add a product listing in `src/data/products-base.json` (or configurable items in `src/data/catalog.js`). Give it a unique URL-safe `slug`, name, description, local image and alt text.
- Add matching details under the same slug in `src/data/product-details.js`: category, layout, headline, overview, feature list, applications, planning guidance, FAQ and optional manufacturer source. Follow an existing entry's format. The available layout types are defined by `src/pages/product/[slug].astro`.
- Add services in `src/data/services.js` using the existing entry structure. Include local photos, scope, process, outcomes and three distinct existing product recommendation slugs. For a new service, add its matching homepage expertise card in `src/components/home/ExpertiseSection.astro`.
- Store product images in `public/assets/img/catalog/`, and service images in `public/assets/img/services/`. Keep images optimized and supply descriptive alt text.
- Listings, detail URLs, recommendations and sitemap are produced automatically from the data. Never change a published slug without adding a permanent redirect in `public/_redirects` and `astro.config.mjs` as appropriate.

### Gallery: add a new event

1. Create `public/assets/img/gallery/<event-slug>/` and copy the approved event photos into it.
2. Add an object in the `galleryEvents` array in `src/data/gallery.js`:

   ```js
   {
     slug: "research-exhibition-2027",
     title: "Research Exhibition 2027",
     date: "15 January 2027",
     startDate: "2027-01-15",
     endDate: "2027-01-15",
     location: "New Delhi, India",
     description: ["Write the approved event description here."],
     photos: [
       { file: "exhibition.jpg", alt: "Exhibition stall", caption: "Our exhibition stall" }
     ]
   }
   ```

   The `photos` array is optional. It sets display order, captions and accessibility text. All supported images in the event folder are discovered on build; events are sorted newest first. No separate Astro template is needed.

### Brochures and authorised partners

- Add PDFs to `public/assets/pdf/`. They appear automatically on the Brochures page. Optional titles/categories/descriptions: `src/data/brochure-details.json`; page counts: `src/data/brochure-page-counts.json`; cover images: `public/assets/img/brochures/<slug>.webp`. Keep each asset below **25 MiB**, the Pages file size limit.
- Add confirmed partner entries in `src/data/partners.js` (name, slug, authorized category, related product slug and website). Place the logo at `public/assets/img/partners/<slug>.png`. The homepage and About page reuse these entries.
- Use approved local photos and logos. Record source URLs for externally sourced catalog images in `src/data/image-sources.json` and check usage rights before publication.

### SEO and routing

Page titles, descriptions, canonical URLs, social previews and JSON-LD are managed by `src/layouts/BaseLayout.astro` and page frontmatter. `src/pages/sitemap.xml.js` generates the sitemap. Add future standalone pages to that sitemap and update navigation where needed. Update `site` in `astro.config.mjs` and `public/robots.txt` if the canonical domain changes; also review SEO tests. Keep the custom `src/pages/404.astro` and the legacy redirect rules. Submit `/sitemap.xml` to Google Search Console after major content changes.

### Contact implementation and testing

- `src/pages/contact.astro`: form, Turnstile and notification markup.
- `src/scripts/contact.js`: URL-encoded POST to `/api/contact`, input preservation on failure, success/error toast.
- `functions/api/contact.js`: same-origin checks, bounded request size, field and spam validation, Turnstile verification, Zoho access-token refresh, fixed sender and recipient.
- `scripts/local-contact.mjs`: development-only loopback adapter; test keys never used by the production build. It calls the same email handler, so local submissions send real emails.
- `scripts/setup-zoho.mjs`: one-time OAuth setup; no real secrets stored in source. `.dev.vars` and all tokens remain private.

For production-like testing with real widget keys and `.dev.vars`, set the real public key in `.env`, build, and run `npx wrangler pages dev dist` from the repository root; ensure the widget allows the actual testing hostname. `npm run preview` and the optional Docker/Nginx configuration serve static output only, not the live email API. Use Cloudflare Pages for production.

After edits, run the build and tests, then verify the changed pages in a browser. Catalog tests check generated routes, recommendation links, gallery and PDF assets; contact tests use mocked API calls (no emails are sent by `npm test`). Keep the lockfile committed and review dependency updates. The media audit is advisory: do not delete images automatically based on its output.

## References

[Astro](https://docs.astro.build/) · [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/) · [Pages Functions bindings](https://developers.cloudflare.com/pages/functions/bindings/) · [Turnstile](https://developers.cloudflare.com/turnstile/) · [Zoho Self Client](https://www.zoho.com/developer/oauth/self-client/overview.html) · [Zoho send email API](https://www.zoho.com/mail/help/api/post-send-an-email.html)

© Global Amigo. Company content and third-party assets remain subject to their respective rights.
