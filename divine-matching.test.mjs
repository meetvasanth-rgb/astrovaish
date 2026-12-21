import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { setTimeout as delay } from 'node:timers/promises';
import PDFKit from 'pdfkit';
import { createSession, registerUser } from './auth.mjs';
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
      assert.equal(target_language_code,'ta-IN');
      assert.doesNotMatch(input,/Meenakshi Sample|Karthik Sample/);
      return Response.json({translated_text:'கூடுதல் ஜோதிட விளக்கம்.'});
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
    ['hi','north','ग्रह मैत्री के इस मानक']
  ]) {
    const report=await createIllustratedReport('matching',{...profile,chartLayout:layout},language,{env,fetchImpl});
    if (process.env.MATCHING_SAMPLE_DIR) await writeFile(`${process.env.MATCHING_SAMPLE_DIR}/${language}.pdf`,report.pdf);
    const pages=await readPages(report.pdf);
    assert.ok(textOf(pages[0]).includes('Astrovaish'));
    const rendered=pages.map(textOf);
    assert.ok(rendered.some(text=>text.includes('22.5 / 36')));
    assert.ok(rendered.some(text=>baseLetters(text).includes(baseLetters(example))),language);
    const resultLabel={en:'What your result means',ta:'உங்கள் முடிவின் விளக்கம்',hi:'आपके परिणाम का अर्थ'}[language];
    assert.equal(pages.flat().filter(row=>letterSignature(row.text)===letterSignature(resultLabel)).length,10,language);
    if(language==='ta') {
      assert.ok(rendered.some(text=>baseLetters(text).includes(baseLetters('துணை ஜோதிட விவரங்கள்'))));
      assert.ok(rendered.some(text=>baseLetters(text).includes(baseLetters('கூடுதல் ஜோதிட விளக்கம்'))));
      assert.ok(!rendered.some(text=>text.includes('Supporting report')||text.includes('Planetary Positions')));
      assert.ok(rendered.some(text=>text.includes('9:17:25')));
    } else assert.ok(rendered.some(text=>text.includes('Supporting report')));
    assert.ok(!rendered.some(text=>text.includes('Provider fixed-layout charts')));
    if (language==='en') assert.ok(textOf(pages[1]).includes('North Indian layout'));
  }
  assert.equal(calls.filter(([url])=>url.endsWith('/match-making')).length,3);
});

test('Birth Reports and Admin serve matching with normal PDF credentials and reuse a source across languages',async t=>{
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
  assert.equal(JSON.parse((await call('/api/report-catalog',account)).body).matching.amount,0);
  for (const [path,headers,language] of [['/api/birth-reports',account,'en'],['/api/birth-reports',account,'ta'],['/admin/kundli/jobs',admin,'en']]) {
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
    assert.match(download.headers['Content-Disposition'],new RegExp(`astrovaish-matching-${language}\\.pdf`));
  }
  assert.equal(calls.filter(([url])=>url.endsWith('/match-making')).length,2);
  delete process.env.SARVAM_API_KEY;
  const noTranslator=await call('/api/birth-reports',account,{...input,language:'ta',chartLayout:'north'});
  assert.equal(noTranslator.status,503);
  assert.match(JSON.parse(noTranslator.body).error,/Tamil translation/);
  assert.equal(calls.filter(([url])=>url.endsWith('/match-making')).length,2);
  delete process.env.DIVINEAPI_API_KEY;
  assert.equal(JSON.parse((await call('/api/report-catalog',account)).body).matching.available,false);
  assert.equal((await call('/api/birth-reports',account,{...input,language:'hi'})).status,503);
});
