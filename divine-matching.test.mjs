import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { createHmac } from 'node:crypto';
import { Readable } from 'node:stream';
import { setTimeout as delay } from 'node:timers/promises';
import PDFKit from 'pdfkit';
import { PDFDocument, PDFRawStream, PDFString, decodePDFRawStream } from 'pdf-lib';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { poruthamFactors } from './porutham-report-copy.mjs';
import { regionalBasicChart, regionalBasicReportCopy } from './basic-report-regional-copy.mjs';
import { regionalTimingCopy } from './basic-horoscope-regional-chart-copy.mjs';
import { regionalMatchingCopy } from './regional-matching-copy.mjs';
import { createSession, registerUser, loadPrices, savePrice } from './auth.mjs';
import { readPages } from './divine-life-report.mjs';
import { divineMatchingConfigured, readMatchingPdf } from './divine-matching.mjs';
import { createIllustratedReport } from './illustrated-reports.mjs';
import { createServer } from './server.mjs';

const env = {DIVINEAPI_API_KEY:'fixture-key',DIVINEAPI_ACCESS_TOKEN:'fixture-token',DIVINEAPI_COMPANY_MOBILE:'0000000000',SARVAM_API_KEY:'fixture-translate'};
const birth = {day:15,month:11,year:1994,hour:16,min:27,place:'Madurai, Tamil Nadu, India',lat:9.9252,lon:78.1198,tzone:5.5};
const profile = {name:'Meenakshi Sample',gender:'female',birth,chartLayout:'south',partner:{
  name:'Karthik Sample',gender:'male',birth:{...birth,day:11,month:6,year:1991,hour:9,min:44,place:'Chennai, Tamil Nadu, India',lat:13.0827,lon:80.2707}
}};
const reportUrl = 'https://reports.divinestore.net/generate/123-55';
const storedPdf = 'https://divine-report-pdf.s3.amazonaws.com/123-55.pdf';

async function fixturePdf({omit}={}) {
  const doc = new PDFKit({size:'A4'});
  const parts=[];
  const finished=new Promise(resolve=>doc.once('end',()=>resolve(Buffer.concat(parts))));
  doc.on('data',part=>parts.push(part));
  const title = text=>doc.fontSize(15).text(text,45,45);
  title('Report cover');
  doc.addPage(); title('Produced by Astrovaish');
  for (const [name,sign] of [['Karthik Sample','Taurus'],['Meenakshi Sample','Pisces']]) {
    doc.addPage(); title('Planetary Positions');
    doc.fontSize(10).text(`${name} Planetary Positions`,45,90);
    ['Ascendant','Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Rahu','Ketu'].forEach((planet,index)=>{
      [planet,'--',sign,'9:17:25','Venus','Purva Ashada','Jupiter','7'].forEach((value,cell)=>{
        doc.text(value,[29,95,120,189,249,317,403,533][cell],130+20*index,{lineBreak:false});
      });
    });
  }
  doc.addPage(); title('Horoscope Charts');
  doc.text('Provider fixed-layout charts',45,150);
  doc.addPage(); title('Dashakoot');
  const table = [
    ['Attributes','Karthik Sample','Meenakshi Sample','Result','Received','Total'],
    ['Dina','Krittika','Revati','Good','3','3'],['Gana','Rakshasa','Dev','Not Satisfactory','0','4'],
    ['Yoni','Mesha','Gaja','Good','3','4'],['Rashi','Taurus','Pisces','Good','7','7'],
    ['Rajju','Nabhi','Pada','Good','5','5'],['Rasyadhipati','Venus','Jupiter','Not Satisfactory','0.5','5'],
    ['Vedha','Purva Ashada','Uttara Bhadrapada','Good','2','2'],['Vashya','Taurus','Pisces','Not Satisfactory','0','2'],
    ['Mahendra','Krittika','Revati','Good','2','2'],['Streedargha','Krittika','Revati','Not Satisfactory','0','2'],
    ['Total','','','','22.5','36']
  ];
  table.filter(([name])=>name!==omit).forEach((row,index)=>row.forEach((value,cell)=>{
    if (value) doc.fontSize(10).text(value,[25,105,232,370,470,535][cell],90+index*30,{lineBreak:false});
  }));
  doc.addPage(); title('Manglik Analysis');
  doc.text('Yes',148,242,{lineBreak:false}); doc.text('No',425,242,{lineBreak:false});
  doc.addPage(); title('Supporting report');
  doc.text('This is the supplementary provider report.',45,150);
  doc.end();
  return finished;
}

