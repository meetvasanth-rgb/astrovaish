import test from 'node:test';
import assert from 'node:assert/strict';
import {createReportPurchaseStore} from './report-purchases.mjs';
import {readPages} from './divine-life-report.mjs';
import {divineAnnualReading,readDivineAnnualPdf,startDivineAnnualPdf} from './divine-annual-report.mjs';
import {annualFixtureDasha,annualFixtureForecast,annualFixturePdf} from './fixtures/vedic-annual.mjs';
import {annualEditorialMock} from './fixtures/annual-editorial.mjs';

const profile={name:'Annual Sample',gender:'male',birth:{day:11,month:6,year:1991,hour:9,min:44,place:'Chennai',lat:13.08,lon:80.27,tzone:5.5}};

test('the Vedic PDF uses PDF credentials and authenticates its complete 2027 section',async()=>{
  const env={DIVINEAPI_API_KEY:'pdf-key',DIVINEAPI_ACCESS_TOKEN:'pdf-token',DIVINEAPI_COMPANY_MOBILE:'0000000000',DIVINEAPI_VEDIC_API_KEY:'chart-key'};
  const url=await startDivineAnnualPdf(profile,env,async(url,options)=>{
    assert.equal(url,'https://pdf.divineapi.com/indian-api/v2/vedic-yearly-prediction-5-year');
    assert.equal(options.body.get('api_key'),'pdf-key');
    assert.equal(options.body.get('lan'),'en');
    assert.equal(options.body.get('full_name'),profile.name);
    assert.equal(options.headers.Authorization,'Bearer pdf-token');
    assert.equal(options.body.get('company_name'),'Astrovaish');
    return Response.json({status:'success',data:{download_url:'https://reports.divinestore.net/generate/123-56'}});
  });
  assert.equal(url,'https://reports.divinestore.net/generate/123-56');
  const pages=await readPages(await annualFixturePdf(profile));
  const reading=readDivineAnnualPdf(pages,profile);
  assert.equal(reading.periods.length,1);
  assert.equal(reading.periods[0].first,0);
  assert.equal(reading.periods[0].last,11);
  for(const paragraphs of Object.values(reading.periods[0].topics))assert.equal(paragraphs.join(' '),annualFixtureForecast);
  assert.equal(reading.supporting.length,7);
  assert.ok(reading.supporting.some(topic=>topic.paragraphs.some(text=>text.includes('03/06/2027'))));
  assert.throws(()=>readDivineAnnualPdf(pages,{...profile,name:'Another Person'}),/birth details/);
  const missing=pages.filter(page=>page[0].text!=='Health');
  assert.throws(()=>readDivineAnnualPdf(missing,profile),/complete Vedic/);
  const incomplete=structuredClone(pages.map(page=>page.map(({y,size,text})=>({y,size,text}))));
  incomplete.find(page=>page[0].text==='2027')[1].text='February 2027 - December 2027';
  assert.throws(()=>readDivineAnnualPdf(incomplete,profile),/complete Vedic/);
});

test('a blank Karana is calculated from the PDF positions while forecast coverage stays required', async () => {
  const pages = await readPages(await annualFixturePdf(profile,{karana:null}));
  const positions = pages.find(page=>page[0].text==='Planetary Positions');
  const sun = positions.find(row=>row.text.startsWith('Sun '));
  const moon = positions.find(row=>row.text.startsWith('Moon '));
  sun.text = 'Sun -- Taurus 6:00:00 Venus Krittika Sun 2';
  const result = () => readDivineAnnualPdf(pages,profile).supporting[0].rows.find(([field])=>field==='Karana')[1];
  for (const [sign,degree,expected] of [
    ['Aquarius','9:20:00','Kaulava'],
    ['Taurus','6:00:00','Kimstughna'],
    ['Aries','18:00:00','Shakuni'],
    ['Aries','24:00:00','Chatushpada'],
    ['Taurus','0:00:00','Naga']
  ]) {
    moon.text = 'Moon -- '+sign+' '+degree+' Venus Krittika Sun 2';
    assert.equal(result(),expected);
  }
  moon.text = 'Moon -- Aquarius 9:60:00 Venus Krittika Sun 2';
  assert.throws(result,/complete Vedic/);
  moon.text = 'Moon -- Aquarius 9:20:00 Venus Krittika Sun 2';
  const partial = structuredClone(pages.map(page=>page.map(({y,size,text})=>({y,size,text}))));
  partial.find(page=>page[0].text==='2027')[1].text='January 2027 - November 2027';
  assert.throws(()=>readDivineAnnualPdf(partial,profile),/complete Vedic/);
});

