// Cloudflare Pages Function. No SMTP connection, Node runtime or client secrets.
const regions = {
  in: { accounts: 'https://accounts.zoho.in', mail: 'https://mail.zoho.in' },
  us: { accounts: 'https://accounts.zoho.com', mail: 'https://mail.zoho.com' },
  eu: { accounts: 'https://accounts.zoho.eu', mail: 'https://mail.zoho.eu' },
  au: { accounts: 'https://accounts.zoho.com.au', mail: 'https://mail.zoho.com.au' },
};
const MAX_BODY = 24 * 1024;
const emailPattern = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;
let cachedToken;

const response = (status, success, message) => Response.json({ success, message }, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
});

async function readForm(request) {
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > MAX_BODY) throw new RangeError('size');
  if (!request.body) return new URLSearchParams();
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0, body = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY) { await reader.cancel(); throw new RangeError('size'); }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } finally { reader.releaseLock(); }
  return new URLSearchParams(body);
}

async function fetchJson(url, options) {
  const result = await fetch(url, { ...options, signal: AbortSignal.timeout(12000) });
  let body = null;
  try { body = await result.json(); } catch { /* do not return provider details to visitors */ }
  return { ok: result.ok, status: result.status, body };
}

async function accessToken(env, region, refresh = false) {
  const identity = [region.accounts, env.ZOHO_CLIENT_ID, env.ZOHO_REFRESH_TOKEN, env.ZOHO_CLIENT_SECRET].join('\u0000');
  if (!refresh && cachedToken?.identity === identity && cachedToken.expires > Date.now()) return cachedToken.token;
  const result = await fetchJson(region.accounts + '/oauth/v2/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: env.ZOHO_CLIENT_ID,
      client_secret: env.ZOHO_CLIENT_SECRET,
      refresh_token: env.ZOHO_REFRESH_TOKEN,
    }),
  });
  const token = result.body?.access_token;
  if (!result.ok || typeof token !== 'string' || !token) throw new Error('token');
  const expires = Math.max(0, Math.min(Number(result.body.expires_in) || 3600, 3600) - 60);
  cachedToken = { identity, token, expires: Date.now() + expires * 1000 };
  return token;
}

export async function onRequestPost(context) {
  return handleContact(context);
}

// Only the loopback Astro development adapter can enable test verification.
export async function handleContact({ request, env }, { localTest = false, report = () => {} } = {}) {
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  if ((origin && origin !== url.origin) || request.headers.get('sec-fetch-site') === 'cross-site')
    return response(403, false, 'Please submit the form from our contact page.');
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/x-www-form-urlencoded'))
    return response(415, false, 'Unsupported form submission.');

  const region = regions[env.ZOHO_REGION || 'in'];
  const required = ['ZOHO_CLIENT_ID', 'ZOHO_CLIENT_SECRET', 'ZOHO_REFRESH_TOKEN', 'ZOHO_ACCOUNT_ID', 'ZOHO_FROM_EMAIL', 'CONTACT_TO_EMAIL', 'TURNSTILE_SECRET_KEY'];
  if (!region || (!localTest && /^[123]x0{20,}/.test(env.TURNSTILE_SECRET_KEY || '')) || required.some(key => !env[key]) || !/^\d+$/.test(env.ZOHO_ACCOUNT_ID)
      || !emailPattern.test(env.ZOHO_FROM_EMAIL) || !emailPattern.test(env.CONTACT_TO_EMAIL)) {
    return response(503, false, 'Online enquiries are temporarily unavailable. Please contact us by email or phone.');
  }
  let form;
  try { form = await readForm(request); }
  catch (error) { return response(error instanceof RangeError ? 413 : 400, false, 'Invalid or oversized form submission.'); }
  if (form.get('website') || form.get('botcheck')) return response(400, false, 'Unable to submit the form.');
  const field = name => (form.get(name) || '').trim();
  const fname = field('fname'), lname = field('lname'), email = field('email'), phone = field('phone'), message = field('message');
  const subject = field('subject') || 'New Contact Form Submission';
  if (!fname || fname.length > 100 || !lname || lname.length > 100 || email.length > 254 || !emailPattern.test(email)
      || !phone || phone.length > 50 || !message || message.length > 5000 || subject.length > 180
      || /[\r\n]/.test(subject)) return response(400, false, 'Please check your contact details and message.');
  const token = field('cf-turnstile-response');
  if (!token || token.length > 2048) return response(400, false, 'Please complete the security verification.');
  let stage = 'Turnstile verification';
  try {
    const verified = await fetchJson('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
    });
    if (!verified.ok || verified.body?.success !== true || (localTest
      ? verified.body.hostname !== 'example.com'
      : verified.body.hostname !== url.hostname || verified.body.action !== 'contact'))
      return response(400, false, 'Security verification failed. Please retry.');

    // Recipients and sender are controlled by the server, never by submitted fields.
    // Zoho's send API does not document a Reply-To field; include visitor email in the body.
    const data = {
      fromAddress: env.ZOHO_FROM_EMAIL,
      toAddress: env.CONTACT_TO_EMAIL,
      subject: 'Global Amigo enquiry: ' + subject,
      content: [
        'New website enquiry', '', 'Name: ' + fname + ' ' + lname,
        'Email: ' + email, 'Phone: ' + phone, 'Subject: ' + subject,
        '', 'Message:', message, '', 'Reply directly to the visitor email listed above.',
      ].join('\n'),
      mailFormat: 'plaintext',
      encoding: 'UTF-8',
    };
    const send = async (access) => fetchJson(region.mail + '/api/accounts/' + env.ZOHO_ACCOUNT_ID + '/messages', {
      method: 'POST',
      headers: { 'Authorization': 'Zoho-oauthtoken ' + access, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
    });
    stage = 'Zoho OAuth token';
    const access = await accessToken(env, region);
    stage = 'Zoho send email';
    let result = await send(access);
    // Refresh only on an explicit HTTP authentication rejection. Never retry an
    // ambiguous timeout or upstream failure, to avoid duplicate messages.
    if (result.status === 401) result = await send(await accessToken(env, region, true));
    if (!result.ok || Number(result.body?.status?.code) !== 200) {
      report(`Zoho send rejected (HTTP ${result.status}).`);
      return response(502, false, 'Email service is temporarily unavailable. Please try again or contact us directly.');
    }
    report('Zoho accepted the email for delivery. Check Inbox, Sent, Spam or mail delivery logs.');
    return response(200, true, 'Your enquiry has been submitted successfully.');
  } catch {
    report(`${stage} failed. Check network, API access and server configuration.`);
    return response(502, false, 'Email service is temporarily unavailable. Please try again or contact us directly.');
  }
}

export function onRequestGet() {
  return response(405, false, 'Use the contact form to submit an enquiry.');
}