function provider(pdf,calls) {
  return async (url,options={})=>{
    calls.push([url,options.method]);
    if (url==='https://api.sarvam.ai/translate') {
      const {input,target_language_code}=JSON.parse(options.body);
      const native={
        'ta-IN':'கூடுதல் ஜோதிட விளக்கம். இருவரின் எதிர்பார்ப்புகளையும் குடும்பப் பொறுப்புகளையும் அமைதியாகப் பேசுங்கள். உறவுகளில் புரிதலும் மரியாதையும் முக்கியம். முழு ஜாதகத்துடன் இந்தப் பொருத்தத்தைச் சேர்த்துப் பார்க்கலாம். ',
        'hi-IN':'अतिरिक्त ज्योतिष विवरण। दोनों की अपेक्षाओं और साझा जिम्मेदारियों पर शांत ढंग से बात करें। रिश्ते में समझ और सम्मान जरूरी हैं। इस मिलान को पूरी कुंडली के साथ पढ़ें। ',
        'ml-IN':'കൂടുതൽ ജ്യോതിഷ വിശദീകരണം. ഇരുവരുടെയും പ്രതീക്ഷകളും കുടുംബച്ചുമതലകളും ശാന്തമായി സംസാരിക്കുക. ബന്ധത്തിൽ പരസ്പര ബഹുമാനവും ധാരണയും പ്രധാനമാണ്. ഈ ഫലം മുഴുവൻ ജാതകത്തോടൊപ്പം വായിക്കാം. ',
        'te-IN':'అదనపు జ్యోతిష వివరణ. ఇద్దరి అంచనాలు, కుటుంబ బాధ్యతల గురించి ప్రశాంతంగా మాట్లాడండి. సంబంధంలో అవగాహన, గౌరవం ముఖ్యం. ఈ ఫలితాన్ని పూర్తి చక్రంతో పాటు పరిశీలించండి. '
      }[target_language_code];
      assert(native);assert.doesNotMatch(input,/Meenakshi Sample|Karthik Sample/);
      const translated=input.split(/\n\|\|\n/u).map(part=>{
        let text=native;while(text.length<part.length*.65)text+=native;
        return text+' '+(part.match(/\d+/g)??[]).join(' ');
      }).join('\n||\n');
      return Response.json({translated_text:translated});
    }
    if (url===reportUrl) return new Response(null,{status:302,headers:{Location:storedPdf}});
    if (url===storedPdf) {
      assert.equal(options.headers,undefined);
      return new Response(pdf,{headers:{'Content-Type':'application/pdf'}});
    }
    assert.equal(url,'https://pdf.divineapi.com/indian-api/v2/match-making');
    assert.equal(options.method,'POST');
    assert.equal(options.headers.Authorization,'Bearer fixture-token');
    assert.equal(options.body.get('api_key'),'fixture-key');
    assert.equal(options.body.get('lan'),'en');
    assert.equal(options.body.get('company_name'),'Astrovaish');
    assert.equal(options.body.get('p1_gender'),'male');
    assert.equal(options.body.get('p2_gender'),'female');
    assert.equal(options.body.get('p2_tzone'),'5.5');
    return Response.json({status:'success',data:{download_url:reportUrl}});
  };
}

const baseLetters = text=>text.normalize('NFD').replace(/[\p{Mark}\s]+/gu,'');
const letterSignature = text=>[...baseLetters(text)].sort().join('');
const textOf = page=>page.map(row=>row.text).join(' ');

test('matching reads all ten scores and preserves multiword chart values', async ()=>{
  assert.equal(divineMatchingConfigured(env),true);
  assert.equal(divineMatchingConfigured({...env,DIVINEAPI_COMPANY_MOBILE:''}),false);
  const pages=await readPages(await fixturePdf(),undefined,{includePositions:true});
  const matching=readMatchingPdf(pages,profile);
  assert.equal(matching.factors.length,10);
  assert.deepEqual(matching.factors.find(row=>row.id==='vedha').values,['Purva Ashada','Uttara Bhadrapada']);
  assert.deepEqual(matching.overall,{obtained:22.5,maximum:36});
  assert.deepEqual(matching.manglik,[true,false]);
  assert.deepEqual(matching.charts.map(chart=>chart.ascendant),['Taurus','Pisces']);
  const incomplete=await readPages(await fixturePdf({omit:'Rajju'}),undefined,{includePositions:true});
  assert.throws(()=>readMatchingPdf(incomplete,profile),/complete Kundli Matching PDF/);
});

