import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseGrantCode, findMailbox, requestJson, tokenError } from '../scripts/zoho-setup-utils.mjs';

const clientId = 'mock-client';
const clientSecret = 'mock-secret';
const code = '1000.mock.grant';
const json = JSON.stringify({client_id:clientId,client_secret:clientSecret,code,expiry_time:2000});

test('Zoho setup accepts raw grant and full JSON export', () => {
  assert.equal(parseGrantCode(code, clientId, clientSecret, 1000), code);
  assert.equal(parseGrantCode(json, clientId, clientSecret, 1000), code);
});
test('Zoho setup rejects expired, malformed or mismatched grants without revealing secrets', () => {
  assert.throws(() => parseGrantCode(json,clientId,clientSecret,2000), /expired/);
  assert.throws(() => parseGrantCode(json,clientId,'different',1000), /different client/);
  assert.throws(() => parseGrantCode('{broken',clientId,clientSecret), /invalid/);
  assert.throws(() => parseGrantCode('not-a-code',clientId,clientSecret), /format/);
});
test('mailbox lookup preserves Zoho long account IDs and rejects blocked senders', () => {
  const accounts = [{accountId:'2560636000000008002',mailboxAddress:'a@example.com',sendMailDetails:[{fromAddress:'sender@example.com',status:true}]}, {accountId:'123',mailboxAddress:'blocked@example.com',outgoingBlocked:true}];
  assert.equal(findMailbox(accounts,'Sender@example.com').accountId,'2560636000000008002');
  assert.equal(findMailbox(accounts,'blocked@example.com'),undefined);
  assert.equal(findMailbox({},'sender@example.com'),undefined);
});
test('setup reports safe provider and network errors',async () => {
  assert.match(tokenError({error:'invalid_code'},400),/expired/);
  assert.doesNotMatch(tokenError({error:'mock-secret'},400),/mock-secret/);
  await assert.rejects(requestJson('https://example.com',{},'Token exchange',async()=>new Response('<html>mock-secret</html>',{status:502})),/non-JSON response \(HTTP 502\)/);
  await assert.rejects(requestJson('https://example.com',{},'Mailbox lookup',async()=>{throw Object.assign(new Error('mock-secret'),{cause:{code:'ENOTFOUND'}})}),/DNS lookup failed/);
});
