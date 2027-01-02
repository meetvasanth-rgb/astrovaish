import test from'node:test';import assert from'node:assert/strict';
import{PDFDocument,PDFName}from'pdf-lib';
import{vedicSourceChapters,editVedicReport,localizeReportTexts,validateVedicChapter,reportTextAllowed}from'./vedic-report-editor.mjs';
import{verifiedReportPeriods,reportJaiminiFacts,consistentDevotion}from'./vedic-report-guidance.mjs';
import{createConsistentVedicReport,loadConsistentVedicSource,renderConsistentVedicReport}from'./consistent-vedic-report.mjs';
import{annualNatalFacts}from'./annual-editorial.mjs';
import{annualEditorialFixture}from'./fixtures/annual-editorial.mjs';
import{readPages}from'./divine-life-report.mjs';
import{reportEditions}from'./report-editions.mjs';

const profile={name:'Fictional Consistency Reader',gender:'male',chartLayout:'north',birth:{day:11,month:6,year:1991,hour:9,min:44,place:'Chennai',lat:13.0827,lon:80.2707,tzone:5.5}};
const placements={Ascendant:['Cancer',105],Sun:['Taurus',55],Moon:['Taurus',40],Mars:['Cancer',110],Mercury:['Taurus',37],Jupiter:['Cancer',112],Venus:['Cancer',102],Saturn:['Capricorn',282],Rahu:['Sagittarius',258],Ketu:['Gemini',78]};
const chart={name:profile.name,ascendant:'Cancer',rows:Object.entries(placements).map(([name,[sign,fullDegree]])=>({name,sign,fullDegree,nakshatra:'Krittika',pada:4}))};
const prose=annualEditorialFixture({periods:[{id:0}]}).periods[0];
const source=Array.from({length:14},(_,i)=>({id:String(i),title:'Personal chart chapter '+i,rows:[{text:'A detailed source reading about personal priorities, opportunities, limits and thoughtful decisions. '.repeat(5)}]}));
const chapter=p=>({id:p.id,paragraphs:[...prose.work,...prose.money],evidence:['Sun','Moon'],summary:'Steady preparation and clear conversations help you make better use of your abilities while leaving room for the responsibilities you share with others.'});
const dasha={data:{dasha_periods:[{name:'Jupiter',start:'2024-05-30T00:00:00+05:30',end:'2040-05-30T00:00:00+05:30',antardasha:[
 {name:'Jupiter',start:'2024-05-30T00:00:00+05:30',end:'2026-07-18T00:00:00+05:30'},
 {name:'Saturn',start:'2026-07-18T00:00:00+05:30',end:'2029-01-30T00:00:00+05:30'},
 {name:'Mercury',start:'2029-01-30T00:00:00+05:30',end:'2040-05-30T00:00:00+05:30'}]}]}};

test('the Full Horoscope omits the stale page-33 forecast and rebuilds dates instead of copying it',()=>{
 const row=(text,size=11,y=700)=>({text,size,y});
 const pages=[[row('Cover',30)],[row('Contents',22)],...source.map(p=>[row(p.title,18),row(p.rows[0].text)]),
 [row('Current Year Forecast',18),row('You are now in Jupiter-Jupiter until 18 July 2026.')],
 [row('Lucky Elements & Favourable Indicators',18),row('Lucky numbers 1, 3, 6')],
 [row('Planetary Positions',18),row('Pluto in Sagittarius')]];
 const result=vedicSourceChapters(pages,'vedic-life',profile);
 assert.equal(result.length,14);assert(!JSON.stringify(result).includes('Jupiter-Jupiter'));assert(!JSON.stringify(result).includes('Pluto'));
 const asOf=Date.parse('2027-12-31T12:00:00+05:30'),schedule=verifiedReportPeriods(dasha,asOf);
 assert.equal(schedule.major[0].status,'Current');assert.equal(schedule.minor.find(p=>p.minor==='Saturn').status,'Current');
 const before=verifiedReportPeriods(dasha,Date.parse('2026-07-17T23:59:59+05:30'));
 assert.equal(before.minor.find(p=>p.minor==='Jupiter').status,'Current');
 const boundary=verifiedReportPeriods(dasha,Date.parse('2026-07-18T00:00:00+05:30'));
 assert.equal(boundary.minor.find(p=>p.minor==='Jupiter').status,'Completed');assert.equal(boundary.minor.find(p=>p.minor==='Saturn').status,'Current');
 const broken=structuredClone(dasha);broken.data.dasha_periods[0].antardasha[1].start='2026-07-19T00:00:00+05:30';assert.throws(()=>verifiedReportPeriods(broken,asOf),/Incomplete/);
});

