import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createPremiumReport, createServer, forecastProviderCall, geocodePlace, searchPlaces, validateBirth } from './server.mjs';
import { consumeUsage, createSession, loadBirthProfile, registerUser, saveBirthProfile, userFromRequest, verifyUser } from './auth.mjs';
import { analyseRahuKetu, buildRahuKetuPdf, decisionReadings } from './rahu-ketu-report.mjs';
import { writeClaudeRahuKetuReading } from './claude-rahu-ketu.mjs';
import { dashaForRahuKetuStart, fallbackRahuKetuCycle } from './rahu-ketu-calculations.mjs';
import { resetProkeralaTokenForTests } from './prokerala.mjs';
import { loadAiHistory, loadAiProfile } from './ai-chat.mjs';
import { requestOtp, verifyOtp } from './otp-auth.mjs';
import { forecastTransitInput, forecastWindow } from './chart-forecast.mjs';

const birth = { day: 11, month: 6, year: 1981, hour: 3, min: 52, lat: 9.37158, lon: 78.83077, tzone: 5.5 };

test('birth validation accepts complete details and rejects invalid dates', () => {
  assert.deepEqual(validateBirth(birth), birth);
  assert.throws(() => validateBirth({ ...birth, day: 31, month: 2 }), /real calendar date/);
  assert.throws(() => validateBirth({ ...birth, lat: 100 }), /Check lat/);
});

test('place names are converted into coordinates before calculation', async () => {
  const result = await geocodePlace('Ramanathapuram, Tamil Nadu, India', async url => {
    assert.match(String(url), /city=Ramanathapuram/);
    assert.match(String(url), /state=Tamil\+Nadu/);
    assert.match(String(url), /country=India/);
    return { ok: true, async json() { return [{ display_name: 'Ramanathapuram, Tamil Nadu, India', category: 'place', type: 'town', lat: '9.37158', lon: '78.83077' }]; } };
  });
  assert.deepEqual(result, { place: 'Ramanathapuram, Tamil Nadu, India', lat: 9.37158, lon: 78.83077 });
});

test('birth-place suggestions return readable names and coordinates', async () => {
  const places = await searchPlaces('Ramanathapuram', async url => {
    assert.match(String(url), /name=Ramanathapuram/);
    return { ok: true, async json() { return { results: [{ name: 'Ramanathapuram', admin2: 'Ramanathapuram', admin1: 'Tamil Nadu', country: 'India', latitude: 9.3652, longitude: 78.8343 }] }; } };
  });
  assert.deepEqual(places, [{ place: 'Ramanathapuram, Tamil Nadu, India', lat: 9.3652, lon: 78.8343 }]);
});

test('premium Kundli request uses the white-label 150-page endpoint', async () => {
  const report = await createPremiumReport({
    name: 'Vasanthkumar', gender: 'male', birth: { ...birth, place: 'Ramanathapuram, Tamil Nadu, India' }
  }, async (url, options) => {
    assert.equal(url, 'https://pdf.astrologyapi.com/v1/premium_kundli_report');
    assert.match(options.headers.Authorization, /^Basic /);
    const body = new URLSearchParams(options.body);
    assert.equal(body.get('chart_style'), 'SOUTH_INDIAN');
    assert.equal(body.get('company_name'), 'Astrovaish');
    assert.equal(body.get('place'), 'Ramanathapuram, Tamil Nadu, India');
    return { ok: true, status: 200, async text() { return JSON.stringify({ response: { pdf_url: 'https://example.com/premium.pdf' } }); } };
  }, { ASTROLOGY_USER_ID: 'user', ASTROLOGY_API_KEY: 'key' });
  assert.deepEqual(report, { pdfUrl: 'https://example.com/premium.pdf', name: 'Vasanthkumar' });
});

test('server serves the page and requests credentials before an upstream call', async () => {
  const token = process.env.ASTROLOGY_ACCESS_TOKEN;
  const user = process.env.ASTROLOGY_USER_ID;
  const key = process.env.ASTROLOGY_API_KEY;
  delete process.env.ASTROLOGY_ACCESS_TOKEN;
  delete process.env.ASTROLOGY_USER_ID;
  delete process.env.ASTROLOGY_API_KEY;
  const server = createServer();
  const request = (method, url) => new Promise(resolve => {
    const response = {
      writeHead(status, headers) { this.status = status; this.headers = headers; },
      end(body) { resolve({ status: this.status, body: String(body) }); }
    };
    server.emit('request', { method, url }, response);
  });
  try {
    const page = await request('GET', '/');
    assert.equal(page.status, 200);
    assert.match(page.body, /<title>Astrovaish/);
    assert.match(page.body, /src="\/site-sage\.webp"/);
    assert.match(page.body, /src="\/site-rishi\.webp\?v=2"/);
    const status = JSON.parse((await request('GET', '/api/status')).body);
    assert.equal(status.configured, false);
    const response = await request('POST', '/api/chart');
    assert.equal(response.status, 503);
    assert.match(JSON.parse(response.body).error, /credentials/);
  } finally {
    if (token !== undefined) process.env.ASTROLOGY_ACCESS_TOKEN = token;
    if (user !== undefined) process.env.ASTROLOGY_USER_ID = user;
    if (key !== undefined) process.env.ASTROLOGY_API_KEY = key;
  }
});

test('preview login protects the webpage and API routes', async () => {
  process.env.PREVIEW_USER = 'reviewer';
  process.env.PREVIEW_PASSWORD = 'test-secret';
  process.env.ENABLE_PREVIEW_AUTH = 'true';
  const server = createServer();
  const request = (url, authorization) => new Promise(resolve => {
    const response = {
      writeHead(status, headers) { this.status = status; this.headers = headers; },
      end(body) { resolve({ status: this.status, headers: this.headers, body: String(body) }); }
    };
    server.emit('request', { method: 'GET', url, headers: authorization ? { authorization } : {} }, response);
  });
  try {
    assert.equal((await request('/')).status, 401);
    assert.equal((await request('/api/status')).status, 401);
    const authorization = `Basic ${Buffer.from('reviewer:test-secret').toString('base64')}`;
    assert.equal((await request('/', authorization)).status, 200);
  } finally {
    delete process.env.PREVIEW_USER;
    delete process.env.PREVIEW_PASSWORD;
    delete process.env.ENABLE_PREVIEW_AUTH;
  }
});

test('customer accounts create secure sessions and protect passwords', async () => {
  const email = `person-${Date.now()}@example.com`;
  const user = await registerUser({ name: 'Test Person', email, password: 'a-strong-password' });
  assert.deepEqual(await verifyUser({ email, password: 'a-strong-password' }), user);
  await assert.rejects(() => verifyUser({ email, password: 'wrong-password' }), /incorrect/);
  const session = await createSession(user.id);
  const found = await userFromRequest({ headers: { cookie: `astrovaish_session=${session.token}` } });
  assert.equal(found.email, email);
  assert.equal(await consumeUsage(user.id,'test feature',1),1);
  await assert.rejects(() => consumeUsage(user.id,'test feature',1),/limit/);
});

test('Kundli admin requires its own credential on the page, generation and downloads', async () => {
  const previous = process.env.ASTROVAISH_KUNDLI_ADMIN_PASSWORD;
  const password = 'test-admin12';
  const server = createServer();
  const request = (url, {method='GET',headers={},body=''}={}) => new Promise(resolve=>{
    const req = Object.assign(Readable.from([body]),{url,method,headers});
    server.emit('request',req,{
      writeHead(status,headers) { this.status=status; this.headers=headers; },
      end(body) { resolve({status:this.status,headers:this.headers,body:String(body)}); }
    });
  });
  try {
    const page = '/admin/kundli';
    const download = page + '/jobs/00000000-0000-0000-0000-000000000000/download';
    delete process.env.ASTROVAISH_KUNDLI_ADMIN_PASSWORD;
    assert.equal((await request(page)).status,404);
    process.env.ASTROVAISH_KUNDLI_ADMIN_PASSWORD = password.slice(1);
    assert.equal((await request(page)).status,404);
    process.env.ASTROVAISH_KUNDLI_ADMIN_PASSWORD = password;
    const guest = await request(page);
    assert.equal(guest.status,401);
    assert.match(guest.headers['WWW-Authenticate'],/^Basic /);
    assert.equal((await request(page+'/jobs',{method:'POST'})).status,401);
    assert.equal((await request(download)).status,401);
    const authorization = `Basic ${Buffer.from(`astrovaish-admin:${password}`).toString('base64')}`;
    const headers = {authorization,'content-type':'application/json'};
    const admin = await request(page,{headers});
    assert.equal(admin.status,200);
    assert.equal(admin.headers['Set-Cookie'],undefined);
    assert.match(admin.body,/Kundli testing/);
    assert.equal((await request(page+'/jobs',{method:'POST',headers:{...headers,'sec-fetch-site':'cross-site'}})).status,403);
    assert.equal((await request(page+'/jobs',{method:'POST',headers,body:'{}'})).status,400);
    const unapproved = await request(page+'/jobs',{
      method:'POST',headers,body:JSON.stringify({name:'Sample Person',gender:'female',language:'ta'})
    });
    assert.equal(unapproved.status,400);
    assert.match(unapproved.body,/permission to share the complete Kundli/);
    assert.equal((await request(download,{headers})).status,404);
    assert.equal((await request('/api/birth-profile',{headers})).status,401);
  } finally {
    if(previous===undefined)delete process.env.ASTROVAISH_KUNDLI_ADMIN_PASSWORD;
    else process.env.ASTROVAISH_KUNDLI_ADMIN_PASSWORD=previous;
  }
});

