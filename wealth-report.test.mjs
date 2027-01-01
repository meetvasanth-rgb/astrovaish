import { Readable } from 'node:stream';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSession, registerUser, saveBirthProfile } from './auth.mjs';
import { createServer } from './server.mjs';
import { startDivineWealth, startDivineLife, startDivineMarriage } from './wealth-report.mjs';

const birth = { day:12,month:3,year:1985,hour:9,min:40,lat:13.08,lon:80.27,tzone:5.5,place:'Chennai, India' };
const env = { REPORT_PRICE_WEALTH:'0',DIVINEAPI_ACCESS_TOKEN:'sample-token',DIVINEAPI_API_KEY:'sample-key',DIVINEAPI_COMPANY_MOBILE:'' };
const statusUrl = 'https://pdf.divineapi.com/api/v1/reports/sample/status?token=private';
const pdfUrl = 'https://pdf.divineapi.com/reports/pdfs/sample.pdf?token=private';

test('Full Horoscope, Wealth and Marriage request native Malayalam and Telugu from the Vedic PDF API',async ()=>{
  for (const [language,code,script] of [['ml','ml',/\p{Script=Malayalam}/u],['te','tl',/\p{Script=Telugu}/u]]) {
    const profile = {birth,name:'Demo Reader',gender:'male',language};
    for (const [type,generate] of [
      ['vedic-life-report',startDivineLife],['wealth-finance-report',startDivineWealth],
      ['marriage-love-life-report',startDivineMarriage]
    ]) {
      const job = await generate(profile,env,async (url,options)=>{
        const payload = JSON.parse(options.body);
        assert.equal(payload.report_type,type);
        assert.equal(payload.lan,code);
        assert.equal(payload.remedy,type==='vedic-life-report');
        assert.match(payload.report_name,script);
        assert.match(payload.company_bio,script);
        return Response.json({status:'completed',pdfUrl});
      });
      assert.deepEqual(job,{pdfUrl});
    }
  }
  await assert.rejects(startDivineWealth({birth,name:'Demo Reader',gender:'male',language:'kn'},env,
    async ()=>assert.fail('Unsupported languages should not start a provider request')),/supported report language/);
});

test('DivineAPI uses live server credentials and rejects status URLs on untrusted hosts', async () => {
  await assert.rejects(startDivineWealth({birth,name:'Demo Reader',gender:'male',language:'ta'},env,async (url,options) => {
    assert.equal(url,'https://pdf.divineapi.com/api/v1/reports/generate');
    assert.equal(options.headers.Authorization,'Bearer sample-token');
    assert.equal(options.headers['x-api-key'],'sample-key');
    assert.equal(options.redirect,'error');
    const body = JSON.parse(options.body);
    assert.equal(body.report_type,'wealth-finance-report');
    assert.equal(body.lan,'tm');
    assert.equal(body.year,1985);
    assert.equal(body.company_name,'Astrovaish');
    assert.equal(body.company_mobile,'');
    return Response.json({status:'processing',statusUrl:'https://elsewhere.example/api/v1/reports/sample/status'});
  }),/invalid report link/);
});

test('a provider rejection for a missing branding phone is explained without substituting a number', async () => {
  await assert.rejects(startDivineWealth({birth,name:'Demo Reader',gender:'male',language:'en'},env,
    async () => Response.json({details:['Please enter company mobile number']},{status:422})),/requires a company phone number/);
});

test('wealth reports stay private and rechecking a report reuses a single vendor generation', async t => {
  const previous = Object.fromEntries(Object.keys(env).map(key => [key,process.env[key]]));
  Object.assign(process.env,env);
  t.after(() => {
    for (const [key,value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  let starts=0, checks=0;
  t.mock.method(globalThis,'fetch',async (url,options) => {
    if (options.method === 'POST') {
      starts++;
      assert.equal(JSON.parse(options.body).year,birth.year);
      return Response.json({status:'processing',statusUrl});
    }
    assert.equal(options.headers,undefined);
    if (url === statusUrl) {
      checks++;
      return Response.json({status:'completed',pdfUrl});
    }
    assert.equal(url,pdfUrl);
    return new Response('%PDF-1.7 sample',{headers:{'Content-Type':'application/pdf'}});
  });
  const server=createServer();
  const request=(cookie,payload={language:'en',birth:{year:2001}})=>new Promise(resolve=>{
    const req=Readable.from([Buffer.from(JSON.stringify(payload))]);
    Object.assign(req,{method:'POST',url:'/api/wealth-report',headers:cookie?{cookie}:{}});
    server.emit('request',req,{
      writeHead(status,headers){this.status=status;this.headers=headers;},
      end(body){resolve({status:this.status,headers:this.headers,body});}
    });
  });
  assert.equal((await request()).status,401);
  assert.equal(starts,0);
  const user=await registerUser({name:'Wealth Test',email:'divine-wealth-test@example.com',password:'test-password-wealth'});
  const session=await createSession(user.id);
  const cookie=`astrovaish_session=${session.token}`;
  assert.equal((await request(cookie)).status,409);
  await saveBirthProfile(user.id,{name:'Sample Reader மீரா',gender:'male',birth});
  const pending=await request(cookie);
  assert.equal(pending.status,202);
  assert.doesNotMatch(pending.body,/divineapi\.com|token=private/);
  const {requestId}=JSON.parse(pending.body);
  assert.equal((await request(cookie,{language:'ta',requestId})).status,409);
  const report=await request(cookie,{language:'en',requestId});
  assert.equal(report.status,200);
  assert.equal(report.headers['Content-Type'],'application/pdf');
  assert.match(report.headers['Content-Disposition'],/^attachment; filename="sample-reader-astrovaish-wealth-and-finance\.pdf"; filename\*=UTF-8''/);
  assert.equal(decodeURIComponent(report.headers['Content-Disposition'].split("UTF-8''")[1]),'sample-reader-மீரா-astrovaish-wealth-and-finance.pdf');
  assert.match(report.body.toString(),/^%PDF-/);
  assert.equal((await request(cookie)).status,200);
  assert.equal(starts,1);
  assert.equal(checks,1);
});
