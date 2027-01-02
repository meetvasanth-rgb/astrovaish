import {fileURLToPath}from'node:url';
import{setTimeout as delay}from'node:timers/promises';
import PDFKit from'pdfkit';import{PDFDocument,PDFName,rgb}from'pdf-lib';
import{embedReportLatin,registerReportBodyFonts,reportBodyFonts,reportHeadingFonts,writeReportText}from'./report-body-fonts.mjs';
import{drawReportBadge}from'./pdf-report-brand.mjs';
import{readPages,verifyReportBranding}from'./divine-life-report.mjs';
import{startDivineLife,startDivineWealth,startDivineMarriage,refreshDivineWealth,downloadDivineWealth}from'./wealth-report.mjs';
import{loadVedicBirthCharts,divisionalCharts,makeVedicChartPages}from'./vedic-chart-addon.mjs';
import{vedicSourceChapters,editVedicReport,localizeVedicReading,localizeReportTexts}from'./vedic-report-editor.mjs';
import{loadReportPeriods,consistentDevotion,reportJaiminiFacts}from'./vedic-report-guidance.mjs';
import{annualEditorialCopy,annualTerm,annualFactText}from'./annual-editorial-copy.mjs';
import{localPoruthamValue}from'./porutham-report-copy.mjs';
import{reportEditions}from'./report-editions.mjs';
const starters={'vedic-life':startDivineLife,wealth:startDivineWealth,marriage:startDivineMarriage};
const titles={'vedic-life':'Full Horoscope',wealth:'Wealth & Finance',marriage:'Marriage & Family'};
const arts={'vedic-life':'ganesha-annual-cover',wealth:'wealth-perumal',marriage:'shiva-parvati-matching'};
const method='This report uses the sidereal Vedic zodiac, Lahiri ayanamsa, whole-sign houses and Vimshottari Dasha. Only the nine classical grahas are included. Planetary positions, divisional charts and date boundaries are calculated; the detailed personal readings are AI-assisted interpretations. Each topic includes its calculated natal context. Interpretations are possibilities, not guarantees.';
const timingNote='Dates and times below are shown in the birthplace time-zone offset. Each period includes its start instant and ends at the next boundary. Completed, current and upcoming labels are calculated as of the date shown. These are planetary period boundaries, not promised dates for a job, marriage or other event.';
const professional='Wellbeing passages concern energy, sleep, rest and everyday routines. Use qualified professional advice for personal health, financial or legal decisions.';
const noLucky='Optional lucky-number claims and guaranteed gemstone effects are not used. Traditional worship guidance follows the same stated Jaimini method in every language.';
const width=491,ink='#384a4e',gold='#93632d',rule='#d9cebb';
const asset=name=>fileURLToPath(new URL('./assets/report/vedic-life/'+name+'.jpg',import.meta.url));
export async function loadConsistentVedicSource(type,profile,{env=process.env,request=fetch,signal,onSource,sourceStore}={}){
 const start=async()=>{
  let job=await starters[type]({...profile,language:'en'},env,request);
  if(job.pdfUrl||job.pendingPdfUrl)return job.pdfUrl??job.pendingPdfUrl;
  // Older responses may supply only a polling URL. Once accepted, a polling
  // failure must never be treated as a rejected (uncharged) generation.
  try{for(let i=0;!job.pdfUrl&&!job.failed&&i<60;i++){await delay(4000,undefined,{signal});job={...job,...await refreshDivineWealth(job,request)};}}
  catch(error){delete error.providerRejected;throw error;}
  if(!job.pdfUrl)throw new Error('The complete Vedic report could not finish.');return job.pdfUrl;
 };
 const url=await(sourceStore?sourceStore(start):start());await onSource?.(url);
 for (let attempt=0; attempt<60; attempt++) {
  try {
   return await downloadDivineWealth({pdfUrl:url},request);
  } catch (error) {
   signal?.throwIfAborted();
   const retryable = error instanceof TypeError || error.name==='TimeoutError' ||
     [404,409,425,502,503,504].includes(error.status);
   if (!retryable || attempt===59) throw error;
   await delay(4000,undefined,{signal});
  }
 }
}
async function reportStep(operation, message) {
 try {
  return await operation;
 } catch (cause) {
  if (cause?.message?.startsWith('The report ')) throw cause;
  throw new Error(message,{cause});
 }
}
export async function createConsistentVedicReport(type,profile,language,{env=process.env,request=fetch,signal,onSource,sourceStore,canonicalReading,now=Date.now()}={}){
 const [source,[chart],timing] = await Promise.all([
  reportStep(loadConsistentVedicSource(type,profile,{env,request,signal,onSource,sourceStore}),
    'The report could not retrieve its source PDF. Please try again.'),
  loadVedicBirthCharts(profile,env,request),
  reportStep(loadReportPeriods(profile,{env,request,now}),
    'The report could not verify its Dasha dates. Please try again.')
 ]);
 const chapters = await reportStep(
   readPages(source,signal,{includePositions:true}).then(pages=>vedicSourceChapters(pages,type,profile)),
   'The report could not read its source PDF. Please try again.');
 const original = await reportStep(editVedicReport(type,chapters,chart,{env,request,signal,canonicalReading}),
   'The report could not finish editing its chapters. Please try again.');
 const reading = await reportStep(localizeVedicReading(original,language,{env,request,signal}),
   'The report could not complete its translation. Please try again.');
 return reportStep(renderConsistentVedicReport(type,profile,language,{chart,timing,reading,env,request,signal}),
   'The report could not prepare its printable PDF. Please try again.');
}
export async function renderConsistentVedicReport(type,profile,language,{chart,timing,reading,env=process.env,request=fetch,signal}){
 const layout=profile.chartLayout??'south',base=annualEditorialCopy(language),devotion=consistentDevotion(chart,layout);
 const jaimini=reportJaiminiFacts(chart);
 const arudhaNote='Arudha calculations use forward sign counting and the classical single sign lord. If the provisional pada is the reference sign or its seventh, the tenth sign from that provisional sign is used. This declared convention is the same in every language.';
 const english=['Detailed chapters','Jaimini reference calculations',arudhaNote,...jaimini.map(p=>p.label),titles[type],'Your report at a glance','Dasha and Bhukti - dates and status','Mahadasha schedule','Current and upcoming Bhukti dates','As of','Completed','Current','Upcoming','Start','End boundary','Status','Period',method,timingNote,professional,noLucky,devotion.title,...devotion.basis,devotion.region,devotion.gemTitle,...devotion.gemstone,devotion.note,...(devotion.temple?[devotion.temple.title]:[])];
 const local=await localizeReportTexts(english,language,{env,request,signal}),t=value=>local[english.indexOf(value)]??value;
 const charts=await makeVedicChartPages([chart,...divisionalCharts(chart,type==='marriage'?[9,7]:[9,10,2])],layout,language,{branded:true});
 const doc=new PDFKit({size:'A4',margin:52,autoFirstPage:false});registerReportBodyFonts(doc);
 doc.registerFont('ConsistentTamilBold',fileURLToPath(new URL('./assets/fonts/NotoSansTamil-Bold.ttf',import.meta.url)));
 const chunks=[],done=new Promise((resolve,reject)=>{doc.on('data',p=>chunks.push(p));doc.once('end',()=>resolve(Buffer.concat(chunks)));doc.once('error',reject);});
 const bold=reportHeadingFonts[language];
 let pageCount=0,current;const pieces=[];doc.on('pageAdded',()=>pageCount++);
 const face=(value,b=false)=>/^[\x20-\x7E]+$/.test(value)?(b?'ReportLatinBold':reportBodyFonts.en):b?bold:reportBodyFonts[language];
 const leading=(value,size,gap=4)=>language==='te'&&/\p{Script=Telugu}/u.test(value)?gap-size*.4:gap;
 const height=(value,size=11,w=width,b=false)=>{doc.font(face(value,b)).fontSize(size);return doc.heightOfString(value,{width:w,lineGap:leading(value,size)});};
 function fresh(){signal?.throwIfAborted();doc.addPage();drawReportBadge(doc,52);doc.moveTo(52,88).lineTo(543,88).strokeColor(rule).stroke();doc.y=105;}
 function text(value,{size=11,b=false,color=ink,x=52,y=doc.y,w=width}={}){value=String(value);const h=height(value,size,w,b);if(y+h>778){fresh();doc.font(face(current.title,true)).fontSize(17).fillColor(ink);writeReportText(doc,current.title,52,105,{width,lineGap:leading(current.title,17)});y=doc.y+15;}
  doc.font(face(value,b)).fontSize(size).fillColor(color);writeReportText(doc,value,x,y,{width:w,lineGap:leading(value,size)});
 }
 function para(value,{size=11,b=false,color=ink}={}){text(value,{y:doc.y+10,size,b,color});}
 function sub(title,values){if(doc.y+height(title,13,width,true)+65>778)fresh();para(title,{size:13,b:true,color:gold});for(const p of[values].flat())para(p);}
 function page(key,title,render){current={key,title,first:pageCount};fresh();text(title,{size:language==='en'?23:21,b:true});render();pieces.push({...current,count:pageCount-current.first});}
 function table(header,rows,widths){const draw=(cells,isHeader)=>{const h=Math.max(...cells.map((v,i)=>height(v,9.6,widths[i]-12,isHeader)))+14;if(doc.y+h+9>778){fresh();text(current.title,{size:17,b:true});}const y=doc.y+9;let x=52;cells.forEach((v,i)=>{text(v,{x,y,w:widths[i]-12,size:9.6,b:isHeader,color:isHeader?gold:ink});x+=widths[i];});doc.y=y+h;doc.moveTo(52,doc.y).lineTo(543,doc.y).strokeColor(rule).stroke();};draw(header,true);for(const r of rows)draw(r,false);}
 function art(name,maxHeight=132){const image=doc.openImage(asset(name)),scale=Math.min(width/image.width,maxHeight/image.height);const y=doc.y+15;doc.image(image,(doc.page.width-image.width*scale)/2,y,{width:image.width*scale,height:image.height*scale});doc.y=y+image.height*scale+6;}
 const locale=new Intl.DateTimeFormat(language+'-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}),offset=profile.birth.tzone*3600000;
 const date=ms=>new Intl.DateTimeFormat(language+'-IN',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'UTC'}).format(ms+offset);
 const birthDate=locale.format(Date.UTC(profile.birth.year,profile.birth.month-1,profile.birth.day)),birthTime=String(profile.birth.hour).padStart(2,'0')+':'+String(profile.birth.min).padStart(2,'0');
 page('cover',t(titles[type]),()=>{art(arts[type],325);para(profile.name,{size:18,b:true});para(base.time+' · '+birthDate+' · '+birthTime);para(profile.birth.place);para(base[layout],{color:gold});para(base.noGuarantee,{size:10});});
 page('summary',t('Your report at a glance'),()=>{const indices=[0,Math.floor(reading.chapters.length*.25),Math.floor(reading.chapters.length*.5),Math.floor(reading.chapters.length*.75),reading.chapters.length-1];for(const i of new Set(indices))sub(reading.chapters[i].title,reading.chapters[i].summary);para(base.noGuarantee,{size:10});});
 pieces.push({key:'contents',title:base.contents,count:1});
 page('method',base.method,()=>{para(t(method));sub(base.ayanamsa,base.lahiri);sub(base[layout],base.dasha);para(t(professional));para(t(noLucky));});
 page('birth',base.birth,()=>{const moon=chart.rows.find(r=>r.name==='Moon');table([base.name,profile.name],[[base.time,birthDate+' · '+birthTime],[base.place,profile.birth.place+' · UTC'+(profile.birth.tzone<0?'':'+')+profile.birth.tzone],[base.ascendant,annualTerm(chart.ascendant,language)],[{en:'Moon sign and birth star',ta:'சந்திர ராசியும் நட்சத்திரமும்',hi:'चंद्र राशि और जन्म नक्षत्र',ml:'ചന്ദ്രരാശിയും ജന്മനക്ഷത്രവും',te:'చంద్ర రాశి, జన్మ నక్షత్రం'}[language],annualTerm(moon.sign,language)+' · '+localPoruthamValue(moon.nakshatra,language)+' · '+moon.pada]],[180,311]);});
 page('positions',base.positions,()=>{table([base.planet,base.sign,base.degrees,base.house],chart.rows.filter(r=>['Ascendant',...reading.facts.map(f=>f.planet)].includes(r.name)).map(r=>{const degree=((r.fullDegree%30)+30)%30,total=Math.round(degree*3600);return[annualTerm(r.name,language),annualTerm(r.sign,language),[Math.floor(total/3600),Math.floor(total%3600/60),total%60].map(n=>String(n).padStart(2,'0')).join(':'),String((['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'].indexOf(r.sign)-['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'].indexOf(chart.ascendant)+12)%12+1)];}),[125,145,125,96]);para(base.retro,{size:9.6});});
 pieces.push({key:'charts',title:base.charts,pdf:charts,count:charts.getPageCount()});
 page('jaimini',t('Jaimini reference calculations'),()=>{para(t(arudhaNote));table([base.name,base.sign,base.planet],jaimini.map(p=>[t(p.label),annualTerm(p.sign,language),annualTerm(p.lord,language)]),[200,160,131]);});
 for(const [i,chapter]of reading.chapters.entries())page('chapter-'+i,chapter.title,()=>{art(i%4===0?arts[type]:i%4===1?'shiva-annual':i%4===2?'wealth-perumal':'shiva-parvati-matching',105);const context=chapter.evidence.map(id=>annualFactText(reading.facts.find(f=>f.id===id),language,base));for(const[j,p]of chapter.paragraphs.entries()){if(j===chapter.paragraphs.length-2){const tail=chapter.paragraphs.slice(j).reduce((sum,p)=>sum+10+height(p),0)+height(base.facts,13,width,true)+context.reduce((sum,p)=>sum+10+height(p),0)+15;if(doc.y+tail>778&&tail<590){fresh();text(chapter.title,{size:17,b:true});}}para(p);}sub(base.facts,context);});
 page('timing',t('Dasha and Bhukti - dates and status'),()=>{para(t('As of')+' · '+date(timing.asOf),{color:gold});para(t(timingNote));sub(t('Mahadasha schedule'),[]);table([t('Period'),t('Start'),t('End boundary'),t('Status')],timing.major.map(p=>[annualTerm(p.major,language),date(p.start),date(p.end),t(p.status)]),[110,145,145,91]);sub(t('Current and upcoming Bhukti dates'),[]);table([t('Period'),t('Start'),t('End boundary'),t('Status')],timing.minor.map(p=>[annualTerm(p.major,language)+' / '+annualTerm(p.minor,language),date(p.start),date(p.end),t(p.status)]),[110,145,145,91]);});
 page('devotion',t(devotion.title),()=>{art('shiva-parvati-matching',105);for(const p of devotion.basis)para(t(p));if(devotion.temple){para(t(devotion.temple.title),{color:gold,b:true});doc.link(52,doc.y-45,width,45,devotion.temple.url);}para(t(devotion.region));sub(t(devotion.gemTitle),devotion.gemstone.map(t));para(t(devotion.note),{size:10});});
 let number=1;const sections=new Map();for(const piece of pieces){sections.set(piece.key,{first:number,last:number+piece.count-1});number+=piece.count;}
 const entries=pieces.filter(p=>p.key!=='cover'&&p.key!=='contents').map(p=>({key:p.key,label:p.title,page:sections.get(p.key).first}));const links=[];
 const tocStart=pageCount;page('toc-generated',base.contents,()=>{
  para(base.click,{size:10});
  function item(entry,{x=52,y=doc.y+6,w=width,size=10.1}={}){
   const h=Math.max(19,height(entry.label,size,w-36));if(y+h>778)throw new Error('The report contents page needs more space.');
   text(entry.label,{x,y,w:w-36,size});text(String(entry.page),{x:x+w-31,y,w:31,size,color:gold});doc.y=y+h;
   links.push({...entry,x,w,y,end:doc.y});return doc.y;
  }
  for(const entry of entries.filter(p=>!p.key.startsWith('chapter-')&&!['timing','devotion'].includes(p.key)))item(entry);
  para(t('Detailed chapters'),{size:12,b:true,color:gold});
  const chapters=entries.filter(p=>p.key.startsWith('chapter-')),half=Math.ceil(chapters.length/2);
  for(let i=0;i<half;i++){const y=doc.y+7,left=item(chapters[i],{x:52,y,w:235,size:9.8}),right=chapters[i+half]?item(chapters[i+half],{x:309,y,w:234,size:9.8}):left;doc.y=Math.max(left,right);}
  for(const entry of entries.filter(p=>['timing','devotion'].includes(p.key)))item(entry,{y:doc.y+10});
 });pieces.pop();pieces.find(p=>p.key==='contents').first=tocStart;
 doc.end();const generated=await PDFDocument.load(await done),output=await PDFDocument.create(),generatedPages=await output.copyPages(generated,generated.getPageIndices());
 for(const p of pieces){if(p.pdf){for(const chartPage of await output.copyPages(p.pdf,p.pdf.getPageIndices()))output.addPage(chartPage);}else for(let i=0;i<p.count;i++)output.addPage(generatedPages[p.first+i]);}
 const font=await embedReportLatin(output),count=output.getPageCount();output.getPages().forEach((p,i)=>p.drawText(`Astrovaish · ${i+1} / ${count}`,{x:52,y:27,size:8,font,color:rgb(.35,.39,.36)}));
 const contents=output.getPage(2);contents.node.set(PDFName.of('Annots'),output.context.obj(links.map(p=>output.context.register(output.context.obj({Type:'Annot',Subtype:'Link',Rect:[p.x,contents.getHeight()-p.end,p.x+p.w,contents.getHeight()-p.y],Border:[0,0,0],Dest:[output.getPage(p.page-1).ref,PDFName.of('Fit')]})))));
 output.setTitle('Astrovaish · '+t(titles[type]));output.setAuthor('Astrovaish');output.setCreator('Astrovaish');output.setProducer('Astrovaish');output.setSubject(reportEditions[type]);const pdf=Buffer.from(await output.save());await verifyReportBranding(pdf,signal);
 return{pdf,pages:count,formatVersion:reportEditions[type],sections:Object.fromEntries(sections),chapters:reading.chapters.length};
}