test('Rahu–Ketu requests reach transit calculation after the old daily limit', async () => {
  const user = await registerUser({ name: 'Quota Test', email: 'rahu-quota@example.com', password: 'a-strong-password' });
  const session = await createSession(user.id);
  for (let count = 0; count < 3; count++) await consumeUsage(user.id, 'Rahu–Ketu report', 3);

  const clientId = process.env.PROKERALA_CLIENT_ID;
  delete process.env.PROKERALA_CLIENT_ID;
  try {
    const server = createServer();
    const request = Readable.from([Buffer.from(JSON.stringify({ birth }))]);
    Object.assign(request, {
      method: 'POST',
      url: '/api/rahu-ketu-report',
      headers: { cookie: `astrovaish_session=${session.token}` }
    });
    const response = await new Promise(resolve => {
      server.emit('request', request, {
        writeHead(status) { this.status = status; },
        end(body) { resolve({ status: this.status, body: JSON.parse(body) }); }
      });
    });
    assert.equal(response.status, 400);
    assert.equal(response.body.error, 'Transit calculations are temporarily unavailable.');
  } finally {
    if (clientId !== undefined) process.env.PROKERALA_CLIENT_ID = clientId;
  }
});

test('Rahu–Ketu downloads default to AstrologyAPI and reuse its results if the optional provider runs out of credits', async t => {
  const user=await registerUser({name:'Fallback Reader',email:'transit-backup@example.com',password:'a-strong-password'});
  const session=await createSession(user.id);
  const envNames=['PROKERALA_CLIENT_ID','PROKERALA_CLIENT_SECRET','ASTROLOGY_ACCESS_TOKEN','ASTROVAISH_RAHU_KETU_PROVIDER'];
  const previous=Object.fromEntries(envNames.map(key=>[key,process.env[key]]));
  Object.assign(process.env,{PROKERALA_CLIENT_ID:'backup-test',PROKERALA_CLIENT_SECRET:'test',ASTROLOGY_ACCESS_TOKEN:'test'});
  delete process.env.ASTROVAISH_RAHU_KETU_PROVIDER;
  resetProkeralaTokenForTests();
  t.after(()=>{
    resetProkeralaTokenForTests();
    for (const [key,value] of Object.entries(previous)) {
      if(value===undefined)delete process.env[key];
      else process.env[key]=value;
    }
  });
  const triggerDate=new Date('2026-12-03T12:00:00+05:30');
  t.mock.timers.enable({apis:['Date'],now:triggerDate});
  const calls=[];
  t.mock.method(globalThis,'fetch',async (input,options)=>{
    const url=new URL(input);
    calls.push(url.pathname);
    if(url.pathname==='/token')return Response.json({access_token:'test-token'});
    if(url.hostname==='api.prokerala.com')return Response.json(
      {errors:[{detail:'Your account does not have sufficient credit balance to execute this request.'}]},{status:403});
    if(url.pathname==='/v1/planets')return Response.json([
      {name:'Ascendant',sign:'Aries',fullDegree:25},
      {name:'Moon',sign:'Virgo',fullDegree:163}
    ]);
    assert.equal(url.pathname,'/v1/current_vdasha_date');
    const payload=JSON.parse(options.body);
    assert.equal(payload.dasha_date,'05-12-2026');
    assert.equal(Object.hasOwn(payload,'place'),false);
    return Response.json({major:{planet:'Jupiter',start:'31-5-2014  8:7',end:'31-5-2030  8:7'}});
  });
  const server=createServer();
  const download=language=>new Promise(resolve=>{
    const request=Readable.from([JSON.stringify({name:'Test Reader',birth,language})]);
    Object.assign(request,{method:'POST',url:'/api/rahu-ketu-report',headers:{cookie:`astrovaish_session=${session.token}`}});
    server.emit('request',request,{
      writeHead(status){this.status=status;},
      end(body){resolve({status:this.status,body});}
    });
  });
  for(const language of ['en','ta']){
    const result=await download(language);
    assert.equal(result.status,200);
    assert.equal(result.body.subarray(0,5).toString(),'%PDF-');
  }
  assert.deepEqual(calls,['/v1/planets','/v1/current_vdasha_date']);
  process.env.ASTROVAISH_RAHU_KETU_PROVIDER='prokerala';
  const recovered=await download('en');
  assert.equal(recovered.status,200);
  assert.equal(recovered.body.subarray(0,5).toString(),'%PDF-');
  assert.deepEqual(calls,['/v1/planets','/v1/current_vdasha_date','/token','/v2/astrology/planet-position']);
});

test('backup uses known mean-node dates and keeps only Dasha periods active at the start', async () => {
  const cycle=await fallbackRahuKetuCycle(birth,new Date('2026-12-03T00:00:00Z'),()=>assert.fail('Expected the known cycle'));
  assert.equal(cycle.selected.start,'2026-12-05');
  assert.equal(cycle.selected.end,'2028-06-23');
  assert.equal(cycle.apiCalls,0);
  const raw={
    major:{planet:'Jupiter',start:'31-5-2014  8:7',end:'31-5-2030  8:7'},
    minor:{planet:'Moon',start:'30-9-2025  10:0',end:'30-1-2027  10:0'},
    sub_minor:{planet:'Venus',start:'3-1-2027  10:0',end:'5-1-2027  10:0'}
  };
  const [major]=dashaForRahuKetuStart(raw,cycle.selected.start).data.dasha_periods;
  assert.equal(major.name,'Jupiter');
  assert.equal(major.antardasha[0].name,'Moon');
  assert.equal(major.antardasha[0].pratyantardasha,undefined);
});

