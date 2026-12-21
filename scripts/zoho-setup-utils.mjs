// Accept the raw code or the JSON export from Zoho's Self Client console.
export function parseGrantCode(input, clientId, clientSecret, now = Date.now()) {
  let code = input.trim();
  if (code.startsWith('{')) {
    let payload;
    try { payload = JSON.parse(code); }
    catch { throw new Error('Grant code JSON is incomplete or invalid. Paste the complete JSON on one line, or only the code value.'); }
    if (payload.client_id && payload.client_id !== clientId || payload.client_secret && payload.client_secret !== clientSecret) {
      throw new Error('The JSON belongs to a different client or contains an old secret. Generate a new code using the current client.');
    }
    if (payload.expiry_time && Number(payload.expiry_time) <= now) {
      throw new Error('The grant code has expired. Generate a new code and paste it promptly.');
    }
    code = typeof payload.code === 'string' ? payload.code.trim() : '';
  }
  if (!/^1000\.[A-Za-z0-9.-]+$/.test(code)) throw new Error('Invalid grant code format. Paste the code starting with 1000. or the full JSON export.');
  return code;
}

export function findMailbox(data, sender) {
  if (!Array.isArray(data)) return undefined;
  return data.find(account => {
    if (!account || account.enabled === false || account.outgoingBlocked === true) return false;
    const sendDetails = Array.isArray(account.sendMailDetails) ? account.sendMailDetails : [];
    const addresses = [account.primaryEmailAddress, account.mailboxAddress,
      ...sendDetails.filter(entry => entry && entry.status !== false).map(entry => entry.fromAddress)];
    return addresses.some(address => typeof address === 'string' && address.toLowerCase() === sender.toLowerCase());
  });
}

// Never print request URLs, raw provider bodies, tokens or error stacks.
export async function requestJson(url, options, stage, fetcher = fetch) {
  let response;
  try {
    response = await fetcher(url, { ...options, signal: AbortSignal.timeout(20000), redirect: 'error' });
  } catch (error) {
    const code = error?.cause?.code;
    const hint = ['ENOTFOUND','EAI_AGAIN'].includes(code) ? 'DNS lookup failed.' :
      ['ECONNREFUSED','ECONNRESET','UND_ERR_CONNECT_TIMEOUT'].includes(code) ? 'Connection failed.' :
      error?.name === 'TimeoutError' ? 'Request timed out.' : 'Network or TLS request failed.';
    throw new Error(`${stage}: ${hint} Check internet access, VPN/proxy and the selected Zoho region.`);
  }
  let data;
  try { data = await response.json(); }
  catch { throw new Error(`${stage}: Zoho returned a non-JSON response (HTTP ${response.status}). Check the account region and network.`); }
  return { response, data };
}

export function tokenError(data, status) {
  const errors = {
    invalid_code: 'The authorization code is expired, already used, or invalid. Generate a fresh code.',
    invalid_client: 'Client ID is invalid or belongs to another Zoho region.',
    invalid_client_secret: 'Client secret does not match the client. Use the current secret.',
    invalid_scope: 'The grant has invalid scopes. Use ZohoMail.messages.CREATE,ZohoMail.accounts.READ.',
    invalid_grant: 'The authorization grant was rejected. Generate a new code for the same client.',
    access_denied: 'Zoho denied access. Confirm the Mail account and API permissions.',
  };
  return Object.hasOwn(errors, data?.error) ? errors[data.error] :
    `Zoho token exchange failed (HTTP ${status}). Check credentials, region, scopes, and generate a fresh code.`;
}