test('report uses the booked PDF once and renders the result and supporting pages in the Astrovaish edition',async ()=>{
  const calls=[];
  const fetchImpl=provider(await fixturePdf(),calls);
  for (const [language,layout,example] of [
    ['en','north','Moon-sign rulers give limited support'],
    ['ta','south','கிரக நட்பு விதிப்படி'],
    ['hi','north','ग्रह मैत्री के इस मानक'],
    ['ml','north','കൂടുതൽ ജ്യോതിഷ വിശദീകരണം.'],
    ['te','south','అదనపు జ్యోతిష వివరణ.']
  ]) {
    const report=await createIllustratedReport('matching',{...profile,chartLayout:layout},language,{env,fetchImpl});
    if (process.env.MATCHING_SAMPLE_DIR) await writeFile(`${process.env.MATCHING_SAMPLE_DIR}/${language}.pdf`,report.pdf);
    const pages=await readPages(report.pdf);
    assert.ok(textOf(pages[0]).includes('Astrovaish'));
    const rendered=pages.map(textOf);
    assert.ok(rendered.some(text=>text.includes('22.5 / 36')));
    const regional = regionalMatchingCopy[language];
    if (regional) {
      const source = await PDFDocument.load(report.pdf);
      const marked = source.getPages().flatMap(page=>page.node.normalizedEntries().Contents.asArray().map(ref=>source.context.lookup(ref))
        .filter(stream=>stream instanceof PDFRawStream)
        .flatMap(stream=>Array.from(Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1')
          .matchAll(/\/ActualText\s+\(((?:\\.|[^\\)])*)\)/gs),([,value])=>PDFString.of(value).decodeText())));
      assert.ok(marked.some(text=>/[\p{Script=Malayalam}\p{Script=Telugu}]/u.test(text)));
      assert.equal(marked.filter(text=>text===regional.result).length,10);
      assert.ok(marked.some(text=>text.includes(example)));
      assert.ok(rendered.some(text=>text.includes('9:17:25')));
      assert.ok(!rendered.some(text=>text.includes('Supporting report')));
      continue;
    }
    assert.ok(rendered.some(text=>baseLetters(text).includes(baseLetters(example))),language);
    const resultLabel={en:'What your result means',ta:'உங்கள் முடிவின் விளக்கம்',hi:'आपके परिणाम का अर्थ'}[language];
    assert.equal(pages.flat().filter(row=>letterSignature(row.text)===letterSignature(resultLabel)).length,10,language);
    if(language==='ta') {
      assert.ok(rendered.some(text=>baseLetters(text).includes(baseLetters('கூடுதல் ஜோதிட விளக்கம்'))));
      assert.ok(rendered.some(text=>baseLetters(text).includes(baseLetters('கூடுதல் ஜோதிட விளக்கம்'))));
      assert.ok(!rendered.some(text=>text.includes('Supporting report')||text.includes('Planetary Positions')));
      assert.ok(rendered.some(text=>text.includes('9:17:25')));
    } else if(language==='en')assert.ok(rendered.some(text=>text.includes('Supporting report')));
    else assert.ok(!rendered.some(text=>text.includes('Supporting report')));
    assert.ok(!rendered.some(text=>text.includes('Provider fixed-layout charts')));
    if (language==='en') {
      assert.ok(textOf(pages[1]).includes('North Indian layout'));
      assert.equal((textOf(pages[0]).match(/Moon sign/g)??[]).length,2,'both people’s birth identities stay on the cover');
    }
  }
  assert.equal(calls.filter(([url])=>url.endsWith('/match-making')).length,5);
});

test('Detailed Kundli Matching requires payment for customers and stays available for admin generation',async t=>{
  const adminPassword='matching-test-admin';
  const settings={...env,ASTROVAISH_KUNDLI_ADMIN_PASSWORD:adminPassword,REPORT_PRICE_MATCHING:'0'};
  for (const [key,value] of Object.entries(settings)) {
    const before=process.env[key];
    t.after(()=>{if(before===undefined) delete process.env[key]; else process.env[key]=before;});
    process.env[key]=value;
  }
  const calls=[];
  t.mock.method(globalThis,'fetch',provider(await fixturePdf(),calls));
  const user=await registerUser({name:'Matching Tester',email:'matching-report@example.com',password:'matching-example-password'});
  const session=await createSession(user.id);
  const account={cookie:`astrovaish_session=${session.token}`};
  const admin={authorization:`Basic ${Buffer.from('astrovaish-admin:'+adminPassword).toString('base64')}`};
  const input={...profile,report:'matching',birth:{...profile.birth,timeZone:'Asia/Kolkata'},
    partner:{...profile.partner,birth:{...profile.partner.birth,timeZone:'Asia/Kolkata'}}};
  const server=createServer();
  const call=(url,headers,input)=>new Promise(resolve=>{
    const req=Object.assign(Readable.from(input?[JSON.stringify(input)]:[]),{
      url,method:input?'POST':'GET',headers:{'content-type':'application/json',...headers}
    });
    server.emit('request',req,{
      writeHead(status,headers) {this.status=status; this.headers=headers;},
      end(body) {resolve({status:this.status,headers:this.headers,body});}
    });
  });
  const catalog = JSON.parse((await call('/api/report-catalog',account)).body);
  assert.equal(catalog.matching.requiresPayment,true);
  assert.equal(catalog.matching.amount,null);
  const customer = await call('/api/birth-reports',account,{...input,language:'en'});
  assert.equal(customer.status,402);
  assert.equal(calls.length,0);
  for (const language of ['en','ta']) {
    const [path,headers] = ['/admin/kundli/jobs',admin];
    const started=await call(path,headers,{...input,language});
    assert.equal(started.status,202,String(started.body));
    const jobPath=`${path}/${JSON.parse(started.body).id}`;
    let job=JSON.parse((await call(jobPath,headers)).body);
    for (let attempt=0; attempt<150 && job.status==='running'; attempt++) {
      await delay(55);
      job=JSON.parse((await call(jobPath,headers)).body);
    }
    assert.equal(job.status,'ready',JSON.stringify(job));
    const download=await call(jobPath+'/download',headers);
    assert.equal(download.status,200);
    assert.equal(download.headers['Content-Disposition'],'attachment; filename="meenakshi-sample-astrovaish-kundli-matching.pdf"');
  }
  assert.equal(calls.filter(([url])=>url.endsWith('/match-making')).length,1);
  delete process.env.SARVAM_API_KEY;
  delete process.env.DIVINEAPI_API_KEY;
  assert.equal(JSON.parse((await call('/api/report-catalog',account)).body).matching.available,false);
  assert.equal((await call('/api/birth-reports',account,{...input,language:'hi'})).status,402);
});