test('comparison returns all three answers without mixing chats or provider sessions', async t => {
  t.mock.timers.enable({ apis:['Date'], now:new Date('2026-12-03T10:00:00Z') });
  const user = await registerUser({ name:'Comparison Test', email:'astro-comparison@example.com', password:'a-strong-password' });
  const session = await createSession(user.id);
  const previousKey = process.env.CLAUDE_API_KEY;
  const previousToken = process.env.ASTROLOGY_ACCESS_TOKEN;
  const previousSarvam = process.env.SARVAM_API_KEY;
  const previousLimit = process.env.ASTROVAISH_AI_DAILY_LIMIT;
  process.env.CLAUDE_API_KEY = 'test-only';
  process.env.ASTROLOGY_ACCESS_TOKEN = 'test-wallet-token';
  process.env.SARVAM_API_KEY = 'test-sarvam-key';
  process.env.ASTROVAISH_AI_DAILY_LIMIT = '0';
  for (let count = 0; count < 20; count++) await consumeUsage(user.id,'AI astrologer questions',100);
  const endpoints = [];
  const astroRequests = [];
  const translatedLanguages = [];
  const propertyQuestion = 'I’m planning to get a loan to buy an industrial shed for rental income. Does my present Dasha support it?';
  const timingFollowUp = 'When is the right time to execute in the next 3 months?';
  const propertyReply = 'For the industrial shed purchase, start by reviewing the loan and lease assumptions.';
  let astroBusy = false;
  let responseLanguage = 'en';
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    endpoints.push(url);
    if (url.endsWith('/planets')) return new Response(JSON.stringify([
      { name:'Ascendant', sign:'Aries' }, { name:'Venus', sign:'Gemini' }, { name:'Moon', sign:'Virgo' }, { name:'Mars', sign:'Taurus' }
    ]));
    if (url.endsWith('/current_vdasha')) return Response.json({
      major:{ planet:'Jupiter', start:'31-5-2014', end:'31-5-2030' },
      minor:{ planet:'Moon', start:'30-9-2025', end:'30-1-2027' }
    });
    if (url.endsWith('/sub_vdasha/jupiter')) return new Response(JSON.stringify([
      { planet:'Mars', start:'30-1-2027', end:'2-1-2028' }
    ]));
    if (url === 'https://api.sarvam.ai/translate') {
      const payload = JSON.parse(options.body);
      assert.equal(payload.source_language_code, 'en-IN');
      translatedLanguages.push(payload.target_language_code);
      return new Response(JSON.stringify({ translated_text:payload.target_language_code === 'hi-IN' ? 'योजना बनाएँ।' : 'திட்டம் வகுக்கவும்.' }));
    }
    if (url === 'https://json-chat.astrologyapi.com/api/chat') {
      assert.equal(options.headers['x-astrologyapi-key'], 'test-wallet-token');
      astroRequests.push(JSON.parse(options.body));
      if (astroBusy) return new Response('{}', { status:429 });
      return new Response(JSON.stringify({ success:true, response:'Make a plan together.', session_id:'vendor-session' }));
    }
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    const payload = JSON.parse(options.body);
    assert.match(payload.system, /Venus: Gemini; House 3/);
    const comparedQuestion = payload.messages.at(-1).content;
    if (comparedQuestion === propertyQuestion || comparedQuestion === timingFollowUp) {
      if (comparedQuestion === propertyQuestion) {
        assert.deepEqual(payload.messages, [{ role:'user', content:propertyQuestion }]);
      } else {
        assert.deepEqual(payload.messages, [
          { role:'user', content:propertyQuestion },
          { role:'assistant', content:propertyReply },
          { role:'user', content:timingFollowUp }
        ]);
        assert.match(payload.system, /resolve the implied action from the latest relevant user message/);
        assert.match(payload.system, /Mars Antardasha: 30-1-2027/);
      }
      return Response.json({ content:[{ type:'text', text:propertyReply }] });
    }
    if (comparedQuestion.includes('peyarchi')) {
      assert.match(payload.system, /5 December 2026.*23 June 2028.*IST/);
      assert.match(payload.system, /Capricorn, House 5 from birth Moon and House 10 from Ascendant/);
      assert.match(payload.system, /Mars Antardasha: 30-1-2027 to 2-1-2028/);
      assert.match(payload.system, /Lead with the personal impact/);
    } else if (comparedQuestion.includes('my business')) {
      assert.match(payload.system, /Current Antardasha: Moon, 30 September 2025 to 30 January 2027/);
      assert.match(payload.system, /Next Antardasha: Mars, 30 January 2027 to 2 January 2028/);
      assert.match(payload.system, /Natal Mars is in house 2/);
    } else {
      assert.deepEqual(payload.messages, [{ role:'user', content:'How is my love life?' }]);
    }
    assert.match(payload.system, new RegExp(`entire reply in ${{en:'English',ta:'Tamil',hi:'Hindi'}[responseLanguage]}`));
    const reply = { en:'Make time to talk.', ta:'பேச நேரம் ஒதுக்குங்கள்.', hi:'बात करने के लिए समय निकालें।' }[responseLanguage];
    return new Response(JSON.stringify({ content:[{ type:'text', text:reply }] }));
  });
  try {
    const server = createServer();
    const request = (method, url, payload) => new Promise(resolve => {
      const body = Readable.from(payload ? [Buffer.from(JSON.stringify(payload))] : []);
      Object.assign(body, { method, url, headers:{ cookie:`astrovaish_session=${session.token}` } });
      server.emit('request', body, {
        writeHead(status) { this.status = status; },
        end(data) { resolve({ status:this.status, data:JSON.parse(data) }); }
      });
    });
    const inputs = { birth:{...birth, place:'Chennai, Tamil Nadu, India'}, gender:'female', question:'How is my love life?' };
    const compared = await request('POST', '/api/ai-chat', { ...inputs, specialist:'compare' });
    assert.equal(compared.status, 200);
    assert.deepEqual(compared.data.answers.map(answer => answer.specialist), ['rishi-dev', 'meera', 'astro-chat']);
    assert.match(compared.data.answers[0].reply, /Venus governs partnerships/);
    assert.equal(compared.data.answers[1].reply, 'Make time to talk.');
    assert.equal(compared.data.answers[2].reply, 'Make a plan together.');
    assert.match(astroRequests[0].q, /Answer the user’s question first/);
    assert.ok(astroRequests[0].q.endsWith(inputs.question));
    assert.equal(astroRequests[0].sid, '');
    assert.equal(astroRequests[0].name, 'Astrovaish reader');
    assert.equal(astroRequests[0].country, 'INDIA');
    assert.equal(endpoints.filter(url => url.endsWith('/planets')).length, 1);
    assert.equal(endpoints.filter(url => url.endsWith('/current_vdasha')).length, 1);
    assert.equal(endpoints.length, 4);
    for (const specialist of ['rishi-dev', 'meera', 'astro-chat']) {
      const history = await request('GET', `/api/ai-chat/history?specialist=${specialist}`);
      assert.deepEqual(history.data.messages, []);
    }
    await request('POST', '/api/ai-chat', { ...inputs, specialist:'astro-chat' });
    const followUp = await request('POST', '/api/ai-chat', { ...inputs, question:'What could we try this week?', specialist:'astro-chat' });
    assert.deepEqual(followUp.data, { specialist:'astro-chat', reply:'Make a plan together.' });
    assert.equal(astroRequests[1].sid, '');
    assert.equal(astroRequests[2].sid, 'vendor-session');
    const astroHistory = await request('GET', '/api/ai-chat/history?specialist=astro-chat');
    assert.equal(astroHistory.data.messages.length, 4);
    const changedBirth = await request('POST', '/api/ai-chat', { ...inputs, birth:{...inputs.birth, min:birth.min+1}, specialist:'astro-chat' });
    assert.equal(changedBirth.status, 200);
    assert.equal(astroRequests[3].sid, '');
    const peyarchiQuestion = 'How does the December 6, 2026 Rahu–Ketu peyarchi affect me based on my birth chart? Please explain in plain English what changes for me, when I might notice it, and what I can do. Identify the signs and houses you are using and say if your calculation gives a different transit date.';
    const peyarchi = await request('POST', '/api/ai-chat', { ...inputs, question:peyarchiQuestion, specialist:'compare' });
    assert.equal(peyarchi.status, 200);
    assert.equal(peyarchi.data.answers.length, 3);
    for (const { reply } of peyarchi.data.answers) assert.match(reply, /5 December 2026.*23 June 2028.*IST/);
    assert.match(astroRequests[4].q, /Drik Panchang sidereal mean-node cycle.*5 December 2026.*23 June 2028.*IST/);
    assert.ok(astroRequests[4].q.endsWith(peyarchiQuestion));
    assert.match(peyarchi.data.answers[0].reply, /ascendant, Rahu is in house 10 and Ketu is in house 4/);
    assert.match(peyarchi.data.answers[0].reply, /birth Moon, Rahu is in the 5th house and Ketu is in the 11th/);
    astroBusy = true;
    const partial = await request('POST', '/api/ai-chat', { ...inputs, specialist:'compare' });
    assert.equal(astroRequests[5].sid, '');
    assert.ok(partial.data.answers[0].reply && partial.data.answers[1].reply);
    assert.match(partial.data.answers[2].error, /Arjun is busy/);
    astroBusy = false;
    for (const [language, script] of [['hi', /\p{Script=Devanagari}/u], ['ta', /\p{Script=Tamil}/u]]) {
      responseLanguage = language;
      const localized = await request('POST', '/api/ai-chat', { ...inputs, question:peyarchiQuestion, specialist:'compare', language });
      assert.equal(localized.status, 200);
      assert.equal(astroRequests.at(-1).language, language);
      assert.equal(astroRequests.at(-1).sid, '');
      for (const { reply } of localized.data.answers) assert.match(reply, script);
    }
    assert.deepEqual(translatedLanguages.sort(), ['hi-IN','hi-IN','ta-IN','ta-IN']);
    const invalidLanguage = await request('POST', '/api/ai-chat', { ...inputs, specialist:'compare', language:'invalid' });
    assert.equal(invalidLanguage.status, 400);
    responseLanguage = 'en';
    const beforeBus = endpoints.length;
    const question = 'Hows my business and financial situation for next 1 year?';
    const business = await request('POST', '/api/ai-chat', { ...inputs, question, specialist:'compare' });
    assert.equal(business.status, 200);
    assert.equal(business.data.answers.filter(answer => answer.reply).length, 3);
    assert.match(business.data.answers[0].reply, /From 30 January 2027, Mars Antardasha/);
    assert.match(astroRequests.at(-1).q, /Next Antardasha: Mars, 30 January 2027 to 2 January 2028/);
    assert.equal(endpoints.slice(beforeBus).filter(url => url.endsWith('/planets')).length, 0);
    const property = await request('POST', '/api/ai-chat', { ...inputs, specialist:'meera', question:propertyQuestion });
    assert.equal(property.data.reply, propertyReply);
    const timing = await request('POST', '/api/ai-chat', { ...inputs, specialist:'meera', question:timingFollowUp });
    assert.equal(timing.status, 200);
    assert.equal(timing.data.reply, propertyReply);
  } finally {
    if (previousKey === undefined) delete process.env.CLAUDE_API_KEY;
    else process.env.CLAUDE_API_KEY = previousKey;
    if (previousToken === undefined) delete process.env.ASTROLOGY_ACCESS_TOKEN;
    else process.env.ASTROLOGY_ACCESS_TOKEN = previousToken;
    if (previousSarvam === undefined) delete process.env.SARVAM_API_KEY;
    else process.env.SARVAM_API_KEY = previousSarvam;
    if (previousLimit === undefined) delete process.env.ASTROVAISH_AI_DAILY_LIMIT;
    else process.env.ASTROVAISH_AI_DAILY_LIMIT = previousLimit;
  }
});

