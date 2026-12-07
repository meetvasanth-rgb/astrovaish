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
