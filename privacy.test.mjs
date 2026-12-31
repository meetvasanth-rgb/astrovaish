import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createSession, loadBirthProfile, saveBirthProfile } from './auth.mjs';
import { loadAiHistory, loadAiProfile, saveAiMessage, saveAiProfile } from './ai-chat.mjs';
import { requestOtp, verifyOtp } from './otp-auth.mjs';
import { createServer } from './server.mjs';

function requestFrom(server, method, url, body, token) {
  const req = Object.assign(Readable.from(body === undefined ? [] : [JSON.stringify(body)]), {
    method, url,
    headers:{
      ...(body === undefined ? {} : {'content-type':'application/json'}),
      ...(token ? {cookie:`astrovaish_session=${token}`} : {})
    }
  });
  return new Promise(resolve => server.emit('request', req, {
    writeHead(status, headers) { this.status = status; this.headers = headers; },
    end(raw) {
      const text = String(raw ?? '');
      const data = this.headers['Content-Type']?.includes('json') ? JSON.parse(text) : text;
      resolve({ status:this.status, headers:this.headers, data });
    }
  }));
}

test('privacy and account deletion are available on public pages', async () => {
  const app = createServer();
  const policy = await requestFrom(app,'GET','/privacy');
  const deletion = await requestFrom(app,'GET','/delete-account');
  assert.equal(policy.status,200);
  assert.match(policy.data,/Astrovaish Privacy Policy/);
  assert.equal(deletion.status,200);
  assert.match(deletion.data,/href="\/\?delete-account=1"/);
});

test('signed-out visitors can find the privacy note, public policies and report previews', async () => {
  const app = createServer();
  const reports = await requestFrom(app,'GET','/reports');
  const support = await requestFrom(app,'GET','/support');
  assert.equal(reports.status,200);
  assert.match(reports.data,/<form id="birth-form" aria-describedby="birth-form-privacy">/);
  for (const slug of ['about','privacy','terms','refund-policy','disclaimer','support']) {
    assert.ok(reports.data.includes(`href="/${slug}"`));
    assert.equal((await requestFrom(app,'GET',`/${slug}`)).status,200);
  }
  assert.equal(support.status,200);
  assert.match(support.data,/mailto:contact@astrovaish\.com/);
  for (const slug of ['full-horoscope','detailed-kundli-matching','wealth-finance','marriage-family','doshas-remedies']) {
    const url = `/report-previews/${slug}-en.pdf`;
    assert.ok(reports.data.includes(`href="${url}"`));
    const preview = await requestFrom(app,'GET',url);
    assert.equal(preview.status,200);
    assert.equal(preview.headers['Content-Type'],'application/pdf');
    assert.match(preview.data,/^%PDF-/);
    const head = await requestFrom(app,'HEAD',url);
    assert.equal(head.status,200);
    assert.equal(head.headers['Content-Length'],preview.headers['Content-Length']);
    assert.equal(head.data,'');
    const extension = ['full-horoscope','detailed-kundli-matching'].includes(slug) ? 'webp' : 'png';
    const imageUrl = `/report-previews/${slug}-en.${extension}`;
    assert.ok(reports.data.includes(`src="${imageUrl}"`));
    const image = await requestFrom(app,'GET',imageUrl);
    assert.equal(image.status,200);
    assert.equal(image.headers['Content-Type'],`image/${extension}`);
  }
  const other = await requestFrom(app,'GET','/report-previews/private-chart.pdf');
  assert.equal(other.status,404);
});

test('changing contacts requires a fresh account-bound code and keeps the existing profile', async t => {
  const previousTestMode = process.env.OTP_TEST_MODE;
  process.env.OTP_TEST_MODE = 'true';
  t.after(() => {
    if (previousTestMode === undefined) delete process.env.OTP_TEST_MODE;
    else process.env.OTP_TEST_MODE = previousTestMode;
  });
  const createOtpAccount = async (channel, contact) => {
    const {challengeId} = await requestOtp({channel,contact,name:'Test profile'});
    return verifyOtp({challengeId,code:'123456'});
  };
  const phone = '+12025550142';
  const email = 'changed-contact@example.test';
  const account = await createOtpAccount('sms', phone);
  const other = await createOtpAccount('email', 'other-contact@example.test');
  const [session, otherSession] = await Promise.all([createSession(account.id), createSession(other.id)]);
  const app = createServer();
  const request = (method, url, body, token = session.token) => requestFrom(app,method,url,body,token);
  const start = (field, contact, token) => request('POST','/api/account/contact-code',{field,contact},token);
  const finish = (challengeId, code = '123456', token) => request('PUT','/api/account/contact',{challengeId,code},token);
  const me = async token => (await request('GET','/api/auth/me',undefined,token)).data.user;
  await saveBirthProfile(account.id,{name:'Saved chart'});

  assert.equal((await start('email',email,null)).status,401);
  const missing = await finish('00000000-0000-0000-0000-000000000000');
  assert.equal(missing.status,400);
  const sent = await start('email',email);
  assert.equal(sent.status,200);
  assert.equal(sent.data.testCode,undefined);
  assert.equal((await me()).email,null);
  assert.equal((await start('phone','+12025550143')).status,400);
  assert.equal((await finish(sent.data.challengeId,'123456',otherSession.token)).status,400);
  assert.equal((await request('POST','/api/auth/otp/verify',{challengeId:sent.data.challengeId,code:'123456'})).status,400);
  assert.equal((await finish(sent.data.challengeId,'111111')).status,400);
  const added = await finish(sent.data.challengeId);
  assert.equal(added.status,200);
  assert.deepEqual(added.data.user,{id:account.id,name:account.name,email,phone});
  assert.equal((await finish(sent.data.challengeId)).status,400);
  assert.equal((await me()).email,email);
  assert.equal((await createOtpAccount('email',email)).id,account.id);

  const newPhone = '+12025550144';
  const sms = await start('phone',newPhone);
  assert.equal(sms.status,200);
  assert.equal((await finish(sms.data.challengeId)).status,200);
  assert.equal((await createOtpAccount('sms',newPhone)).id,account.id);
  assert.notEqual((await createOtpAccount('sms',phone)).id,account.id);
  assert.deepEqual(await loadBirthProfile(account.id),{name:'Saved chart'});
  assert.equal((await start('email',email)).status,400);
  const duplicate = await start('email',other.email);
  assert.equal(duplicate.status,200);
  assert.match((await finish(duplicate.data.challengeId)).data.error,/already linked/);
  assert.equal((await me()).email,email);
  assert.equal((await me(otherSession.token)).email,other.email);
});