test('child readings ask for the right chart, use it across the three astrologers and leave the account profile intact', async t => {
  const user = await registerUser({ name:'Parent Test', email:'child-test@example.com', password:'a-strong-password' });
  const session = await createSession(user.id);
  const parent = { name:'Parent Test', gender:'female', birth:{...birth, place:'Chennai, India'} };
  await saveBirthProfile(user.id, parent);
  const childBirth = { day:10, month:7, year:2014, hour:8, min:30, lat:51.5, lon:-0.12, place:'London, United Kingdom', timeZone:'Europe/London' };
  t.mock.timers.enable({ apis:['Date'], now:new Date('2026-12-03T10:00:00Z') });
  for (const [key, value] of Object.entries({ ASTROLOGY_ACCESS_TOKEN:'test', CLAUDE_API_KEY:'test', SARVAM_API_KEY:'test' })) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
  }
  const question = 'How might my 12-year-old son approach studies over the next two years?';
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const body = JSON.parse(options.body);
    calls.push(url);
    if (url.startsWith('https://json.astrologyapi.com/')) {
      assert.equal(body.year,2014);
      assert.equal(body.tzone,1);
      assert.equal(Object.hasOwn(body,'place'),false);
      if (url.endsWith('/planets')) return Response.json([
        { name:'Ascendant',sign:'Leo' }, { name:'Moon',sign:'Pisces' }, { name:'Mercury',sign:'Gemini' }
      ]);
      if (url.endsWith('/current_vdasha')) return Response.json({major:{planet:'Saturn',start:'1-1-2020',end:'1-1-2039'}});
      assert.ok(url.endsWith('/sub_vdasha/saturn'));
      return Response.json([{planet:'Mercury',start:'5-1-2027',end:'5-8-2029'}]);
    }
    if (url === 'https://json-chat.astrologyapi.com/api/chat') {
      assert.equal(body.year,2014);
      assert.equal(body.sid,'');
      assert.match(body.q,/Read the child’s own chart.*under 90 words/);
      assert.match(body.q,/Moon: Pisces; House 8/);
      return Response.json({success:true,response:'Offer a choice of short projects and see which he returns to.',session_id:'child-session'});
    }
    const prompt = body.system || body.messages[0].content;
    assert.match(prompt,/Read the child’s own chart/);
    assert.match(prompt,/Mercury: Gemini; House 11/);
    assert.match(prompt,/Mercury Antardasha: 5-1-2027 to 5-8-2029/);
    const reply = 'Try a science journal for one week and notice which questions he follows up on.';
    if (url === 'https://api.anthropic.com/v1/messages') return Response.json({content:[{type:'text',text:reply}]});
    assert.equal(url,'https://api.sarvam.ai/v1/chat/completions');
    return Response.json({choices:[{message:{content:reply}}]});
  });
  const server = createServer();
  const ask = payload => new Promise(resolve => {
    const req = Readable.from([JSON.stringify(payload)]);
    Object.assign(req, { method:'POST', url:'/api/ai-chat', headers:{cookie:`astrovaish_session=${session.token}`} });
    server.emit('request', req, {
      writeHead(status) { this.status = status; },
      end(body) { resolve({status:this.status,data:JSON.parse(body)}); }
    });
  });
  const clarification = await ask({question, specialist:'compare', language:'ta'});
  assert.equal(clarification.status,200);
  assert.equal(clarification.data.needsChildChart,true);
  assert.match(clarification.data.reply,/பிறந்த தேதி/);
  assert.equal(calls.length,0);
  const compared = await ask({question, specialist:'compare', gender:'male', birth:parent.birth, childBirth});
  assert.equal(compared.status,200);
  assert.equal(compared.data.answers.filter(answer=>answer.reply).length,3);
  assert.equal(calls.length,6);
  const single = await ask({question, specialist:'rishi-dev', childBirth});
  assert.equal(single.status,200);
  assert.deepEqual(await loadAiHistory(user.id),[]);
  assert.equal(await loadAiProfile(user.id,{...childBirth,tzone:1}),null);
  assert.deepEqual(await loadBirthProfile(user.id),parent);
});

test('forecast windows use the viewing time zone, including daylight saving and year boundaries', () => {
  const now = new Date('2026-12-31T20:30:00Z');
  const date = day => day.toISOString().slice(0,10);
  const yearly = forecastWindow('yearly','Asia/Kolkata',now);
  assert.equal(date(yearly.start),'2027-01-01');
  assert.equal(date(yearly.end),'2027-12-31');
  assert.deepEqual(yearly.checkpoints.map(date),['2027-01-01','2027-04-01','2027-07-01','2027-10-01','2027-12-31']);
  assert.equal(date(forecastWindow('daily','America/New_York',now).start),'2026-12-31');
  assert.equal(forecastTransitInput(yearly.start,'Asia/Kolkata').tzone,5.5);
  assert.equal(forecastTransitInput(new Date('2027-03-14T00:00Z'),'America/New_York').tzone,-4);
  assert.throws(()=>forecastWindow('monthly','not-a-zone',now),/time zone/i);
});