test('free reports and paid matching use separate calculations, and verified capture saves the exact paid report',async t=>{
  const settings = {...env,REPORT_PRICE_MATCHING:'499',ASTROLOGY_ACCESS_TOKEN:'basic-fixture',
    PROKERALA_CLIENT_ID:'basic-chart',PROKERALA_CLIENT_SECRET:'basic-chart-secret',
    DIVINEAPI_VEDIC_API_KEY:'vedic-key-fixture',DIVINEAPI_VEDIC_ACCESS_TOKEN:'vedic-token-fixture'};
  for (const [key,value] of Object.entries(settings)) {
    const before=process.env[key];
    t.after(()=>{if(before===undefined) delete process.env[key]; else process.env[key]=before;});
    process.env[key]=value;
  }
  const priorPrices = await loadPrices();
  const testPrices = {'vedic-life':{regularPaise:79900,offerPaise:49900},matching:{regularPaise:69900,offerPaise:49900}};
  for (const [item,price] of Object.entries(testPrices)) {
    await savePrice(item,price);
    t.after(()=>savePrice(item,priorPrices[item] ?? {regularPaise:0,offerPaise:null}));
  }
  const config={keyId:'rzp_live_fixture',secret:'live-fixture-secret',webhookSecret:'live-fixture-webhook'};
  const calls=[];
  const divine=provider(await fixturePdf(),calls);
  const planets=['Ascendant','Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Rahu','Ketu'];
  let order;
  let captured=false;
  let transitAvailable=true;
  let incompleteDivisionalData=false;
  let firstHooks;
  const solarSigns=['Capricorn','Aquarius','Pisces','Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius'];
  t.mock.method(globalThis,'fetch', (target,options={})=>{
    const url=String(target);
    if (url==='https://json.astrologyapi.com/v1/match_dashakoot_points') {
      const fields=JSON.parse(options.body);
      assert.equal(fields.m_day,11);
      assert.equal(fields.f_day,15);
      assert.equal(fields.m_tzone,5.5);
      assert.equal(fields.f_tzone,5.5);
      const scores={dina:[3,3],gan:[2,4],yoni:[2,4],rashi:[1,7],rasyadhipati:[5,5],
        rajju:[5,5],vedha:[2,2],vashya:[0.5,2],mahendra:[1,2],streeDeergha:[1,2],total:[22.5,36]};
      return Response.json(Object.fromEntries(Object.entries(scores).map(([key,[received,total]])=>
        [key,{total_points:String(total),received_points:String(received)}])));
    }
    if (url==='https://astroapi-3.divineapi.com/indian-api/v2/grah-gochar/sun') {
      if (!transitAvailable) return Response.json({success:0},{status:503});
      assert.equal(options.body.get('api_key'),'vedic-key-fixture');
      const year=options.body.get('year');
      const month=Number(options.body.get('month'));
      const signNo=(month+8)%12+1;
      const datetime=year+'-'+String(month).padStart(2,'0')+'-15 09:25:00';
      return Response.json({success:1,data:{transit:[{sign_no:signNo,sign:solarSigns[month-1],datetime}]}});
    }
    if (url==='https://astroapi-3.divineapi.com/indian-api/v1/kundli-transit/moon') {
      assert.equal(options.body.get('transit_day'),'15');
      assert.equal(options.body.get('transit_hour'),'10');
      const month=Number(options.body.get('transit_month'));
      const sunHouse=(month+6)%12+1;
      return Response.json({success:1,data:{table_data:[
        {name:'Sun',sign:solarSigns[month-1],house:sunHouse},{name:'Jupiter',sign:'Leo',house:3}
      ]}});
    }
    if (url==='https://astroapi-3.divineapi.com/indian-api/v1/bhava-analysis') {
      const language = options.body.get('lan');
      assert.ok(['tm','en'].includes(language));
      assert.equal(options.body.get('api_key'),'vedic-key-fixture');
      assert.equal(options.headers.Authorization,'Bearer vedic-token-fixture');
      const placements = options.body.get('full_name')==='Timing Unavailable' ? {2:3,4:4,10:6} : {2:7};
      return Response.json({success:1,data:{houses:Array.from({length:12},(_,index)=>({
        house_no:index+1,sign_no:index+1,
        lord:language==='en' ? (index===0 ? 'Mars' : 'Saturn') : (index===0 ? 'செவ்வாய்' : 'சனி'),
        lord_position:{lord_in_house:placements[index+1] ?? 11,
          content:{summary:language==='en' ? 'Test house summary.' : 'சோதனைப் பாவப் பலன்.'}}
      }))}});
    }
    if (url==='https://api.prokerala.com/token') return Response.json({access_token:'chart-token'});
    if (url.startsWith('https://api.prokerala.com/v2/astrology/planet-position?')) {
      const offset = new URL(url).searchParams.get('coordinates').startsWith('13.0827,') ? 1 : 0;
      return Response.json({status:'ok',data:{planet_position:planets.map((name,index)=>({
        name,rasi:{id:(index+offset)%12},
        longitude:incompleteDivisionalData && name==='Venus' ? null : (index+offset)*30+3
      }))}});
    }
    if (url==='https://api.razorpay.com/v1/orders') {
      order={...JSON.parse(options.body),id:'order_fixtureLive'};
      return Response.json(order);
    }
    if (url.startsWith('https://api.razorpay.com/v1/orders?receipt=')) return Response.json({items:[]});
    if (url.endsWith('/order_fixtureLive/payments')) return Response.json({items:[]});
    if (url.endsWith('/payments/pay_fixtureLive')) return Response.json(payment());
    return divine(url,options);
  });
  const payment=()=>({id:'pay_fixtureLive',order_id:'order_fixtureLive',currency:'INR',amount:49900,
    status:captured?'captured':'authorized',captured});
  const buyer=await registerUser({name:'Tier tests',email:'tier-reports@example.com',password:'tier-checkout-password'});
  const session=await createSession(buyer.id);
  const account={cookie:`astrovaish_session=${session.token}`};
  const server=createServer({liveConfig:()=>config});
  const call=(url,{body,headers=account}={})=>new Promise(resolve=>{
    const req=Object.assign(Readable.from(body?[JSON.stringify(body)]:[]),{
      url,method:body?'POST':'GET',headers:{'content-type':'application/json',...headers}
    });
    server.emit('request',req,{
      writeHead(status,headers) {this.status=status; this.headers=headers;},
      end(body) {resolve({status:this.status,headers:this.headers,body,json:()=>JSON.parse(body)});}
    });
  });
  const input={...profile,language:'ta',birth:{...profile.birth,timeZone:'Asia/Kolkata'},
    partner:{...profile.partner,birth:{...profile.partner.birth,timeZone:'Asia/Kolkata'}}};
  const reportPath='/api/birth-reports';
  const ready=async path=>{
    let response;
    for(let attempt=0;attempt<150;attempt++) {
      response=await call(path);
      if (response.json().status==='ready') return response.json();
      await delay(30);
    }
    assert.fail(String(response.body));
  };
  const publicPrices=(await call('/api/report-catalog?public=1')).json();
  assert.equal(publicPrices.matching.label,'₹499.00');
  assert.equal(publicPrices.matching.liveCheckout,undefined);
  assert.equal(publicPrices['basic-horoscope'].label,'Free');
  assert.equal(publicPrices['basic-matching'].label,'Free');
  for (const type of ['basic-horoscope','basic-matching','vedic-life','matching','wealth','marriage','doshas-remedies']) {
    assert.deepEqual(publicPrices[type].languages,['en','ta','hi','ml','te']);
  }
  const unsupported = await call(reportPath,{body:{...input,report:'wealth',language:'kn'}});
  assert.equal(unsupported.status,400);
  const native={...account,'user-agent':'Browser AstrovaishAndroid/44'};
  const androidPrices=(await call('/api/report-catalog',{headers:native})).json();
  assert.equal(androidPrices.matching.liveCheckout,undefined);
  assert.equal(androidPrices.matching.websiteCheckoutOnly,true);
  assert.equal(androidPrices['basic-matching'].websiteCheckoutOnly,undefined);
  const browserPrices=(await call('/api/report-catalog')).json();
  assert.equal(browserPrices.matching.liveCheckout,true);
  assert.equal(browserPrices.matching.websiteCheckoutOnly,undefined);
  assert.equal((await call(reportPath,{headers:native,body:{...input,report:'matching'}})).status,402);

  for (const [report,language,expected,pageCount,target] of [
    ['basic-horoscope','ta',['சந்திர ராசி','மற்றவர்கள் தவறவிடும் நுணுக்கம்','தனித்தனிப் பணிகள்','பணத்தைப் பகிரும் போது நியாயம்','குடும்ப நெருக்கம் வீட்டுக்குள்','ஜாதகத்தில் இதன் காரணம்','உங்கள் அடுத்த முக்கிய காலம்','ஹோரா (D2)','நவாம்சம் (D9)'],7,'vedic-life'],
    ...['en','ta','hi'].map(language=>[
      'basic-matching',language,['22.5 / 36',...Object.values(poruthamFactors).map(factor=>factor[language][0])],4,'matching'
    ])
  ]) {
    const started=await call(reportPath,{body:{...input,language,report}});
    assert.equal(started.status,202,String(started.body));
    const path=reportPath+'/'+started.json().id;
    await ready(path);
    if (report==='basic-horoscope') {
      const response=await call(path+'/summary');
      assert.equal(response.status,200);
      assert.equal(response.headers['Cache-Control'],'no-store');
      const {findings,summary,upgrade}=response.json();
      assert.deepEqual(findings.sections.map(({topic})=>topic),['personality','work','money','family']);
      assert.deepEqual(findings.sections.slice(1).map(({basis})=>Number(basis.split("-")[0])),[10,2,4]);
      assert.equal(new Set(findings.sections.map(({reading})=>reading)).size,4);
      assert.match(findings.sections[0].basis,/மேஷம்.*செவ்வாய்/);
      assert.match(findings.sections[0].unlockQuestion,/எதிர்ப்பைத் தூண்டுகிறது/);
      assert.match(findings.sections[2].basis,/7-ஆம் பாவத்தில்/);
      assert.ok(summary.includes(findings.sections[0].reading));
      assert.ok(findings.question);
      firstHooks=findings.sections.slice(1).map(({unlockQuestion,unlockLabel})=>{
        assert.ok(unlockQuestion && unlockLabel);
        return unlockQuestion;
      });
      assert.equal(new Set(firstHooks).size,3);
      assert.match(findings.timing.basis,/குரு/);
      assert.ok(Date.parse(findings.timing.startsAt)>=Date.now());
      assert.ok(Date.parse(findings.timing.endsAt)>Date.parse(findings.timing.startsAt));
      assert.ok(summary.includes(findings.timing.dates));
      assert.equal(upgrade.label,'₹499.00');
      assert.equal(upgrade.originalLabel,undefined);
      assert.equal((await call(path+'/summary',{body:{}})).json().summary,summary);
      assert.equal((await call(path+'/summary',{headers:{}})).status,401);
    }
    const pdf=await call(path+'/download');
    if (target==='matching' && process.env.MATCHING_SAMPLE_DIR) {
      await writeFile(`${process.env.MATCHING_SAMPLE_DIR}/free-${language}.pdf`,pdf.body);
    }
    const pages=await readPages(pdf.body);
    const appearsOn = (page,text)=>{
      if (baseLetters(page).includes(baseLetters(text))) return true;
      // PDF text extraction can reorder the glyphs of Devanagari conjuncts.
      const words = new Set(page.split(/\s+/).map(letterSignature));
      return language==='hi' && text.split(/\s+/).every(word=>words.has(letterSignature(word)));
    };
    const upgradePage = pages.length;
    const buttonText = textOf(pages[upgradePage-1]);
    if (language==='ta') assert.ok(!baseLetters(buttonText).includes(baseLetters('பொருந்தலாம்')));
    assert.match(buttonText,/₹499\.00/);
    assert.ok(buttonText.includes(target==='vedic-life' ? '₹799.00' : '₹699.00'));
    assert.equal(pages.length,pageCount);
    for (const text of expected) {
      assert.ok(appearsOn(pages.map(textOf).join(' '),text),text);
    }
    const document = await getDocument({data:new Uint8Array(pdf.body),verbosity:0}).promise;
    try {
      for (const index of Array.from({length:pageCount},(_,position)=>position+1)) {
        const page = await document.getPage(index);
        assert.ok((await page.getOperatorList()).fnArray.includes(OPS.paintImageXObject),'The report page should show the Deepam badge.');
      }
      const links = (await (await document.getPage(upgradePage)).getAnnotations()).filter(annotation=>annotation.subtype==='Link');
      assert.deepEqual(links.map(link=>link.url),Array(target==='vedic-life' ? 2 : 1)
        .fill('https://astrovaish.com/reports?report='+target));
      if (target==='matching') {
        const [cover,mantra,details,results] = pages.map(textOf);
        assert.ok((await (await document.getPage(1)).getOperatorList()).fnArray.filter(op=>op===OPS.paintImageXObject).length>=2);
        assert.ok(!appearsOn(cover,'22.5 / 36'));
        assert.ok(mantra.includes('10.85.47'));
        const detailLabels = {
          en:['Ascendant','Moon sign','Birth star','Pada'],
          ta:['லக்னம்','சந்திர ராசி','பிறப்பு நட்சத்திரம்','பாதம்'],
          hi:['लग्न','चंद्र राशि','जन्म नक्षत्र','चरण']
        };
        for (const label of ['Karthik Sample','Meenakshi Sample','Chennai','Madurai',...detailLabels[language]]) {
          assert.ok(appearsOn(details,label),label);
        }
        if (language==='en') {
          assert.match(details,/Ascendant Taurus Aries/);
          assert.match(details,/Moon sign Cancer Gemini/);
          assert.match(details,/Birth star Punarvasu Mrigashira/);
        }
        for (const label of expected) assert.ok(appearsOn(results,label),label);
      }
      if (target==='vedic-life') {
        const pairedChartPage = await document.getPage(5);
        const chartItems = (await pairedChartPage.getTextContent()).items;
        const horaTitle = chartItems.find(item=>item.str.includes('D2'));
        const navamsaTitle = chartItems.find(item=>item.str.includes('D9'));
        assert.ok(horaTitle && navamsaTitle);
        assert.equal(horaTitle.transform[5],navamsaTitle.transform[5]);
        assert.ok(horaTitle.transform[4]<navamsaTitle.transform[4]);
        const pairedText = baseLetters(textOf(pages[4]));
        assert.ok(pairedText.includes(baseLetters('ஹோரா லக்னம் சிம்மம்')));
        assert.ok(pairedText.includes(baseLetters('நவாம்ச லக்னத்திலிருந்து')));
        assert.ok(pairedText.includes(baseLetters('1-ஆம் பாவமான மேஷம்')));
        const mantra = baseLetters(textOf(pages[1]));
        for (const line of ['விநாயகர் துதி','வக்ரதுண்ட மஹாகாய','நிர்விக்னம் குரு மே தேவ']) {
          assert.ok(mantra.includes(baseLetters(line)),line);
        }
        const overview = baseLetters(textOf(pages[2]));
        for (const heading of ['பிறந்த நொடி சொல்லும் உங்கள் கதை','சந்திர ராசி','கிரக நிலைகள்']) {
          assert.ok(overview.includes(baseLetters(heading)),heading);
        }
        assert.ok(!baseLetters(textOf(pages[0])).includes(baseLetters('மேலும் அறியுங்கள்')));
        assert.ok(baseLetters(textOf(pages[3])).includes(baseLetters('வேதப் பிறப்பு ஜாதகம்')));
        assert.ok(baseLetters(textOf(pages[5])).includes(baseLetters('மேலும் அறியுங்கள்')));
        assert.ok(baseLetters(textOf(pages[5])).includes(baseLetters('பணத்தைப் பகிரும் போது நியாயம்')));
        const closing = baseLetters(textOf(pages.at(-1)));
        const familyStart = closing.indexOf(baseLetters('குடும்ப நெருக்கம் வீட்டுக்குள்'));
        assert.ok(familyStart>=0 && closing.indexOf(baseLetters('உங்கள் அடுத்த முக்கிய காலம்'))>familyStart);
        const readingPages = [await document.getPage(6),await document.getPage(7)];
        let count=0;
        for (const readingPage of readingPages) {
          const sizes=(await readingPage.getTextContent()).items.filter(item=>item.str.trim())
            .map(item=>Math.round(Math.hypot(item.transform[2],item.transform[3])));
          assert.deepEqual([...new Set(sizes)].sort((a,b)=>a-b),[11,14,21]);
          count+=(await readingPage.getAnnotations()).filter(link=>link.url==='https://astrovaish.com/reports?report=vedic-life').length;
        }
        assert.equal(count,5);
        const mainText=baseLetters(pages.slice(5,7).map(textOf).join(' '));
        for (const question of firstHooks) assert.ok(mainText.includes(baseLetters(question)),question);
      }
    } finally {
      await document.destroy();
    }
  }
  for (const [language,script] of [['ml',/\p{Script=Malayalam}/u],['te',/\p{Script=Telugu}/u]]) {
    const chart = regionalBasicChart[language];
    const copy = regionalBasicReportCopy[language];
    const layout = language==='ml' ? 'north' : 'south';
    const labelsOn = (page,expected) => {
      const words = new Set(page.split(/\s+/).map(letterSignature));
      for (const label of expected) {
        assert.ok(baseLetters(page).includes(baseLetters(label)) ||
          label.split(/\s+/).every(word=>words.has(letterSignature(word))),label);
      }
    };
    for (const [report,target] of [['basic-horoscope','vedic-life'],['basic-matching','matching']]) {
      const started = await call(reportPath,{body:{...input,report,language,chartLayout:layout}});
      assert.equal(started.status,202,String(started.body));
      const path = reportPath+'/'+started.json().id;
      await ready(path);
      const download = await call(path+'/download');
      assert.equal(download.status,200);
      const pages = (await readPages(download.body)).map(textOf);
      labelsOn(pages[2],[chart.chart[3],chart.chart[4],chart.star]);
      assert.match(pages.at(-1),/₹499\.00/);
      const document = await PDFDocument.load(download.body);
      const markedStrings = page => document.getPage(page).node.normalizedEntries().Contents.asArray()
        .map(ref=>document.context.lookup(ref))
        .filter(stream=>stream instanceof PDFRawStream)
        .flatMap(stream=>Array.from(Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1')
          .matchAll(/\/ActualText\s+\(((?:\\.|[^\\)])*)\)/gs),([,value])=>PDFString.of(value).decodeText()));
      const pdf = await getDocument({data:new Uint8Array(download.body),verbosity:0}).promise;
      try {
        const links = await (await pdf.getPage(pages.length)).getAnnotations();
        assert.ok(links.some(link=>link.url==='https://astrovaish.com/reports?report='+target));
      } finally {
        await pdf.destroy();
      }
      if (report==='basic-horoscope') {
        assert.equal(pages.length,7);
        labelsOn(pages[4],[chart.divisions[2],chart.divisions[9],chart.chart[layout==='north'?2:1]]);
        assert.ok(markedStrings(6).includes(regionalTimingCopy[language].label));
        const {findings} = (await call(path+'/summary')).json();
        assert.equal(new Set(findings.sections.map(section=>section.reading)).size,4);
        for (const [index,section] of findings.sections.entries()) {
          assert.match(section.reading,script);
          assert.ok(section.basis.includes(index===0 ? chart.terms.Mars : chart.terms.Saturn));
          assert.match(section.unlockQuestion,script);
        }
      } else {
        assert.equal(pages.length,4);
        assert.ok(pages[1].includes('10.85.47'));
        labelsOn(pages[2],['Meenakshi Sample','Karthik Sample']);
        labelsOn(pages[3],['22.5 / 36']);
        for (const label of Object.values(copy.factors)) assert.ok(markedStrings(3).includes(label),label);
      }
    }
  }
  transitAvailable=false;
  incompleteDivisionalData=true;
  const fallback = await call(reportPath,{body:{...input,report:'basic-horoscope',name:'Timing Unavailable'}});
  assert.equal(fallback.status,202);
  const fallbackPath = reportPath+'/'+fallback.json().id;
  await ready(fallbackPath);
  const fallbackPdf = await call(fallbackPath+'/download');
  assert.equal(fallbackPdf.status,200);
  assert.ok(!(await readPages(fallbackPdf.body)).some(page=>textOf(page).includes('(D2)')));
  const fallbackFindings=(await call(fallbackPath+'/summary')).json().findings;
  assert.equal(fallbackFindings.timing,undefined);
  for (const [index,section] of fallbackFindings.sections.slice(1).entries()) {
    assert.notEqual(section.unlockQuestion,firstHooks[index]);
  }
  assert.equal(calls.length,0);
  const previousFree = await call(reportPath,{body:{...input,report:'basic-matching',language:'en'}});
  await savePrice('matching',{regularPaise:59900,offerPaise:null});
  const repriced = await call(reportPath,{body:{...input,report:'basic-matching',language:'en'}});
  assert.notEqual(repriced.json().id,previousFree.json().id);
  await ready(reportPath+'/'+repriced.json().id);
  const repricedPDF = await call(reportPath+'/'+repriced.json().id+'/download');
  const repricedText = textOf((await readPages(repricedPDF.body))[3]);
  assert.match(repricedText,/₹599\.00/);
  assert.doesNotMatch(repricedText,/₹499\.00|₹699\.00/);
  await savePrice('matching',testPrices.matching);
  const paidInput={...input,language:'en',report:'matching',amount:1};
  const result=await call(reportPath,{body:paidInput});
  assert.equal(result.status,200,String(result.body));
  const {purchaseId}=result.json();
  const purchasePath=reportPath+'/purchases/'+purchaseId;
  const paidReportPath=reportPath+'/'+purchaseId;
  assert.equal(order.amount,49900);
  assert.equal((await call(paidReportPath+'/download')).status,404);
  const signature=createHmac('sha256',config.secret).update('order_fixtureLive|pay_fixtureLive').digest('hex');
  const body={razorpay_order_id:'order_fixtureLive',razorpay_payment_id:'pay_fixtureLive',razorpay_signature:signature};
  assert.equal((await call(purchasePath,{body})).json().status,'payment_pending');
  assert.equal(calls.length,0);
  captured=true;
  const event={event:'payment.captured',payload:{payment:{entity:payment()}}};
  const webhookSignature=createHmac('sha256',config.webhookSecret).update(JSON.stringify(event)).digest('hex');
  const hook=await call('/api/razorpay/webhook',{body:event,headers:{'x-razorpay-signature':webhookSignature}});
  assert.equal(hook.status,200);
  await ready(purchasePath);
  const pdf=await call(paidReportPath+'/download');
  assert.equal(pdf.status,200);
  assert.equal(pdf.headers['Content-Disposition'],'attachment; filename="meenakshi-sample-astrovaish-kundli-matching.pdf"');
  assert.ok((await readPages(pdf.body)).map(textOf).some(text=>text.includes('22.5 / 36')));
  assert.equal((await call(reportPath,{body:paidInput})).json().id,purchaseId);
  assert.equal(calls.filter(([url])=>url.endsWith('/match-making')).length,1);
});