test('deletion verifies the account and code purpose, then removes its profile, chat, sessions and reports', async t => {
  const oldTestMode = process.env.OTP_TEST_MODE;
  const oldToken = process.env.ASTROLOGY_ACCESS_TOKEN;
  process.env.OTP_TEST_MODE = 'true';
  process.env.ASTROLOGY_ACCESS_TOKEN = 'test-astrology-token';
  t.after(() => {
    if (oldTestMode === undefined) delete process.env.OTP_TEST_MODE;
    else process.env.OTP_TEST_MODE = oldTestMode;
    if (oldToken === undefined) delete process.env.ASTROLOGY_ACCESS_TOKEN;
    else process.env.ASTROLOGY_ACCESS_TOKEN = oldToken;
  });
  t.mock.method(globalThis,'fetch', async url => {
    assert.equal(String(url),'https://pdf.astrologyapi.com/v1/premium_kundli_report');
    return Response.json({pdf_url:'https://example.com/test-report.pdf'});
  });

  async function createOtpAccount(contact) {
    const {challengeId} = await requestOtp({channel:'email',contact,name:'Test profile'});
    return verifyOtp({challengeId,code:'123456'});
  }

  const first = await createOtpAccount('first-privacy@example.com');
  const other = await createOtpAccount('second-privacy@example.com');
  const [session, secondDevice, otherSession] = await Promise.all([
    createSession(first.id), createSession(first.id), createSession(other.id)
  ]);
  const app = createServer();
  const request = (method,url,body,token=session.token) => requestFrom(app,method,url,body,token);
  const birth = {day:11,month:6,year:1981,hour:3,min:52,lat:9.37,lon:78.83,tzone:5.5,place:'Ramanathapuram, India'};
  await saveBirthProfile(other.id,{birth});
  await saveAiProfile(first.id,birth,[{name:'Moon'}]);
  await saveAiMessage(first.id,'user','A private question');
  await saveAiMessage(first.id,'assistant','A saved reply');
  const report = await request('POST','/api/premium-report',{name:'Test profile',gender:'male',birth});
  assert.equal(report.status,200);
  assert.equal((await request('GET',report.data.downloadUrl,undefined,otherSession.token)).status,404);

  assert.equal((await requestFrom(app,'DELETE','/api/account',{confirmed:true})).status,401);
  const code = await request('POST','/api/account/deletion-code',{channel:'email'});
  assert.equal(code.status,200);
  assert.ok(code.data.challengeId);
  assert.equal(code.data.testCode,undefined);
  const deletion = {challengeId:code.data.challengeId,code:'123456',confirmed:true};
  assert.equal((await request('POST','/api/auth/otp/verify',deletion)).status,400);
  assert.equal((await request('DELETE','/api/account',{...deletion,confirmed:false})).status,400);
  assert.equal((await request('DELETE','/api/account',deletion,otherSession.token)).status,400);
  assert.equal((await request('DELETE','/api/account',{...deletion,code:'111111'})).status,400);

  const result = await request('DELETE','/api/account',deletion);
  assert.equal(result.status,200);
  assert.match(result.headers['Set-Cookie'],/^astrovaish_session=;.*Max-Age=0/);
  assert.equal((await request('GET','/api/auth/me')).status,401);
  assert.equal((await request('GET','/api/auth/me',undefined,secondDevice.token)).status,401);
  assert.equal((await request('GET','/api/auth/me',undefined,otherSession.token)).status,200);
  assert.equal((await request('GET',report.data.downloadUrl,undefined,otherSession.token)).status,410);
  assert.equal(await loadBirthProfile(first.id),null);
  assert.equal(await loadAiProfile(first.id,birth),null);
  assert.deepEqual(await loadAiHistory(first.id),[]);
  assert.deepEqual(await loadBirthProfile(other.id),{birth});
  const newAccount = await createOtpAccount(first.email);
  assert.notEqual(newAccount.id,first.id);
});

test('Tarot can report a reply as a guest and other astrologers require sign-in', async () => {
  const app = createServer();
  const report = { source:'tarot', reason:'harmful', excerpt:'A fictional reply for review.' };
  const request = body => requestFrom(app,'POST','/api/reply-reports',body);
  assert.equal((await request({...report,reason:'invalid'})).status,400);
  assert.equal((await request({...report,excerpt:'a'.repeat(2001)})).status,400);
  assert.equal((await request({...report,source:'meera'})).status,401);
  const saved = await request(report);
  assert.equal(saved.status,201);
  assert.match(saved.data.reportId,/^[a-f\d-]{36}$/);
  for (let count=0;count<9;count++) assert.equal((await request(report)).status,201);
  assert.equal((await request(report)).status,429);
});