test('gemstone comparisons ground independent selections in the calculated birth chart', async t => {
  const user = await registerUser({ name:'Gemstone Test', email:'gemstone-test@example.com', password:'a-strong-password' });
  const session = await createSession(user.id);
  for (const [key,value] of Object.entries({ CLAUDE_API_KEY:'gem-test-key', ASTROLOGY_ACCESS_TOKEN:'gem-test-token' })) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
  }
  const question = 'என் ஜாதகத்தின்படி மோதிரத்திற்கு எந்தக் கல் அணியலாம்?';
  let gemCalls = 0;
  let astroChoice = 'life';
  t.mock.method(globalThis,'fetch',async (url, options) => {
    if (url.endsWith('/planets')) return Response.json([
      {name:'Ascendant',sign:'Aries'}, {name:'Mars',sign:'Taurus'}, {name:'Jupiter',sign:'Virgo'}, {name:'Sun',sign:'Taurus'}
    ]);
    if (url.endsWith('/basic_gem_suggestion')) {
      gemCalls++;
      return Response.json({LIFE:{gem_key:'red_coral'},BENEFIC:{gem_key:'diamond'},LUCKY:{gem_key:'yellow_sapphire'}});
    }
    const payload = JSON.parse(options.body);
    if (url === 'https://api.anthropic.com/v1/messages') {
      assert.match(payload.system,/life: Red coral.*house 1 lord Mars/);
      assert.match(payload.system,/lucky: Yellow sapphire.*house 9 lord Jupiter/);
      assert.doesNotMatch(payload.system,/Diamond/);
      return Response.json({content:[{type:'text',text:'{"choice":"lucky"}'}]});
    }
    assert.equal(url,'https://json-chat.astrologyapi.com/api/chat');
    assert.equal(payload.sid,'');
    assert.equal(payload.language,'ta');
    assert.ok(payload.q.endsWith(question));
    assert.doesNotMatch(payload.q,/Diamond/);
    return Response.json({success:true,response:JSON.stringify({choice:astroChoice})});
  });
  const server = createServer();
  const ask = () => new Promise(resolve => {
    const req = Readable.from([Buffer.from(JSON.stringify({ birth:{...birth,place:'Chennai, Tamil Nadu, India'},gender:'male',question,specialist:'compare' }))]);
    Object.assign(req,{ method:'POST', url:'/api/ai-chat', headers:{ cookie:`astrovaish_session=${session.token}` } });
    server.emit('request',req,{
      writeHead(status) { this.status = status; },
      end(data) { resolve({status:this.status,data:JSON.parse(data)}); }
    });
  });
  const compared = await ask();
  assert.equal(compared.status,200);
  const { answers } = compared.data;
  assert.match(answers[0].reply,/சிவப்புப் பவளம்.*\n\nசெவ்வாய் உங்கள் லக்னத்தின் அதிபதி/);
  assert.match(answers[1].reply,/புஷ்பராகம்.*\n\nகுரு உங்கள் 9-ஆம் பாவத்தின் அதிபதி/);
  assert.match(answers[2].reply,/சிவப்புப் பவளம்/);
  for (const {reply} of answers) assert.doesNotMatch(reply,/வைரம்|ஜோதிடரை|\d{4}|கைரேகை/);
  astroChoice = 'diamond';
  const inconsistent = await ask();
  assert.match(inconsistent.data.answers[2].error,/சரிபார்க்க முடியவில்லை/);
  assert.ok(inconsistent.data.answers[0].reply && inconsistent.data.answers[1].reply);
  assert.equal(gemCalls,1);
});

test('temple comparisons let each astrologer read the chart independently', async t => {
  const user = await registerUser({ name:'Temple Test', email:'temple-compare@example.com', password:'a-strong-password' });
  const session = await createSession(user.id);
  const question = 'Which temple should I visit every week based on my horoscope, and why?';
  const config = { CLAUDE_API_KEY:'temple-test-key', ASTROLOGY_ACCESS_TOKEN:'temple-test-token' };
  for (const [key,value] of Object.entries(config)) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
  }
  let natalCalls = 0;
  let meeraCalls = 0;
  let astroCalls = 0;
  let astroTempleReply = { deity:'murugan', weekday:'tuesday', evidence:['natal_ketu = Natal Ketu · Capricorn · house 10'] };
  t.mock.method(globalThis,'fetch',async (url, options) => {
    if (url.endsWith('/current_vdasha')) return Response.json({ minor:{planet:'Moon',start:'30-9-2025',end:'30-1-2027'} });
    if (url === 'https://api.anthropic.com/v1/messages') {
      meeraCalls++;
      const payload = JSON.parse(options.body);
      assert.match(payload.system,/make your own assessment/i);
      assert.match(payload.system,/Moon; 30-9-2025 to 30-1-2027/);
      assert.doesNotMatch(payload.system,/Temple suggestion:|Gauri|Parvati/);
      assert.deepEqual(payload.messages,[{role:'user',content:question}]);
      return Response.json({content:[{type:'text',text:'சந்திர அந்தரதசையை அடிப்படையாகக் கொண்டு அம்மன் கோயிலைப் பரிந்துரைக்கிறேன்.'}]});
    }
    if (url === 'https://json-chat.astrologyapi.com/api/chat') {
      astroCalls++;
      const payload = JSON.parse(options.body);
      assert.equal(payload.sid,'');
      assert.equal(payload.language,'ta');
      assert.match(payload.q,/independently choose/i);
      assert.match(payload.q,/natal_ketu = Natal Ketu · Capricorn · house 10/);
      assert.doesNotMatch(payload.q,/Gauri|Parvati/);
      assert.ok(payload.q.endsWith(question));
      return Response.json({success:true,session_id:'separate-temple-session',response:JSON.stringify(astroTempleReply)});
    }
    assert.match(url,/\/planets$/);
    natalCalls++;
    return Response.json([
      {name:'Ascendant',sign:'Aries'},
      {name:'Sun',sign:'Taurus',fullDegree:56.33}, {name:'Moon',sign:'Virgo',fullDegree:162.71},
      {name:'Mars',sign:'Taurus',fullDegree:40.47}, {name:'Mercury',sign:'Gemini',fullDegree:71.54},
      {name:'Jupiter',sign:'Virgo',fullDegree:157.15}, {name:'Venus',sign:'Gemini',fullDegree:73.33},
      {name:'Saturn',sign:'Virgo',fullDegree:159.43}, {name:'Rahu',sign:'Cancer',fullDegree:100.4},
      {name:'Ketu',sign:'Capricorn',fullDegree:280.4}
    ]);
  });
  const server = createServer();
  const ask = specialist => new Promise(resolve => {
    const req = Readable.from([Buffer.from(JSON.stringify({ birth:{...birth,place:'Chennai, Tamil Nadu, India'},gender:'male',question,specialist,language:'ta' }))]);
    Object.assign(req,{ method:'POST', url:'/api/ai-chat', headers:{ cookie:`astrovaish_session=${session.token}` } });
    server.emit('request',req,{
      writeHead(status) { this.status = status; },
      end(data) { resolve({status:this.status,data:JSON.parse(data)}); }
    });
  });
  const comparison = await ask('compare');
  assert.equal(comparison.status,200);
  const { answers } = comparison.data;
  assert.deepEqual(answers.map(answer => answer.specialist),['rishi-dev','meera','astro-chat']);
  const reply = answers[0].reply;
  assert.match(reply,/கௌரி.*வெள்ளிக்கிழமை/);
  assert.match(reply,/அதிபதியான சந்திரன்/);
  assert.match(reply,/வசதியான நாளிலும் செல்லலாம்/);
  assert.match(answers[1].reply,/சந்திர அந்தரதசை/);
  assert.match(answers[2].reply,/முருகன் சன்னதி/);
  assert.match(answers[2].reply,/கேது · மகரம் · 10-ஆம் வீடு/);
  assert.equal(new Set(answers.map(answer => answer.reply)).size,3);
  for (const {specialist,reply:expected} of answers) assert.deepEqual((await ask(specialist)).data,{specialist,reply:expected});
  assert.equal(natalCalls,1);
  assert.equal(meeraCalls,2);
  assert.equal(astroCalls,2);
  astroTempleReply = { ...astroTempleReply, sign:'Leo' };
  const inconsistent = await ask('compare');
  assert.ok(inconsistent.data.answers[0].reply && inconsistent.data.answers[1].reply);
  assert.match(inconsistent.data.answers[2].error,/சரிபார்க்க முடியவில்லை/);
  assert.equal(inconsistent.data.answers[2].reply,undefined);
  astroTempleReply = { deity:'murugan',weekday:'tuesday',evidence:['natal_ketu = Natal Ketu · Leo · house 10'] };
  const invented = await ask('compare');
  assert.match(invented.data.answers[2].error,/சரிபார்க்க முடியவில்லை/);
});

