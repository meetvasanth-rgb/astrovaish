import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { PDFDict, PDFDocument, PDFName, PDFString, StandardFonts } from 'pdf-lib';
import { setTimeout as delay } from 'node:timers/promises';
import { registerUser,createSession,saveBirthProfile,loadDoshaScreening } from './auth.mjs';
import { doshaFinding } from './dosha-remedies.mjs';
import { createIllustratedReport } from './illustrated-reports.mjs';
import { readPages } from './divine-life-report.mjs';
import { createServer } from './server.mjs';
import { doshaTemplePhotos, doshaTemples } from './dosha-temples.mjs';

const profile = {
  name:'Sample Reader',gender:'male',chartLayout:'north',
  birth:{year:1990,month:1,day:1,hour:6,min:30,place:'Chennai, India',lat:13,lon:80,tzone:5.5}
};
const env = {
  DIVINEAPI_API_KEY:'pdf-key',DIVINEAPI_ACCESS_TOKEN:'pdf-token'
};
const names = ['Ascendant','Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];

async function fixture(pitru, mangal='Partial', sarpa='Absent', pitruChapter, sadeSati='Inactive') {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  function page(title) {
    const page = pdf.addPage([595,842]);
    page.drawText(title,{x:50,y:785,font,size:18});
    return (text,y,x=61)=>page.drawText(text,{x,y,font,size:10});
  }
  const details = page('Basic Astrological Details');
  for (const [index,text] of [
    'Date of birth 01/01/1990','Time of birth 06:30','Latitude 13','Longitude 80','Timezone 5.5','Ayanamsa Lahiri'
  ].entries()) details(text,735-index*30);
  const planets = page('Planetary Positions');
  for (const [index,name] of names.entries()) {
    const sign = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn'][index];
    planets(`${name} — ${sign} 4°00'00"`,735-index*30);
  }
  const findings = page('Master Dosha Dashboard');
  for (const [index,[name,status,remedy]] of [
    ['Mangal Dosha',mangal,'Visit Hanuman temple'],
    ['Kaal Sarp Dosha',sarpa,'Chant Om Namah Shivaya'],
    ['Pitra Dosha',pitru,'Observe Shraddha and offer Rudrabhishekam'],
    ['Sade Sati',sadeSati,sadeSati==='Active'?'Light a sesame oil lamp':'No remedy needed']
  ].entries()) {
    const y = 705-index*70;
    findings(name,y);
    if(status) findings(status,y,140);
    findings(remedy,y,397);
  }
  if (pitruChapter) page('Pitra Dosha — Complete Analysis')(pitruChapter,740);
  const bytes = await pdf.save();
  return async (url,request) => {
    const {origin,pathname} = new URL(url);
    assert.equal(origin,'https://pdf.divineapi.com');
    assert.equal(request.redirect,'error');
    if(pathname==='/api/v1/reports/generate') {
      const body = JSON.parse(request.body);
      assert.equal(request.headers.Authorization,'Bearer pdf-token');
      assert.equal(request.headers['x-api-key'],'pdf-key');
      assert.equal(body.report_type,'comprehensive-dosha-remedies-report');
      assert.equal(body.remedy,true);
      assert.equal(body.lan,'en');
      assert.equal(body.full_name,profile.name);
      return Response.json({status:'completed',pdfUrl:'https://pdf.divineapi.com/reports/pdfs/sample.pdf'});
    }
    assert.equal(pathname,'/reports/pdfs/sample.pdf');
    return new Response(bytes,{headers:{'Content-Type':'application/pdf'}});
  };
}

test('Doshas & Remedies keeps one verified finding and its remedy together and skips uncertain findings', async () => {
  const result = await createIllustratedReport('doshas-remedies',profile,'en',{env,fetchImpl:await fixture('Present')});
  const pages = (await readPages(result.pdf)).map(rows=>rows.map(row=>row.text).join(' '));
  assert.equal(pages.length,result.pages);
  assert.match(pages[0],/Doshas & Remedies/);
  assert.match(pages[0],/Moon sign \(Rasi\).*Birth Nakshatra.*Pada/);
  assert.match(pages[1],/North Indian layout/);
  assert.match(pages[2],/Pitru Dosha Indicated.*Mangal Dosha \(Manglik\) Needs further review.*Kaal Sarpa Dosha Not indicated/);
  const detail = pages.slice(3).join(' ');
  assert.match(detail,/Pitru Dosha.*Traditional remedies.*Tarpanam.*Rudrabhishekam/);
  assert.match(detail,/Brahma Kapal.*Haridwar.*Kurukshetra/);
  assert.doesNotMatch(detail,/Rameswaram|Thirunelli|Gaya/);
  assert.doesNotMatch(detail,/Hanuman|Vaitheeswaran|Om Namah Shivaya|Srikalahasti|Thirunallar|DivineAPI/);
  await assert.rejects(createIllustratedReport('doshas-remedies',profile,'en',{
    env,fetchImpl:await fixture(undefined)
  }),/could not verify every dosha result/);
});

test('regional Doshas localize every known practice and temple while preserving status and source URLs',()=>{
  for (const [language,script] of [['ml',/\p{Script=Malayalam}/u],['te',/\p{Script=Telugu}/u]]) {
    for (const [key,terms] of Object.entries({pitru:'Shraddha Rudrabhishekam',mangal:'Hanuman red lentil',
      kaalSarpa:'Shiva mantra Abhishek',sadeSati:'Shani sesame'})) {
      const finding=doshaFinding(key,'present',language,terms);
      assert.match(finding.name,script);
      assert.match(finding.description,script);
      for (const text of finding.remedies) assert.match(text,script);
      assert.deepEqual(finding.temples.map(temple=>temple.url),doshaTemples[key].map(temple=>temple.url));
      assert.match(finding.templePhoto.caption[language],script);
      for (const temple of finding.temples) {
        assert.match(temple.title,script);
        assert.match(temple.practice,script);
      }
      assert.equal(doshaFinding(key,'review',language,terms).remedies.length,0);
    }
  }
});

test('a reading with no indicated doshas omits the remedy sections', async () => {
  const result = await createIllustratedReport('doshas-remedies',{...profile,chartLayout:'south'},'en',{
    env,fetchImpl:await fixture('Absent','Absent')
  });
  const pages = (await readPages(result.pdf)).map(rows=>rows.map(row=>row.text).join(' '));
  assert.match(pages[1],/South Indian layout/);
  assert.equal([...pages[2].matchAll(/Not indicated/g)].length,3);
  assert.doesNotMatch(pages.slice(3).join(' '),/Traditional remedies|Temples and pilgrimage sites|Tarpanam|Hanuman|Om Namah Shivaya/);
});

test('each indicated dosha and active Sade Sati list the related northern places for a North Indian chart', async () => {
  const result = await createIllustratedReport('doshas-remedies',profile,'en',{
    env,fetchImpl:await fixture('Present','Present','Present',undefined,'Active')
  });
  const pages = (await readPages(result.pdf)).map(rows=>rows.map(row=>row.text).join(' '));
  const detail = pages.slice(3).join(' ');
  const pdf = await PDFDocument.load(result.pdf);
  const urls = new Set(pdf.getPages().flatMap(page=>(page.node.Annots()?.asArray() ?? []).flatMap(ref=>{
    const action = pdf.context.lookup(ref,PDFDict).lookupMaybe(PDFName.of('A'),PDFDict);
    const uri = action?.lookupMaybe(PDFName.of('URI'),PDFString);
    return uri ? [uri.decodeText()] : [];
  })));
  for (const {en:[title],url} of Object.values(doshaTemples).flat().filter(t=>/Uttar Pradesh|Uttarakhand|Haryana|Rajasthan/.test(t.en[0]))) {
    assert.ok(detail.includes(title),title);
    assert.ok(urls.has(url),url);
  }
  for (const {source} of Object.values(doshaTemplePhotos)) {
    assert.ok(!urls.has(source),'Unrelated southern/western photographs must not be labelled as northern temples');
  }
  assert.doesNotMatch(detail,/View all regions/i);
});

test('Birth Reports and Admin can generate and download Doshas & Remedies', async t => {
  const adminPassword = 'test-dosha-admin';
  for (const [key,value] of Object.entries({...env,REPORT_PRICE_DOSHAS_REMEDIES:'0',ASTROVAISH_KUNDLI_ADMIN_PASSWORD:adminPassword})) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(()=>{ if (previous===undefined) delete process.env[key]; else process.env[key]=previous; });
  }
  t.mock.method(globalThis,'fetch',await fixture('Present','Present'));
  const reader = await registerUser({name:profile.name,email:'dosha-test@example.com',password:'test-password-321'});
  await saveBirthProfile(reader.id,profile);
  const session = await createSession(reader.id);
  const server = createServer();
  function request(url,headers={},input) {
    return new Promise(resolve=>{
      const req = Object.assign(Readable.from(input?[JSON.stringify(input)]:[]),{
        url,method:input?'POST':'GET',headers:{'content-type':'application/json',...headers}
      });
      server.emit('request',req,{
        writeHead(status,responseHeaders){this.status=status;this.headers=responseHeaders;},
        end(body){resolve({status:this.status,headers:this.headers,body});}
      });
    });
  }
  const catalog = await request('/api/report-catalog');
  assert.equal(JSON.parse(catalog.body)['doshas-remedies'].label,'Free');
  for (const [path,headers,language] of [
    ['/api/birth-reports',{cookie:'astrovaish_session='+session.token},'ta'],
    ['/admin/kundli/jobs',{authorization:'Basic '+Buffer.from('astrovaish-admin:'+adminPassword).toString('base64')},'hi']
  ]) {
    const input = {...profile,birth:{...profile.birth,timeZone:'Asia/Kolkata'},language,report:'doshas-remedies'};
    const queued = await request(path,headers,input);
    assert.equal(queued.status,202,String(queued.body));
    const job = path+'/'+JSON.parse(queued.body).id;
    let status;
    for (let i=0;i<50;i++) {
      await delay(20);
      status = JSON.parse((await request(job,headers)).body);
      if (status.status!=='running') break;
    }
    assert.equal(status.status,'ready',JSON.stringify(status));
    const download = await request(job+'/download',headers);
    assert.equal(download.status,200);
    assert.equal(download.headers['Content-Disposition'],'attachment; filename="sample-reader-astrovaish-doshas-and-remedies.pdf"');
    const pages = await readPages(download.body);
    assert.equal(pages.length,status.pages);
    const expected = language==='ta' ? 'பரிகாரம்' : 'उपाय';
    assert.ok(pages.slice(3).flat().some(row=>row.text.replace(/\s/g,'').includes(expected)));
    const temple = language==='ta' ? 'பத்ரிநாத்' : 'बद्रीनाथ';
    assert.ok(pages.slice(3).flat().some(row=>row.text.replace(/\s/g,'').includes(temple)),temple);
  }
  const screening = await loadDoshaScreening(reader.id,profile.birth);
  assert.deepEqual(screening.statuses,{pitru:'present',mangal:'present',kaalSarpa:'absent',sadeSati:'inactive'});
  assert.equal(await loadDoshaScreening(reader.id,{...profile.birth,min:31}),null);
});

test('when the dashboard and the analysis disagree the finding is held for review', async () => {
  const result = await createIllustratedReport('doshas-remedies',profile,'en',{
    env,fetchImpl:await fixture('Present','Absent','Absent','Pitra Dosha is not present in your birth chart.')
  });
  const pages = (await readPages(result.pdf)).map(rows=>rows.map(row=>row.text).join(' '));
  assert.match(pages[2],/Pitru Dosha Needs further review/);
  assert.doesNotMatch(pages.slice(3).join(' '),/Traditional remedies|Temples and pilgrimage sites|Tarpanam/);
});
