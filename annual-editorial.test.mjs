import test from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument,PDFName} from 'pdf-lib';
import {annualNatalFacts,writeAnnualEditorial,validateAnnualPeriod} from './annual-editorial.mjs';
import {renderAnnualEditorialReport} from './annual-editorial-report.mjs';
import {annualEditorialFixture,annualEditorialMock} from './fixtures/annual-editorial.mjs';
import {annualFixtureDasha,annualFixtureForecast,annualFixturePdf,annualFixtureSnapshots} from './fixtures/vedic-annual.mjs';
import {annualMonthInputs} from './annual-monthly-context.mjs';
import {buildAnnualDashaTiming} from './annual-dasha-temples.mjs';
import {readPages} from './divine-life-report.mjs';
import {readDivineAnnualPdf} from './divine-annual-report.mjs';
import {annualHoroscopeEnabled} from './annual-horoscope.mjs';

const names=['Ascendant','Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
const signs=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn'];
const chart={name:'Private Account Name',ascendant:'Aries',rows:names.map((name,i)=>({name,sign:signs[i],fullDegree:i*30+4}))};
const period={id:0,first:0,last:11,topics:{Career:[annualFixtureForecast],Finance:[annualFixtureForecast],Relationships:[annualFixtureForecast],Health:['Do not send a disease prediction to the writer.']}};

test('personal facts follow the actual Ascendant and classical rulerships',()=>{
 const aries=annualNatalFacts(chart),cancer=annualNatalFacts({...chart,ascendant:'Cancer'});
 assert.equal(aries.find(p=>p.planet==='Jupiter').house,6);
 assert.deepEqual(aries.find(p=>p.planet==='Jupiter').rules,[9,12]);
 assert.equal(cancer.find(p=>p.planet==='Jupiter').house,3);
 assert.deepEqual(cancer.find(p=>p.planet==='Jupiter').rules,[6,9]);
 assert.deepEqual(aries.find(p=>p.planet==='Rahu').rules,[]);
});

test('editorial checks reject medical predictions, invented chart references and conditional placements',()=>{
 const facts=annualNatalFacts(chart),good=annualEditorialFixture({periods:[period]}).periods[0];
 assert.doesNotThrow(()=>validateAnnualPeriod(good,0,facts,'en'));
 for(const bad of [
  {...good,wellbeing:'This period brings a risk of kidney disease and surgery, requiring medical treatment and careful monitoring.'},
  {...good,evidence:{...good.evidence,work:['Neptune']}},
  {...good,work:['If Jupiter is well placed, some people may change jobs and get an increase in earnings during this period.',good.work[1]]},
  {...good,work:['Jupiter in the tenth house brings reliable opportunities through the professional network and work responsibilities.',good.work[1]]}
 ])assert.throws(()=>validateAnnualPeriod(bad,0,facts,'en'));
 const housing={...good,money:['A house purchase needs an affordability review before you take on a long commitment. Compare the repayment with your regular income and the resources available for other responsibilities.',good.money[1]]};
 assert.doesNotThrow(()=>validateAnnualPeriod(housing,0,facts,'en'));
 const hindi=annualEditorialFixture({periods:[{id:0}]},'hi').periods[0];
 hindi.family[0]='दैनिक आदतों को लेकर स्वभाव में चिड़चिड़ापन आ सकता है। अपनी अपेक्षाओं को शांत ढंग से स्पष्ट करें और दूसरों की बात सुनने के लिए पर्याप्त समय रखें।';
 assert.doesNotThrow(()=>validateAnnualPeriod(hindi,0,facts,'hi'),'स्वभाव must not be confused with an invented house placement');
 const malayalam=annualEditorialFixture({periods:[{id:0}]},'ml').periods[0];
 malayalam.work[0]='നിങ്ങളുടെ പങ്കാളിത്ത ഭാവത്തിൽ ശ്രദ്ധ നൽകുന്നത് ചർച്ചകളിൽ വ്യക്തത നേടാൻ സഹായിക്കും. ജോലി പങ്കിടുന്നതിനു മുമ്പ് പ്രതീക്ഷകളും ചുമതലകളും തുറന്നുപറയുക.';
 assert.doesNotThrow(()=>validateAnnualPeriod(malayalam,0,facts,'ml'));
});

test('all five writing languages use native copy without sending identity or raw health forecasts',async()=>{
 for(const language of ['en','ta','hi','ml','te']){
  let calls=0;
  const result=await writeAnnualEditorial({periods:[period]},chart,language,{snapshots:annualFixtureSnapshots(),env:{CLAUDE_API_KEY:'fixture'},request:async(url,options)=>{
   assert.equal(url,'https://api.anthropic.com/v1/messages');
   assert(!options.body.includes(chart.name));assert(!options.body.includes('kidney'));assert(!options.body.includes('disease prediction'));
   const body=JSON.parse(options.body);assert.equal(body.thinking.type,'between_tools');
   calls++;return annualEditorialMock(options);
  }});
  assert.equal(calls,7);assert.equal(result.periods.length,12);assert.equal(Object.keys(result.summary).length,5);
  assert(!JSON.stringify(result).includes('Do not send'));
 }
});

test('a saved paid reading survives a restart and is translated without writing a second horoscope',async()=>{
 const writer=await import('./annual-editorial.mjs?paid-first-process');
 let saved,calls=0;
 const options={snapshots:annualFixtureSnapshots(),env:{CLAUDE_API_KEY:'fixture'},
  canonicalReading:{load:async()=>saved,save:async value=>{saved=structuredClone(value);}},
  request:async(url,options)=>{calls++;return annualEditorialMock(options);}};
 const original=await writer.writeAnnualEditorial({periods:[period]},chart,'en',options);
 assert.equal(calls,7);assert(saved?.contextId);
 const restarted=await import('./annual-editorial.mjs?paid-second-process');
 calls=0;
 const translated=await restarted.writeAnnualEditorial({periods:[period]},chart,'hi',{
  ...options,request:async(url,options)=>{
   const input=JSON.parse(JSON.parse(options.body).messages[0].content);
   assert(input.translation||input.task?.startsWith('Translate'),'the stored English reading must not be regenerated');
   calls++;return annualEditorialMock(options);
  }
 });
 assert.equal(calls,7);
 assert.deepEqual(translated.months,original.months);
 assert.deepEqual(translated.periods.map(p=>p.evidence),original.periods.map(p=>p.evidence));
});

test('the revised PDF keeps summary second, linked contents third, all periods and Indian charts',async()=>{
 const profile={name:'Editorial Fixture',gender:'male',chartLayout:'north',birth:{day:11,month:6,year:1991,hour:9,min:44,place:'Chennai',lat:13.08,lon:80.27,tzone:5.5}};
 const source=readDivineAnnualPdf(await readPages(await annualFixturePdf(profile)),profile);
 source.periods=[{...source.periods[0],first:0,last:4},{...source.periods[0],first:5,last:11}];
 const facts=annualNatalFacts(chart),months=annualMonthInputs(source,chart,annualFixtureSnapshots());
 const rows=months.map(p=>validateAnnualPeriod(annualEditorialFixture({periods:[p]}).periods[0],p.id,facts,'en',{monthlyFacts:p.monthlyFacts}));
 const editorial={facts,periods:rows,months,...annualEditorialFixture({task:true,periods:[{id:0}]})};
 const phases=[2026,2027].map((year,i)=>({start:i?'2027-06-11T09:44:00':'2027-01-01T00:00:00',end:i?'2028-01-01T00:00:00':'2027-06-11T09:44:00',planets:names.map((name,index)=>({name,sign_no:index+1,house:index+1}))}));
 const result=await renderAnnualEditorialReport({profile,language:'en',source,chart,phases,timing:buildAnnualDashaTiming(annualFixtureDasha(profile),profile,'en'),editorial,panchang:source.supporting[0].rows});
 assert.equal(result.sections.summary.first,2);assert.equal(result.sections.contents.first,3);assert.equal(result.sections.method.first,4);assert.equal(result.sections.calendar.first,5);
 assert(result.sections['family-1'].first>result.sections['work-0'].first);
 const pdf=await PDFDocument.load(result.pdf),pages=await readPages(result.pdf),text=pages.flat().map(r=>r.text).join(' ');
 assert(pages[1].some(r=>r.text.includes('year at a glance')));assert(text.includes('North Indian layout'));
 assert(!/DivineAPI|Sade Sati|Kalsarpa Dosha|Manglik Analysis|Western|disease prediction/.test(text));
 const annots=pdf.getPage(2).node.Annots();assert.equal(annots.size(),21);
 for(let i=0;i<annots.size();i++){
  const annotation=pdf.context.lookup(annots.get(i));const dest=annotation.get(PDFName.of('Dest')).get(0);
  assert(pdf.getPages().some(p=>p.ref.toString()===dest.toString()));
 }
 assert(pages.at(-1).some(r=>r.text.includes('Brihaspateeshwar')));
 assert(!pages.at(-1).some(r=>r.text.includes('Your progress')));
 assert(result.pdf.length<3_000_000,'Shared resources keep mobile downloads reasonably small');
 // Telugu has taller line metrics. Even a long family chapter and three chart
 // references must not strand one reference or the final natal planet on a page.
 const local=annualEditorialFixture({periods:months},'te').periods;
 for(const p of local)p.family=p.family.map((s,i)=>(s+' '+p.work[i]).slice(0,500));
 const telugu=await renderAnnualEditorialReport({profile,language:'te',source,chart,phases,
  timing:buildAnnualDashaTiming(annualFixtureDasha(profile),profile,'te'),
  editorial:{facts,periods:local,months,...annualEditorialFixture({task:true,periods:[{id:0}]},'te')},panchang:source.supporting[0].rows});
 for(const key of ['foundation','family-0','family-1'])assert.equal(telugu.sections[key].first,telugu.sections[key].last,key+' should fit without an orphan page');
});

test('annual checkout is unavailable when the revised report writer is not configured',()=>{
 const config={ASTROVAISH_ANNUAL_HOROSCOPE_ENABLED:'true',PROKERALA_CLIENT_ID:'id',PROKERALA_CLIENT_SECRET:'secret',DIVINEAPI_API_KEY:'pdf',DIVINEAPI_ACCESS_TOKEN:'pdf-token',DIVINEAPI_COMPANY_MOBILE:'phone',DIVINEAPI_VEDIC_API_KEY:'vedic',DIVINEAPI_VEDIC_ACCESS_TOKEN:'vedic-token'};
 assert.equal(annualHoroscopeEnabled(config),false);
 assert.equal(annualHoroscopeEnabled({...config,CLAUDE_API_KEY:'writer'}),true);
});