test('all forecast periods and numerology use the saved account profile and reuse calculations', async t => {
  const user = await registerUser({ name:'Forecast Tester', email:'saved-forecast@example.com', password:'a-strong-password' });
  const session = await createSession(user.id);
  const server = createServer();
  const call = (payload, signedIn = true) => new Promise(resolve => {
    const req = Readable.from([Buffer.from(JSON.stringify(payload))]);
    Object.assign(req,{ method:'POST', url:'/api/forecast', headers:signedIn ? { cookie:`astrovaish_session=${session.token}` } : {} });
    server.emit('request',req,{
      writeHead(status) { this.status = status; },
      end(data) { resolve({ status:this.status, body:JSON.parse(data) }); }
    });
  });

  assert.equal((await call({type:'personal',period:'daily'},false)).status,401);
  assert.equal((await call({type:'personal',period:'daily',birth})).body.code,'birth_profile_required');
  const fictionalBirth = { ...birth, day:18, month:3, year:1994, place:'Chennai, Tamil Nadu, India' };
  await saveBirthProfile(user.id,{name:'Forecast Sample',gender:'male',birth:fictionalBirth});
  const previousToken = process.env.ASTROLOGY_ACCESS_TOKEN;
  process.env.ASTROLOGY_ACCESS_TOKEN = 'forecast-fixture-token';
  t.after(() => {
    if (previousToken === undefined) delete process.env.ASTROLOGY_ACCESS_TOKEN;
    else process.env.ASTROLOGY_ACCESS_TOKEN = previousToken;
  });
  const requests = [];
  const callsFor = endpoint => requests.filter(({ name }) => name === endpoint).length;
  let writerAvailable = true;
  t.mock.method(globalThis,'fetch',async (url, options) => {
    const name = String(url).endsWith('/api/chat') ? 'forecast-writing' : String(url).split('/v1/')[1];
    const payload = JSON.parse(options.body);
    requests.push({name,payload});
    if (name === 'forecast-writing') {
      const yearly = payload.q.includes('next twelve months');
      assert.equal(payload.sid,'');
      assert.match(payload.q, yearly ? /"period":"yearly".*"planet":"Jupiter"/s : /"period":"monthly".*"planet":"Mars"/s);
      if (!writerAvailable) return Response.json({}, {status:429});
      if (yearly) assert.match(payload.q, /Career and business:.*Money and commitments:.*Relationships and home:.*How the year unfolds:/s);
      return Response.json({ success:true,response:yearly
        ? 'Year at a glance: Watch for sustained growth over the year by narrowing your focus to one priority. Saturn’s period continues throughout this window.\n\nCareer and business: Review the responsibilities you can carry consistently and use the results to plan your next step.\n\nHow the year unfolds: The later checkpoints offer a chance to revisit the commitments you made earlier in the year.'
        : 'Focus on your responsibilities this month.' });
    }
    if (name === 'planets') {
      if (Number(payload.lat) !== 0) {
        assert.equal(Number(payload.day),18);
        return Response.json([
          {name:'Ascendant',sign:'Taurus'}, {name:'Moon',sign:'Taurus',nakshatra:'Rohini'},
          {name:'Saturn',sign:'Aquarius'}, {name:'Sun',sign:'Pisces'}
        ]);
      }
      assert.equal(Number(payload.hour),12);
      return Response.json([
        {name:'Moon',sign:'Virgo'}, {name:'Mars',sign:'Leo'}, {name:'Venus',sign:'Libra'},
        {name:'Jupiter',sign:'Cancer'}, {name:'Saturn',sign:'Pisces'}
      ]);
    }
    if (name === 'current_vdasha') return Response.json({major:{planet:'Rahu'},minor:{planet:'Sun',start:'1-1-2020',end:'1-1-2099'}});
    if (name === 'sub_vdasha/rahu') return Response.json([{planet:'Sun',start:'1-1-2020',end:'1-1-2099'}]);
    assert.equal(name,'numero_table');
    assert.deepEqual({ ...payload, day:Number(payload.day), month:Number(payload.month), year:Number(payload.year) },
      {day:18,month:3,year:1994,name:'Forecast Sample'});
    return Response.json({ name:'Forecast Sample', radical_number:9, destiny_number:8, name_number:1,
      friendly_num:'1, 3, 1', evil_num:'4, 8', neutral_num:'2,5,6,7' });
  });
  const longForecasts = new Map();
  for (const [period,count] of [['daily',1],['weekly',3],['monthly',3],['yearly',5]]) {
    const response = await call({type:'personal',period,timeZone:'Asia/Kolkata',birth});
    assert.equal(response.status,200,response.body.error);
    assert.equal(response.body.data.period,period);
    assert.equal(response.body.data.checkpoints.length,count);
    assert.equal(response.body.data.ascendant,'Taurus');
    assert.equal(response.body.data.birthNakshatra,'Rohini');
    assert.equal(response.body.data.antardashas[0].planet,'Sun');
    assert.ok(response.body.data.action);
    if (period === 'daily') assert.equal(response.body.data.checkpoints[0].placements[0].house,5);
    if (['monthly','yearly'].includes(period)) longForecasts.set(period,response.body.data);
  }
  assert.match(longForecasts.get('monthly').summary,/responsibilities this month/);
  const annualSections = longForecasts.get('yearly').annualSections;
  assert.deepEqual(annualSections.map(section=>section.key),['overview','work','money','home','timing']);
  assert.match(annualSections[0].text,/sustained growth over the year/);
  assert.doesNotMatch(annualSections[0].text,/Saturn/);
  assert.match(annualSections[2].text,/recurring costs and shared obligations/);
  assert.match(longForecasts.get('monthly').action,/month ends/);
  assert.match(longForecasts.get('yearly').action,/every three months/);
  assert.equal(callsFor('forecast-writing'),2);
  assert.equal(callsFor('planets'),10);
  assert.equal(callsFor('current_vdasha'),1);
  assert.equal(callsFor('sub_vdasha/rahu'),1);
  const repeated = await call({type:'personal',period:'yearly',timeZone:'Asia/Kolkata'});
  assert.equal(repeated.body.cacheHit,true);
  assert.equal(callsFor('forecast-writing'),2);
  const numerology = await call({type:'numerology',birth,name:'Ignored name'});
  assert.deepEqual(numerology.body.data,{birthNumber:9,destinyNumber:8,nameNumber:1,preferred:[1,3],neutral:[2,5,6,7],lessFavourable:[4,8]});
  assert.equal((await call({type:'numerology'})).body.cacheHit,true);
  assert.equal(callsFor('numero_table'),1);
  writerAvailable = false;
  const fallback = await call({type:'personal',period:'yearly',timeZone:'Asia/Singapore'});
  assert.equal(fallback.status,200);
  assert.equal(fallback.body.data.summary,undefined);
  assert.equal(fallback.body.data.annualSections.length,5);
  assert.match(fallback.body.data.attention,/Over the next year/);
  assert.match(fallback.body.data.action,/every three months/);
});

test('each account keeps one reusable birth profile', async () => {
  const userId=`birth-profile-${Date.now()}`;
  assert.equal(await loadBirthProfile(userId),null);
  const first={name:'First Name',gender:'male',birth:{...birth,place:'Ramanathapuram'}};
  await saveBirthProfile(userId,first);
  assert.deepEqual(await loadBirthProfile(userId),first);
  const updated={...first,name:'Updated Name'};
  await saveBirthProfile(userId,updated);
  assert.deepEqual(await loadBirthProfile(userId),updated);
});

test('profile endpoints expose only the signed-in account and reuse the saved chart', async t => {
  const user = await registerUser({ name:'Profile Test', email:'profile-owner@example.com', password:'a-strong-password' });
  const {token} = await createSession(user.id);
  const challenge = await requestOtp({ name:'Phone Profile', channel:'sms', contact:'+447700900195' }, { OTP_TEST_MODE:'true' });
  const phoneUser = await verifyOtp({challengeId:challenge.challengeId,code:challenge.testCode}, { OTP_TEST_MODE:'true' });
  const phoneSession = await createSession(phoneUser.id);
  await saveBirthProfile(user.id,{name:'Saved Name',gender:'male',birth:{...birth,place:'Ramanathapuram'}});
  const provider = t.mock.method(globalThis, 'fetch', async url => {
    assert.match(String(url), /astrologyapi\.com\/v1\/planets$/);
    return new Response(JSON.stringify([
      {name:'Ascendant',sign:'Aries'},
      {name:'Moon',sign:'Virgo',nakshatra:'Hasta',nakshatra_pad:1},
      {name:'Sun',sign:'Taurus'}
    ]));
  });
  const server = createServer();
  const call = (url, sessionToken) => new Promise(resolve => {
    const headers = sessionToken ? {cookie:`astrovaish_session=${sessionToken}`} : {};
    server.emit('request',{method:'GET',url,headers},{
      writeHead(status, responseHeaders) { this.status=status; this.headers=responseHeaders; },
      end(body) { resolve({status:this.status,headers:this.headers,body:JSON.parse(body)}); }
    });
  });
  const emailProfile = await call('/api/auth/me',token);
  assert.deepEqual(emailProfile.body,{user:{...user,phone:null}});
  assert.equal(emailProfile.headers['Cache-Control'],'no-store');
  assert.deepEqual((await call('/api/auth/me',phoneSession.token)).body.user,{
    id:phoneUser.id,name:'Phone Profile',email:null,phone:'+447700900195'
  });
  assert.equal((await call('/api/birth-profile/chart')).status,401);
  assert.equal((await call('/api/birth-profile/chart',phoneSession.token)).status,409);
  assert.equal((await call('/api/birth-profile',phoneSession.token)).body.profile,null);
  assert.equal((await call('/api/birth-profile',token)).body.profile.name,'Saved Name');
  const expected={chart:{ascendant:'Aries',moonSign:'Virgo',sunSign:'Taurus',nakshatra:'Hasta',pada:1}};
  assert.deepEqual((await call('/api/birth-profile/chart',token)).body,expected);
  assert.deepEqual((await call('/api/birth-profile/chart',token)).body,expected);
  assert.equal(provider.mock.callCount(),1);
});

