import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { Readable } from 'node:stream';
import { handleContact, onRequestGet } from '../functions/api/contact.js';

const testSiteKey = '1x00000000000000000000AA';
const testSecretKey = '1x0000000000000000000000000000000AA';
const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

// This integration is only active in `astro dev`, never during production builds.
export default function localContact() {
  return {
    name: 'local-zoho-contact',
    hooks: {
      'astro:config:setup': ({ command, updateConfig, logger }) => {
        if (command !== 'dev') return;
        if (!existsSync('.dev.vars')) {
          logger.info('Contact form disabled locally until Zoho setup creates .dev.vars.');
          updateConfig({ vite: { define: { 'import.meta.env.PUBLIC_TURNSTILE_SITE_KEY': JSON.stringify('') } } });
          return;
        }
        const env = { ...parseEnv(readFileSync('.dev.vars', 'utf8')), TURNSTILE_SECRET_KEY: testSecretKey };
        logger.info('Zoho contact enabled for localhost. Turnstile uses development test keys; valid submissions send real emails.');
        updateConfig({ vite: {
          define: {
            'import.meta.env.PUBLIC_TURNSTILE_SITE_KEY': JSON.stringify(testSiteKey),
          },
          plugins: [{
            name: 'local-contact-endpoint',
            configureServer(server) {
              server.middlewares.use(async (req, res, next) => {
                const path = req.url?.split('?')[0];
                if (path !== '/api/contact' && path !== '/api/contact/') return next();
                const respond = async response => {
                  res.writeHead(response.status, Object.fromEntries(response.headers));
                  res.end(await response.text());
                };
                try {
                  const url = new URL(req.url, `http://${req.headers.host}`);
                  // A real email endpoint with test CAPTCHA must be inaccessible from LANs or remote hosts.
                  if (!loopback.has(req.socket.remoteAddress) || !localHosts.has(url.hostname)) {
                    return await respond(Response.json({success:false,message:'Local contact testing is restricted to localhost.'},{status:403}));
                  }
                  if (req.method !== 'POST') return await respond(onRequestGet());
                  if (req.headers.origin !== url.origin) return await respond(Response.json({success:false,message:'Submit from the local contact page.'},{status:403}));
                  const headers = new Headers();
                  for (const [key,value] of Object.entries(req.headers)) if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(', ') : value);
                  const request = new Request(url, {method:'POST',headers,body:Readable.toWeb(req),duplex:'half'});
                  const response = await handleContact({request,env},{localTest:true,report:message=>logger.info(message)});
                  return await respond(response);
                } catch {
                  if (!res.headersSent) return await respond(Response.json({success:false,message:'Local email request failed. Check the terminal.'},{status:500}));
                  res.end();
                }
              });
            },
          }],
        }});
      },
    },
  };
}
