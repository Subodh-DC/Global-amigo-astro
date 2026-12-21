// Run locally once after creating a Zoho Self Client and grant code.
// Never paste the resulting .dev.vars file or terminal credentials into GitHub or chat.
import { createInterface } from 'node:readline/promises';
import { existsSync, writeFileSync } from 'node:fs';
import { stdin, stdout } from 'node:process';
import { Writable } from 'node:stream';
import { parseGrantCode, findMailbox, requestJson, tokenError } from './zoho-setup-utils.mjs';

if (existsSync('.dev.vars')) {
  console.error('A .dev.vars file already exists. Keep it safe and move/rename it yourself before running setup again.');
  process.exit(1);
}
const regions = {
  in: ['https://accounts.zoho.in','https://mail.zoho.in'],
  us: ['https://accounts.zoho.com','https://mail.zoho.com'],
  eu: ['https://accounts.zoho.eu','https://mail.zoho.eu'],
  au: ['https://accounts.zoho.com.au','https://mail.zoho.com.au'],
};
let muted = false;
const terminal = Boolean(stdin.isTTY && stdout.isTTY);
const output = new Writable({ write(chunk, encoding, done) { if (!muted) stdout.write(chunk); done(); } });
output.isTTY = terminal;
Object.defineProperty(output, 'columns', { get: () => stdout.columns || 80 });
const rl = createInterface({ input: stdin, output, terminal });
const ask = async (label, secret = false) => {
  if (!secret || !terminal) return (await rl.question(label)).trim();
  stdout.write(label);
  muted = true;
  try { return (await rl.question('')).trim(); }
  finally { muted = false; stdout.write('\n'); }
};
async function main() {
  const region = (await ask('Zoho account region [in/us/eu/au] (default in): ')) || 'in';
  if (!Object.hasOwn(regions, region)) throw new Error('Unknown Zoho region.');
  const [accounts, mail] = regions[region];
  const clientId = await ask('Self Client ID: ');
  const clientSecret = await ask('Self Client secret (hidden): ', true);
  const sender = await ask('Zoho sender email: ');
  const recipient = (await ask('Enquiry recipient email (blank = sender): ')) || sender;
  const turnstileSecret = await ask('Cloudflare Turnstile secret key (hidden): ', true);
  if (![clientId,clientSecret,sender,recipient,turnstileSecret].every(Boolean)) throw new Error('All required values must be supplied.');
  const email = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;
  if (!email.test(sender) || !email.test(recipient)) throw new Error('Invalid sender or recipient email.');
  // Ask for the grant last so the short-lived code can be exchanged immediately.
  const input = await ask('Generate a NEW Self Client grant code now. Paste the code or one-line JSON (hidden): ', true);
  const code = parseGrantCode(input, clientId, clientSecret);
  const { response: res, data: token } = await requestJson(accounts+'/oauth/v2/token', {method:'POST', body:new URLSearchParams({
    grant_type:'authorization_code',client_id:clientId,client_secret:clientSecret,code,
  })}, 'Token exchange');
  if (!res.ok || !token?.refresh_token || !token?.access_token) throw new Error(tokenError(token, res.status));
  const { response: accountRes, data: body } = await requestJson(mail+'/api/accounts',{headers:{Authorization:'Zoho-oauthtoken '+token.access_token,Accept:'application/json'}}, 'Mailbox lookup');
  if (!accountRes.ok || Number(body?.status?.code) !== 200) throw new Error(`Mailbox lookup failed (HTTP ${accountRes.status}). Check ZohoMail.accounts.READ scope, Mail API access and account region.`);
  const account = findMailbox(body.data, sender);
  if (!account || typeof account.accountId !== 'string' || !/^\d+$/.test(account.accountId)) throw new Error('The sender mailbox was not found. Verify the sender address, that outgoing mail is enabled, and that the authenticated account can send from this address.');
  const vars = {
    ZOHO_REGION:region,ZOHO_CLIENT_ID:clientId,ZOHO_CLIENT_SECRET:clientSecret,ZOHO_REFRESH_TOKEN:token.refresh_token,
    ZOHO_ACCOUNT_ID:account.accountId,ZOHO_FROM_EMAIL:sender,CONTACT_TO_EMAIL:recipient,TURNSTILE_SECRET_KEY:turnstileSecret
  };
  try {
    writeFileSync('.dev.vars',Object.entries(vars).map(([key,value])=>key+'='+JSON.stringify(value)).join('\n')+'\n',{flag:'wx',mode:0o600});
  } catch { throw new Error('Could not save .dev.vars. Check write permissions and whether the file already exists. A grant was exchanged; generate a fresh code if retrying.'); }
  console.log('Saved server-side values to ignored .dev.vars. Copy each value into Cloudflare Pages settings as documented in README.md. No email has been sent.');
}
try { await main(); } catch(error) { console.error(error instanceof Error ? error.message : 'Setup unsuccessful.'); process.exitCode=1; }
finally { rl.close(); }