test('paid generation recovers its source PDF and never blindly repeats a charged request',async()=>{
  const store=createReportPurchaseStore(()=>null);
  await store.reserve({id:'annual-order',userId:'buyer',report:'horoscope-2027',language:'en',identity:'sample',keyId:'rzp_live_fixture',profile});
  await store.recordCapture('annual-order','pay_annual');
  assert.deepEqual(await store.claimFulfillment('annual-order'),profile);
  let calls=0;
  const start=async()=>{calls++;return 'https://reports.divinestore.net/generate/123-56';};
  assert.equal(await store.source('annual-order',start),await store.source('annual-order',start));
  assert.equal(calls,1);
  await store.reserve({id:'uncertain-order',userId:'buyer',report:'horoscope-2027',language:'ta',identity:'another-sample',keyId:'rzp_live_fixture',profile:{...profile,name:'Different source reader'}});
  await store.recordCapture('uncertain-order','pay_uncertain');
  await assert.rejects(store.source('uncertain-order',async()=>{throw new TypeError('connection closed');}),/connection closed/);
  await assert.rejects(store.source('uncertain-order',start),/needs review/);
  assert.equal(calls,1);
  await store.recordRefund('annual-order','pay_annual');
  await assert.rejects(store.source('annual-order',start),/unavailable/);
});

test('a repeated Tamil translation is repaired once and never delivered if repair also fails',async()=>{
  const source=await annualFixturePdf(profile);
  const url='https://reports.divinestore.net/generate/123-56';
  const repeated='குருவின் மகர ராசி மற்றும் செவ்வாய் கிரகத்தின் மகர ராசி ஆகியவற்றுடன் '.repeat(30);
  const valid='நீ உன் இலக்கை அடைவாய். உனக்கு உன்னுடைய திறமை உதவுகிறது. வேலை மற்றும் குடும்பப் பொறுப்புகளை நிதானமாகப் பகிர்ந்து கொள்ளலாம். தெளிவான உரையாடல் புரிதலை வளர்க்க உதவும். அன்றாட வழக்கங்களையும் ஓய்வையும் சமநிலையில் வைத்திருங்கள்.';
  let repairs=0;
  let rejectRepair=false;
  const request=async(target,options)=>{
    if(target===url)return new Response(source,{headers:{'content-type':'application/pdf'}});
    assert.equal(target,'https://api.sarvam.ai/translate');
    const body=JSON.parse(options.body);
    if(body.model==='mayura:v1')repairs++;
    const bad=body.input.length>400 && (body.model==='sarvam-translate:v1' || rejectRepair);
    return Response.json({translated_text:bad?repeated:valid});
  };
  const args={env:{SARVAM_API_KEY:'fixture'},request,signal:AbortSignal.timeout(120_000),annualSource:async()=>url};
  const reading=await divineAnnualReading(profile,'ta',args);
  assert(repairs>0);
  const text=JSON.stringify(reading);
  assert(!text.includes(repeated));
  assert(!text.includes('உனக்கு'));
  assert(text.includes('உங்களுக்கு'));
  rejectRepair=true;
  await assert.rejects(divineAnnualReading(profile,'ta',args),/translation could not complete/);
});