test('the same Jaimini and gemstone calculation is used with either Indian chart layout',()=>{
 const facts=reportJaiminiFacts(chart);assert.equal(facts.find(p=>p.label==='Darapada (A7)').sign,'Libra');
 const north=consistentDevotion(chart,'north'),south=consistentDevotion(chart,'south');
 assert.deepEqual(north.basis,south.basis);assert.deepEqual(north.gemstone,south.gemstone);assert.notEqual(north.temple?.title,south.temple?.title);
 assert.throws(()=>consistentDevotion(chart,'western'),/Indian/);
});

test('editorial checks reject clinical predictions and outer planets without rejecting the Cancer zodiac sign',()=>{
 assert(reportTextAllowed('Cancer rising is a traditional chart description of an attentive and protective outlook.'));
 assert(!reportTextAllowed('Neptune guarantees success.'));assert(!reportTextAllowed('There is a risk of kidney disease and surgery.'));
 const facts=annualNatalFacts(chart),good=chapter(source[0]);assert.doesNotThrow(()=>validateVedicChapter(good,source[0],facts));
 assert.throws(()=>validateVedicChapter({...good,evidence:['Pluto']},source[0],facts),/evidence/);
});

test('paid full readings can be restored without rewriting another language edition',async()=>{
 let saved,calls=0;
 const request=async(url,options)=>{calls++;assert.equal(url,'https://api.anthropic.com/v1/messages');const body=JSON.parse(options.body),input=JSON.parse(body.messages[0].content);assert(input.verifiedJaimini.length===3);assert(input.verifiedDivisions.some(p=>p.division===7));return Response.json({stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify({chapters:input.chapters.map(chapter)})}]});};
 const options={env:{CLAUDE_API_KEY:'fixture'},request,canonicalReading:{load:async()=>saved,save:async value=>saved=structuredClone(value)}};
 const first=await editVedicReport('vedic-life',source,chart,options);assert.equal(calls,7);assert.equal(saved.formatVersion,reportEditions['vedic-life']);
 const restarted=await import('./vedic-report-editor.mjs?new-process');
 const restored=await restarted.editVedicReport('vedic-life',source,chart,{...options,request:()=>{throw new Error('must reuse the paid reading');}});
 assert.deepEqual(restored,first);
});

test('long native translations stay below the provider limit and retain complete paragraphs',async()=>{
 const english='Clear conversations about shared work and family responsibilities support careful decisions. '.repeat(14).trim();
 const native='பகிர்ந்த பொறுப்புகளைத் தெளிவாகப் பேசுவது நல்ல புரிதலுக்கு உதவும். குடும்பத்திற்கும் பணிக்கும் நேரம் ஒதுக்குங்கள். உங்கள் தேவைகளை அமைதியாகத் தெரிவித்து மற்றவர்களின் கருத்துகளையும் கவனமாகக் கேளுங்கள். ';
 let calls=0;
 const result=await localizeReportTexts([english],'ta',{env:{SARVAM_API_KEY:'fixture'},request:async(url,options)=>{
  const body=JSON.parse(options.body);assert(body.input.length<=1000);calls++;
  return Response.json({translated_text:body.input.split(/\n\|\|\n/u).map(part=>{let out='';while(out.length<part.length*.65)out+=native;return out;}).join('\n||\n')});
 }});
 assert(calls>=2);assert(result[0].length>english.length*.5);assert.match(result[0],/பொறுப்புகளை/);
});

test('a failed grouped translation falls back to complete individual native text',async()=>{
 const source='A calm native-language translation regression example';
 const native='உங்கள் பொறுப்புகளை அமைதியாக அணுகுங்கள். தெளிவான உரையாடல் நல்ல புரிதலுக்கு உதவும்.';
 let repairs=0;
 const request=async(url,options)=>{
  if(url==='https://api.sarvam.ai/translate')return Response.json({translated_text:'unverified English'});
  assert.equal(url,'https://api.anthropic.com/v1/messages');repairs++;
  return Response.json({stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify({translation:native})}]});
 };
 const texts=await localizeReportTexts([source,source+' again'],'ta',{env:{SARVAM_API_KEY:'fixture',CLAUDE_API_KEY:'fixture'},request});
 assert.deepEqual(texts,[native,native]);assert.equal(repairs,2);
});

test('the saved report source link is retried after a download timeout',async()=>{
 const link='https://pdf.divineapi.com/reports/pdfs/annual-test.pdf';
 let sourceReservations=0,downloads=0;
 const bytes=await PDFDocument.create();
 bytes.addPage();
 const pdf=Buffer.from(await bytes.save());
 const result=await loadConsistentVedicSource('vedic-life',profile,{
  sourceStore:async()=>{sourceReservations++;return link;},
  request:async(url,options)=>{
   assert.equal(url,link);
   assert.equal(options.method,undefined,'Only the PDF is downloaded on retry');
   if(++downloads===1)throw new DOMException('Timed out','TimeoutError');
   return new Response(pdf,{headers:{'content-type':'application/pdf'}});
  }
 });
 assert.deepEqual(result,pdf);
 assert.equal(downloads,2);
 assert.equal(sourceReservations,1);
});