test('OTP verification automatically creates a passwordless account', async () => {
  const challenge = await requestOtp({ name:'OTP Person', channel:'whatsapp', contact:'+919876543210' }, { OTP_TEST_MODE:'true' });
  assert.equal(challenge.channel, 'whatsapp');
  assert.equal(challenge.testCode, '123456');
  const user = await verifyOtp({ challengeId:challenge.challengeId, code:challenge.testCode }, { OTP_TEST_MODE:'true' });
  assert.equal(user.name, 'OTP Person');
  assert.equal(user.phone, '+919876543210');
  const session = await createSession(user.id);
  assert.equal((await userFromRequest({ headers:{ cookie:`astrovaish_session=${session.token}` } })).phone, '+919876543210');
});

test('OTP login accepts a country-prefixed phone without requiring birth details', async () => {
  let requestBody;
  const challenge = await requestOtp({ name:'', channel:'sms', contact:'+919111111111' }, {
    MSG91_AUTH_KEY:'auth', MSG91_SMS_WIDGET_ID:'widget'
  }, async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return { ok:true, async json() { return { type:'success', message:'provider-request' }; } };
  });
  assert.equal(requestBody.identifier, '919111111111');
  assert.equal(requestBody.authkey, 'auth');
  assert.equal(challenge.channel, 'sms');
});

test('OTP provider retries the compatible MSG91 host after an invalid request response', async () => {
  const urls = [];
  await requestOtp({ name:'Retry Person', channel:'email', contact:'retry-person@example.com' }, {
    MSG91_AUTH_KEY:'auth', MSG91_EMAIL_WIDGET_ID:'widget'
  }, async url => {
    urls.push(String(url));
    if (urls.length === 1) return { ok:false, status:403, async json() { return { type:'error', message:'Invalid request' }; } };
    return { ok:true, status:200, async json() { return { type:'success', message:'provider-request' }; } };
  });
  assert.deepEqual(urls, [
    'https://api.msg91.com/api/v5/widget/sendOtp',
    'https://control.msg91.com/api/v5/widget/sendOtp'
  ]);
});

test('Rahu Ketu analysis calculates transit houses and creates a PDF', async () => {
  const analysis = analyseRahuKetu({
    natalPlanets: [
      { name:'Ascendant', sign:'Aries', normDegree:25.3, fullDegree:25.3, nakshatra:'Bharani', pada:4 },
      { name:'Moon', sign:'Virgo', normDegree:12.7, fullDegree:162.7, nakshatra:'Hasta', pada:1 },
      { name:'Venus', sign:'Gemini', normDegree:13.33, fullDegree:73.33 },
      { name:'Saturn', sign:'Virgo', normDegree:9.43, fullDegree:159.43 },
      { name:'Rahu', sign:'Cancer', normDegree:10.4, fullDegree:100.4, nakshatra:'Pushya', pada:3, isRetro:true },
      { name:'Ketu', sign:'Capricorn', normDegree:10.4, fullDegree:280.4, nakshatra:'Shravana', pada:1, isRetro:true }
    ],
    transitPlanets: [
      { name:'Rahu', sign:'Capricorn', normDegree:29.5, fullDegree:299.5, nakshatra:'Dhanishta', pada:2, isRetro:true },
      { name:'Ketu', sign:'Cancer', normDegree:29.5, fullDegree:119.5, nakshatra:'Ashlesha', pada:4, isRetro:true }
    ],
    cycle:{ selected:{start:'2026-12-05',end:'2028-06-23'},current:{end:'2026-12-05',rahu:{sign:'Aquarius'},ketu:{sign:'Leo'}} },
    dasha:{ data:{dasha_periods:[{name:'Jupiter',start:'2014-05-31',end:'2030-05-31',antardasha:[
      {name:'Moon',start:'2025-09-30',end:'2027-01-30T00:00:00+05:30'}
    ]}]} },
    asOf:'5 December 2026'
  });
  assert.equal(analysis.rahu.house, 5);
  assert.equal(analysis.ketu.house, 11);
  assert.equal(analysis.rahu.ascendantHouse, 10);
  assert.equal(analysis.ketu.ascendantHouse, 4);
  const [career,finance] = decisionReadings(analysis);
  assert.match(career.answer,/visible work and greater responsibility.*\n\nTransit Rahu is in house 10 from your Ascendant.*Saturn is in house 6/);
  assert.match(finance.answer,/payment date[\s\S]*Transit Ketu is in house 11 from your birth Moon.*Venus is in house 3/);
  const [tamilCareer,tamilFinance] = decisionReadings(analysis,'ta');
  assert.match(tamilCareer.answer,/தொழில் பாவத்தின் அதிபதி சனி 6-ஆம் பாவம்/);
  assert.match(tamilFinance.answer,/கைக்கு வராத தொகையைச் செலவுக்குக் கணக்கில் கொள்ளாதீர்கள்/);
  assert.equal(analysis.dasha[1].end,'2027-01-30T00:00:00+05:30');
  const pdf = await buildRahuKetuPdf({ name:'Test Person', birth:{...birth,place:'Ramanathapuram'}, analysis });
  assert.equal(pdf.subarray(0,5).toString(), '%PDF-');
  const tamilPdf = await buildRahuKetuPdf({ name:'Test Person', birth:{...birth,place:'Ramanathapuram'}, analysis, language:'ta' });
  assert.equal(tamilPdf.subarray(0,5).toString(), '%PDF-');
  assert.ok(tamilPdf.length>100_000);
});

test('Rahu–Ketu covers different work situations without turning every answer into a dated business plan', () => {
  const analysis = analyseRahuKetu({
    natalPlanets:[{name:'Ascendant',sign:'Aries'},{name:'Moon',sign:'Virgo'},{name:'Venus',sign:'Gemini'},{name:'Sun',sign:'Taurus'},{name:'Saturn',sign:'Virgo'}],
    transitPlanets:[{name:'Rahu',sign:'Capricorn'},{name:'Ketu',sign:'Cancer'}],
    cycle:{selected:{start:'2026-12-05',end:'2028-06-24',stages:[
      {start:'2026-12-05',end:'2027-04-10',rahu:{nakshatra:'Dhanishta'},ketu:{nakshatra:'Ashlesha'}},
      {start:'2027-04-10',end:'2028-06-24',rahu:{nakshatra:'Shravana'},ketu:{nakshatra:'Ashlesha'}}
    ]}}
  });
  const english=decisionReadings(analysis);
  const tamil=decisionReadings(analysis,'ta');
  assert.equal(english.length,5);
  assert.equal(english[1].title,'Financial Outlook');
  assert.equal(tamil[1].title,'நிதிநிலை பலன்கள்');
  assert.equal(english[2].title,'Property and Vehicle Outlook');
  assert.match(english[2].answer,/For a house or land[\s\S]*For a car[\s\S]*your home and vehicle lord/);
  const [employee,owner,starter]=english[0].paths;
  assert.match(employee.title,/work for a company/);
  assert.match(employee.text,/manager.*job change/);
  assert.doesNotMatch(employee.text,/customer|launch|paid pilot/i);
  assert.match(owner.title,/already run a business/);
  assert.match(owner.text,/delivery problem.*paying customers/);
  assert.match(starter.title,/thinking of starting a business/);
  assert.match(starter.text,/need repeatedly.*pay for and request again/);
  assert.deepEqual(tamil[0].paths.map(path=>path.title),[
    'நிறுவனத்தில் பணிபுரிபவர்களுக்கு','ஏற்கெனவே தொழில் நடத்துபவர்களுக்கு','புதிதாகத் தொழில் தொடங்க நினைப்பவர்களுக்கு'
  ]);
  for (const readings of [english,tamil]) {
    assert.ok(readings.every(section=>!('windows' in section) && !/202[6-8]/.test(section.answer)));
    assert.ok(readings.slice(1).every(section=>!('paths' in section)));
  }
  assert.match(english[1].answer,/employed[\s\S]*self-employed/);
  assert.match(english[3].answer,/If work crowds out time together[\s\S]*Transit Ketu is in house 4 from your Ascendant.*Venus is in house 3/);
  assert.match(english[4].answer,/If you have children[\s\S]*Transit Rahu is in house 5 from your birth Moon.*Sun is in house 2/);
  const noCycle=decisionReadings({...analysis,cycle:null});
  assert.deepEqual(noCycle,english);
  const partial=decisionReadings({...analysis,rahu:{},ketu:{},spouseLord:null,childrenLord:null});
  assert.match(partial[3].answer,/limited direct partnership evidence/);
  assert.match(partial[4].answer,/limited direct evidence about children/);
});

