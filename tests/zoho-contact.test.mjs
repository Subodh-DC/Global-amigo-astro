import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost, onRequestGet } from '../functions/api/contact.js';

const env = {
  ZOHO_REGION:'in', ZOHO_CLIENT_ID:'mock-client', ZOHO_CLIENT_SECRET:'mock-secret',
  ZOHO_REFRESH_TOKEN:'mock-refresh', ZOHO_ACCOUNT_ID:'123', ZOHO_FROM_EMAIL:'sales@example.com',
  CONTACT_TO_EMAIL:'contact@example.com', TURNSTILE_SECRET_KEY:'mock-turnstile',
};
const form = { fname:'Test', lname:'Visitor', email:'visitor@example.net', phone:'1234567890', message:'Please send a quote.', subject:'Research enquiry', 'cf-turnstile-response':'mock-captcha' };
const req = (fields={},headers={}) => new Request('https://example.com/api/contact', {
  method:'POST', headers:{origin:'https://example.com',...headers}, body:new URLSearchParams({...form,...fields}),
});

test('Zoho function validates, authenticates and sends to fixed recipient only', async (t)=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async (url, options)=>{
    calls.push([url,options]);
    if(url.includes('/siteverify')) return Response.json({success:true,hostname:'example.com',action:'contact'});
    if(url.includes('/oauth/v2/token')) return Response.json({access_token:'mock-access',expires_in:3600});
    return Response.json({status:{code:200}});
  });
  const response=await onRequestPost({request:req({toAddress:'attacker@example.net',fromAddress:'fake@example.net'}),env});
  assert.equal(response.status,200);
  assert.equal((await response.json()).success,true);
  assert.equal(calls.length,3);
  assert.equal(calls[0][1].body.get('secret'),env.TURNSTILE_SECRET_KEY);
  assert.equal(calls[1][1].body.get('refresh_token'),env.ZOHO_REFRESH_TOKEN);
  assert.equal(calls[2][0],'https://mail.zoho.in/api/accounts/123/messages');
  assert.equal(calls[2][1].headers.Authorization,'Zoho-oauthtoken mock-access');
  const message=JSON.parse(calls[2][1].body);
  assert.equal(message.toAddress,env.CONTACT_TO_EMAIL);
  assert.equal(message.fromAddress,env.ZOHO_FROM_EMAIL);
  assert.equal(message.mailFormat,'plaintext');
  assert.match(message.content,/visitor@example.net/);
  assert.match(message.content,/Please send a quote/);
  assert.doesNotMatch(message.content,/mock-secret|attacker@example.net/);
});

test('invalid forms, cross-site requests and missing configuration never call an external API', async(t)=>{
  const spy=t.mock.method(globalThis,'fetch',()=>{throw new Error('Unexpected outbound request')});
  const cases=[
    [req({website:'spam'}),env,400], [req({email:'bad'}),env,400],
    [req({'cf-turnstile-response':''}),env,400], [req({message:'a'.repeat(25000)}),env,413],
    [req({}, {origin:'https://attacker.example'}),env,403], [req(),{},503],
  ];
  for(const [request,config,status] of cases) assert.equal((await onRequestPost({request,env:config})).status,status);
  assert.equal(spy.mock.callCount(),0);
  assert.equal(onRequestGet().status,405);
});

test('failed CAPTCHA cannot send email',async(t)=>{
  const spy=t.mock.method(globalThis,'fetch',async()=>Response.json({success:true,hostname:'other.example.com',action:'contact'}));
  const response=await onRequestPost({request:req(),env});
  assert.equal(response.status,400);
  assert.equal(spy.mock.callCount(),1);
});

test('upstream rejection does not report success or retry a rejected message',async(t)=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url)=>{
    calls.push(url);
    if(url.includes('/siteverify')) return Response.json({success:true,hostname:'example.com',action:'contact'});
    if(url.includes('/oauth/v2/token')) return Response.json({access_token:'mock-access',expires_in:3600});
    return Response.json({status:{code:500,description:'private details'}},{status:500});
  });
  const response=await onRequestPost({request:req(),env:{...env,ZOHO_REFRESH_TOKEN:'mock-other-refresh'}});
  assert.equal(response.status,502);
  const result=await response.json();
  assert.equal(result.success,false);
  assert.doesNotMatch(result.message,/private details/);
  assert.equal(calls.filter(url=>url.includes('/messages')).length,1);
});

test('production never accepts Cloudflare dummy secret keys', async(t)=>{
  const spy=t.mock.method(globalThis,'fetch',()=>{throw new Error('Unexpected outbound request')});
  const response=await onRequestPost({request:req(),env:{...env,TURNSTILE_SECRET_KEY:'1x0000000000000000000000000000000AA'}});
  assert.equal(response.status,503);
  assert.equal(spy.mock.callCount(),0);
});