test('report stage errors identify a Dasha validation failure without exposing the upstream error',async()=>{
 const lifeUrl='https://pdf.divineapi.com/reports/pdfs/vedic-test.pdf';
 const bytes=await PDFDocument.create();
 bytes.addPage();
 const pdf=Buffer.from(await bytes.save());
 const request=async url=>{
  const {pathname}=new URL(url);
  if(pathname==='/token')return Response.json({access_token:'fixture-token',expires_in:3600});
  if(pathname==='/v2/astrology/dasha-periods')return Response.json({data:{dasha_periods:[
   {name:'Jupiter',start:'invalid boundary',end:'2040-05-30T00:00:00+05:30'}
  ]}});
  if(pathname==='/v2/astrology/planet-position')return Response.json({data:{planet_position:
   chart.rows.map(({name,sign,fullDegree})=>({name,rasi:{id:['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'].indexOf(sign)},longitude:fullDegree,degree:fullDegree%30}))
  }});
  assert.equal(url,lifeUrl);
  return new Response(pdf,{headers:{'content-type':'application/pdf'}});
 };
 await assert.rejects(createConsistentVedicReport('vedic-life',profile,'ta',{
  request,env:{PROKERALA_CLIENT_ID:'fixture-stages',PROKERALA_CLIENT_SECRET:'fixture'},
  sourceStore:async()=>lifeUrl
 }),error=>error.message==='The report could not verify its Dasha dates. Please try again.'&&error.cause?.message==='Invalid Dasha boundary');
});

test('the complete PDF has linked contents, all detailed chapters and the relevant Indian divisions',async()=>{
 for(const type of ['vedic-life','wealth','marriage']){
 const reading={facts:annualNatalFacts(chart),chapters:source.map(p=>({...chapter(p),title:p.title}))};
 const result=await renderConsistentVedicReport(type,profile,'en',{chart,reading,timing:verifiedReportPeriods(dasha,Date.parse('2027-12-31T12:00:00+05:30'))});
 const doc=await PDFDocument.load(result.pdf),pages=await readPages(result.pdf),text=pages.flat().map(r=>r.text).join(' ');
 assert.equal(result.sections.summary.first,2);assert.equal(result.sections.contents.first,3);assert.equal(result.chapters,14);assert(result.pages>=25);
 assert(!/Uranus|Neptune|Pluto|Current Year Forecast/.test(text));assert(text.includes('North Indian layout'));
 assert.match(text,/calculations cover the nine classical grahas/);
 assert.doesNotMatch(text,/AI.assisted|Claude|artificial intelligence/i);
 assert(text.includes(type==='marriage'?'Saptamsa (D7)':'Dasamsa (D10)'));
 const links=doc.getPage(2).node.Annots();assert(links.size()>=20);for(let i=0;i<links.size();i++){const target=doc.context.lookup(links.get(i)).get(PDFName.of('Dest')).get(0);assert(doc.getPages().some(p=>p.ref.toString()===target.toString()));}
 }
});

test('a long chapter uses the available page space before continuing under the same heading',async()=>{
 const sentence='Careful preparation and steady communication give people room to work through complicated decisions. ';
 const openings=['First paragraph marker.','Second paragraph marker.','Third paragraph marker.'];
 const long={...chapter(source[0]),title:'Long chapter pagination',paragraphs:openings.map(marker=>(marker+' '+sentence.repeat(10)).trim())};
 const next={...chapter(source[1]),title:'A different chapter'};
 const result=await renderConsistentVedicReport('vedic-life',profile,'en',{
  chart,reading:{facts:annualNatalFacts(chart),chapters:[long,next]},timing:verifiedReportPeriods(dasha,Date.parse('2027-12-31T12:00:00+05:30'))
 });
 const pages=await readPages(result.pdf);
 const current=result.sections['chapter-0'];
 assert.ok(current.last>current.first);
 const first=pages[current.first-1];
 assert.ok(first.some(row=>row.text.includes(openings[1])));
 assert.ok(first.some(row=>row.y>63&&row.y<125),'The first page uses its lower body area');
 const chapterRows=pages.slice(current.first-1,current.last).flat();
 for(const opening of openings)assert.equal(chapterRows.filter(row=>row.text.includes(opening)).length,1);
 assert.ok(pages[result.sections['chapter-1'].first-1].some(row=>row.text==='A different chapter'));
});