test('Claude writes the same report sections from placements without receiving birth details', async () => {
  const analysis=analyseRahuKetu({
    natalPlanets:[{name:'Ascendant',sign:'Aries'},{name:'Moon',sign:'Virgo'},{name:'Saturn',sign:'Virgo'}],
    transitPlanets:[{name:'Rahu',sign:'Capricorn'},{name:'Ketu',sign:'Cancer'}],
    cycle:{selected:{start:'2026-12-05',end:'2028-06-24',stages:[]}}
  });
  const prose=Object.fromEntries(['career','employee','owner','starter','finance','property','spouse','children'].map(key=>
    [key,Object.fromEntries(['outlook','opportunity','practical'].map(part=>
      [part,`A distinct ${key} ${part} interpretation for the full transit should give a clear and useful example.`]))]));
  const result=await writeClaudeRahuKetuReading(analysis,'en',{CLAUDE_API_KEY:'test-key'},async (url,request) => {
    assert.equal(url,'https://api.anthropic.com/v1/messages');
    const body=JSON.parse(request.body);
    const input=JSON.parse(body.messages[0].content);
    assert.equal(input.placements.transitRahu.ascendantHouse,10);
    assert.equal(input.placements.careerLord.planet,'Saturn');
    assert.equal(input.placements.homeAndVehicleLord.planet,'Moon');
    assert.equal(input.placements.propertyAreaActivated,true);
    if(input.topicFocus.career){
      assert.match(input.topicFocus.career.facts,/Rahu is in house 10/);
      assert.equal(input.topicFocus.career.signalStrength,'direct');
      assert.match(input.topicFocus.career.priority,/recurring work problem stays fixed/);
    }
    assert.equal(Object.keys(input.sections).length,4);
    assert.doesNotMatch(body.messages[0].content,/2026|2028|birthDate|email|latitude|placeOfBirth/);
    return Response.json({stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify(Object.fromEntries(Object.keys(input.sections).map(key=>[key,prose[key]])))}]});
  });
  assert.deepEqual(result,Object.fromEntries(Object.entries(prose).map(([key,parts])=>[key,Object.values(parts)])));
  const [career,finance,property]=decisionReadings(analysis,'en',result);
  assert.match(career.answer,/distinct career outlook interpretation[\s\S]*Transit Rahu is in house 10/);
  assert.deepEqual(career.paths.map(path=>path.prose),[result.employee,result.owner,result.starter]);
  assert.match(finance.answer,/finance outlook[\s\S]*finance opportunity[\s\S]*finance practical/);
  assert.match(property.answer,/property outlook[\s\S]*your home and vehicle lord/);
  const pdf=await buildRahuKetuPdf({name:'Test Reader',birth:{...birth,place:'Chennai'},analysis,claude:result});
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
  assert.ok((pdf.toString('latin1').match(/\/Type \/Page\b/g)??[]).length >= 3);
  const invalid={...prose,finance:{...prose.finance,practical:'On 5 December 2026, write one prediction for this particular date as a specific fact.'}};
  await assert.rejects(writeClaudeRahuKetuReading(analysis,'en',{CLAUDE_API_KEY:'test-key'},async ()=>
    Response.json({stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify(invalid)}]})),/could not prepare/);
});

test('the same transit produces different topic evidence for different natal charts', () => {
  const transitPlanets=[{name:'Rahu',sign:'Capricorn'},{name:'Ketu',sign:'Cancer'}];
  const chartA=analyseRahuKetu({transitPlanets,natalPlanets:[
    {name:'Ascendant',sign:'Aries'},{name:'Moon',sign:'Virgo'},
    {name:'Sun',sign:'Taurus'},{name:'Saturn',sign:'Virgo'},{name:'Venus',sign:'Gemini'}
  ]});
  const chartB=analyseRahuKetu({transitPlanets,natalPlanets:[
    {name:'Ascendant',sign:'Scorpio'},{name:'Moon',sign:'Capricorn'},
    {name:'Sun',sign:'Gemini'},{name:'Saturn',sign:'Scorpio'},{name:'Venus',sign:'Gemini'},{name:'Jupiter',sign:'Aries'}
  ]});
  const [a,b]=[chartA,chartB].map(chart=>Object.fromEntries(decisionReadings(chart).map(({chartFocus})=>[chartFocus.key,chartFocus])));
  assert.match(a.career.facts,/Rahu is in house 10.*Saturn is in house 6/);
  assert.match(b.career.facts,/Rahu is in house 3.*Sun is in house 8/);
  assert.match(a.career.natalLens,/running reliably/);
  assert.match(b.career.natalLens,/investigating difficult problems/);
  assert.match(a.property.direction,/brings home and transport arrangements into review/);
  assert.match(b.property.direction,/limited direct indications/);
  assert.equal(a.property.signalStrength,'direct');
  assert.equal(b.property.signalStrength,'limited');
  assert.match(a.property.priority,/repair bills and missed trips/);
  assert.match(b.property.priority,/test the location against your routine/);
  assert.match(a.finance.priority,/overdue invoices/);
  assert.match(b.finance.priority,/regular bill that absorbs/);
  assert.match(a.spouse.natalLens,/everyday conversations/);
  assert.match(b.spouse.natalLens,/shared obligations, privacy and trust/);
  assert.match(decisionReadings(chartA)[0].paths[0].text,/operational problem you can measure/);
  assert.match(decisionReadings(chartB)[0].paths[0].text,/difficult handover/);
});

test('horoscope calls use the existing access token and requested endpoint', async () => {
  const result = await forecastProviderCall('sun_sign_prediction/daily/virgo',{timezone:5.5},async (url,options)=>{
    assert.match(url,/sun_sign_prediction\/daily\/virgo$/);
    assert.equal(options.headers['x-astrologyapi-key'],'token');
    return {ok:true,async text(){return JSON.stringify({prediction:{health:'Keep routines steady.'}});}};
  },{ASTROLOGY_ACCESS_TOKEN:'token'});
  assert.equal(result.prediction.health,'Keep routines steady.');
});

test('report download works from the browser-held chart after a server restart', async () => {
  const server = createServer();
  const payload = JSON.stringify({
    name: 'Download Test', birth,
    results: {
      astro_details: { ok: true, data: { ascendant: 'Aries', sign: 'Virgo', Naksahtra: 'Hasta', Charan: 1 } },
      planets: { ok: true, data: [] }, current_vdasha: { ok: true, data: {} }
    }
  });
  const response = await new Promise(resolve => {
    const request = Readable.from([payload]);
    Object.assign(request, { method: 'POST', url: '/api/report', headers: {} });
    const chunks = [];
    const result = {
      writeHead(status, headers) { this.status = status; this.headers = headers; },
      write(chunk) { chunks.push(Buffer.from(chunk)); },
      end(chunk) { if (chunk) chunks.push(Buffer.from(chunk)); resolve({ status: this.status, headers: this.headers, body: Buffer.concat(chunks) }); }
    };
    server.emit('request', request, result);
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers['Content-Type'], 'application/pdf');
  assert.equal(response.body.subarray(0, 5).toString(), '%PDF-');
});