test('captured website payments produce a full Vedic PDF accessible from both app libraries',async t=>{
  const {createHmac}=await import('node:crypto');
  const {Readable}=await import('node:stream');
  const {setTimeout:delay}=await import('node:timers/promises');
  const {createServer}=await import('./server.mjs');
  const {createSession,registerUser,savePreferences}=await import('./auth.mjs');
  const settings={ASTROVAISH_ANNUAL_HOROSCOPE_ENABLED:'true',DIVINEAPI_API_KEY:'pdf-key',DIVINEAPI_ACCESS_TOKEN:'pdf-token',
    DIVINEAPI_COMPANY_MOBILE:'0000000000',DIVINEAPI_VEDIC_API_KEY:'vedic-key',DIVINEAPI_VEDIC_ACCESS_TOKEN:'vedic-token',
    PROKERALA_CLIENT_ID:'annual-paid-chart',PROKERALA_CLIENT_SECRET:'chart-secret',REPORT_PRICE_HOROSCOPE_2027:'499',CLAUDE_API_KEY:'editorial-fixture'};
  const previous=Object.fromEntries(Object.keys(settings).map(key=>[key,process.env[key]]));
  Object.assign(process.env,settings);
  t.after(()=>{for(const [key,value]of Object.entries(previous)){if(value===undefined)delete process.env[key];else process.env[key]=value;}});
  const config={keyId:'rzp_live_annualFixture',secret:'annual-payment-secret'};
  const account=await registerUser({name:profile.name,email:'annual-paid@example.test',password:'test-password'});
  const session=await createSession(account.id);
  await savePreferences(account.id,{chartLayout:'north',language:'en'});
  const headers={cookie:'astrovaish_session='+session.token};
  const source=await annualFixturePdf(profile);
  const names=['Ascendant','Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
  let pdfCalls=0;
  let captured=false;
  let order;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const target=new URL(url);
    if(target.hostname==='api.anthropic.com')return annualEditorialMock(options);
    if(target.hostname==='api.razorpay.com'){
      if(target.pathname==='/v1/orders'&&options.method==='POST'){
        order={...JSON.parse(options.body),id:'order_annualFixture'};
        assert.equal(order.amount,49900);
        return Response.json(order);
      }
      if(target.pathname==='/v1/orders')return Response.json({items:order?[order]:[]});
      if(target.pathname.endsWith('/payments'))return Response.json({items:[]});
      assert.equal(target.pathname,'/v1/payments/pay_annualFixture');
      return Response.json({id:'pay_annualFixture',order_id:order.id,amount:49900,currency:'INR',captured,status:captured?'captured':'authorized'});
    }
    if(target.pathname==='/indian-api/v2/vedic-yearly-prediction-5-year'){
      pdfCalls++;
      assert(captured);
      return Response.json({status:'success',data:{download_url:'https://reports.divinestore.net/generate/123-56'}});
    }
    if(target.pathname==='/generate/123-56')return new Response(source,{headers:{'content-type':'application/pdf'}});
    if(target.pathname==='/token')return Response.json({access_token:'fixture-chart'});
    if(target.pathname==='/v2/astrology/planet-position')return Response.json({data:{planet_position:names.map((name,index)=>({name,rasi:{id:index},longitude:30*index+4,degree:4}))}});
    if(target.pathname==='/indian-api/v1/vimshottari-dasha')return Response.json({success:1,data:annualFixtureDasha(profile)});
    assert.equal(target.pathname,'/indian-api/v1/varshphal/planetary-positions');
    const year=options.body.get('varshphal_year');
    return Response.json({success:1,data:{date:`${year}-06-11`,time:'09:44:00',planets:names.map((name,index)=>({name,sign_no:index+1,house:index+1}))}});
  });
  const server=createServer({liveConfig:()=>config});
  const call=(url,body,extra={})=>new Promise(resolve=>{
    const req=Object.assign(Readable.from(body?[JSON.stringify(body)]:[]),{url,method:body?'POST':'GET',headers:{'content-type':'application/json',...headers,...extra}});
    server.emit('request',req,{writeHead(status,headers){this.status=status;this.headers=headers;},end(body){resolve({status:this.status,headers:this.headers,body,json:()=>JSON.parse(body)});}});
  });
  const input={...profile,report:'horoscope-2027',language:'en',birth:{...profile.birth,timeZone:'Asia/Kolkata'}};
  const started=await call('/api/birth-reports',input);
  assert.equal(started.status,200,String(started.body));
  const purchase='/api/birth-reports/purchases/'+started.json().purchaseId;
  assert.equal(started.json().amount,49900);
  assert.equal(pdfCalls,0);
  const signature=createHmac('sha256',config.secret).update('order_annualFixture|pay_annualFixture').digest('hex');
  const callback={razorpay_order_id:'order_annualFixture',razorpay_payment_id:'pay_annualFixture',razorpay_signature:signature};
  assert.equal((await call(purchase,callback)).status,202);
  assert.equal(pdfCalls,0);
  captured=true;
  assert.equal((await call(purchase,callback)).status,202);
  let status;
  for(let i=0;i<100;i++){
    await delay(25);
    status=(await call(purchase)).json();
    if(status.status==='ready')break;
  }
  assert.equal(status.status,'ready',JSON.stringify(status));
  assert.equal(pdfCalls,1);
  for(const platform of ['AstrovaishAndroid/38','AstrovaishIOS/6']){
    const agent={'user-agent':platform};
    const reports=(await call('/api/birth-reports/library',undefined,agent)).json().reports;
    const report=reports.find(report=>report.id===status.id);
    assert(report);
    const pdf=await call('/api/birth-reports/'+report.id+'/download',undefined,agent);
    assert.equal(pdf.status,200);
    const pages=await readPages(pdf.body);
    assert(pages.length>=18);
    assert(pages[1].some(row=>row.text.includes('your year at a glance')));
    assert(pages[2].some(row=>row.text.includes('Contents')));
    assert(pages.flat().some(row=>row.text.includes('North Indian layout')));
    assert(pages.flat().some(row=>row.text.includes('Your progress depends')));
    assert(!pages.flat().some(row=>/Sade Sati|Kalsarpa Dosha|Manglik Analysis/.test(row.text)));
    const timing=pages.at(-1).map(row=>row.text).join(' ');
    assert(timing.includes('Navagraha'));
    assert(timing.includes('Brihaspateeshwar'));
    assert(!timing.includes('Alangudi'));
    assert(!timing.includes('traditional focus'));
  }
  assert.equal(pdfCalls,1);
});
