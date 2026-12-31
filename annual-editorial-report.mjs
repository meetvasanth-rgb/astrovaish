import {fileURLToPath} from 'node:url';
import PDFKit from 'pdfkit';
import {PDFDocument,StandardFonts,rgb,PDFName} from 'pdf-lib';
import {loadDivineAnnualReading} from './divine-annual-report.mjs';
import {annualHoroscopeCharts,annualChartReading,annualCopy} from './annual-horoscope.mjs';
import {annualDashaTiming} from './annual-dasha-temples.mjs';
import {loadVedicBirthCharts,divisionalCharts,makeVedicChartPages} from './vedic-chart-addon.mjs';
import {writeAnnualEditorial,annualFormatVersion} from './annual-editorial.mjs';
import {annualEditorialCopy,annualFactText,annualTerm} from './annual-editorial-copy.mjs';
import {registerReportBodyFonts,reportBodyFonts,writeReportText} from './report-body-fonts.mjs';
import {drawReportBadge} from './pdf-report-brand.mjs';
import {translateKundliProse} from './kundli-translation.mjs';
import {respectfulTamil,usableReportTranslation} from './report-language.mjs';
import {verifyReportBranding} from './divine-life-report.mjs';
import {annualMonthlySnapshots} from './annual-monthly-context.mjs';

const asset=name=>fileURLToPath(new URL('./assets/report/vedic-life/'+name+'.jpg',import.meta.url));
const ink='#384a4e',gold='#93632d',rule='#d9cebb',width=491;
const keys=['work','money','family','wellbeing','emotions'];
const panchangLabels={
  en:['Tithi','Yoga','Nakshatra','Karana','Birth Moon sign','Sign lord','Pada','Ascendant','Ascendant lord'],
  ta:['திதி','யோகம்','நட்சத்திரம்','கரணம்','சந்திர ராசி','ராசி அதிபதி','பாதம்','லக்னம்','லக்ன அதிபதி'],
  hi:['तिथि','योग','नक्षत्र','करण','चंद्र राशि','राशि स्वामी','पाद','लग्न','लग्न स्वामी'],
  ml:['തിഥി','യോഗം','നക്ഷത്രം','കരണം','ചന്ദ്രരാശി','രാശിനാഥൻ','പാദം','ലഗ്നം','ലഗ്നാധിപൻ'],
  te:['తిథి','యోగం','నక్షత్రం','కరణం','చంద్ర రాశి','రాశ్యధిపతి','పాదం','లగ్నం','లగ్నాధిపతి']
};
const script={ta:/\p{Script=Tamil}/u,hi:/\p{Script=Devanagari}/u,ml:/\p{Script=Malayalam}/u,te:/\p{Script=Telugu}/u};
export function annualPeriodLabel(period,language){
  const format=new Intl.DateTimeFormat(language+'-IN',{month:'long',timeZone:'UTC'});
  const month=index=>format.format(new Date(Date.UTC(2027,index,1)));
  return (period.first===period.last?month(period.first):month(period.first)+' - '+month(period.last))+' 2027';
}

export async function createAnnualEditorialReport(profile,language,{signal,env=process.env,request=fetch,onSource,annualSource,canonicalReading}={}){
  const [source,[chart],phases,timing,snapshots]=await Promise.all([
    loadDivineAnnualReading(profile,{signal,env,request,onSource,annualSource}),
    loadVedicBirthCharts(profile,env,request),
    annualHoroscopeCharts(profile,{signal,env,fetchImpl:request}),
    annualDashaTiming(profile,language,env,request),
    annualMonthlySnapshots(profile,{signal,env,request})
  ]);
  const editorial=await writeAnnualEditorial(source,chart,language,{signal,env,request,snapshots,canonicalReading});
  const panchang=[];
  for(const [index,[,value]] of source.supporting[0].rows.entries()){
    let local=annualTerm(value,language);
    if(language!=='en'&&local===value&&/[A-Za-z]/.test(value)){
      local=await translateKundliProse(value,{key:env.SARVAM_API_KEY,signal,fetchImpl:request,language,native:['ml','te'].includes(language)});
      if(!usableReportTranslation(value,local)||!script[language].test(local))throw new Error('The report translation could not complete the Panchang.');
    }
    panchang.push([panchangLabels[language][index],local]);
  }
  return renderAnnualEditorialReport({profile,language,source,chart,phases,timing,editorial,panchang,signal});
}

export async function renderAnnualEditorialReport({profile,language,source,chart,phases,timing,editorial,panchang,signal}){
  const c=annualEditorialCopy(language),layout=profile.chartLayout??'south';
  const font=reportBodyFonts[language];
  const months=editorial.months;
  if(!font||!['south','north'].includes(layout)||editorial.periods.length!==12||months?.length!==12||
    months.some((m,i)=>m.id!==i||m.first!==i||m.last!==i)||editorial.periods.some((p,i)=>p.id!==i))throw new Error('The report format could not be prepared.');
  const dates=new Intl.DateTimeFormat(language+'-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const stamp=value=>new Intl.DateTimeFormat(language+'-IN',{day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'UTC'}).format(new Date(value+'Z'));
  const birthDate=dates.format(new Date(Date.UTC(profile.birth.year,profile.birth.month-1,profile.birth.day)));
  const birthTime=String(profile.birth.hour).padStart(2,'0')+':'+String(profile.birth.min).padStart(2,'0');
  const offset=profile.birth.tzone;
  const zone=`UTC${offset<0?'-':'+'}${String(Math.floor(Math.abs(offset))).padStart(2,'0')}:${String(Math.round(Math.abs(offset)%1*60)).padStart(2,'0')}`;
  const boundary=phases.at(-1).start;
  const annualCharts=phases.map(phase=>{
    const {rows}=annualChartReading(phase,language);
    return {name:profile.name,rows,ascendant:rows[0].sign,title:annualCopy[language][4],subtitle:phase.start===boundary?c.fromReturn:c.beforeReturn};
  });
  const charts=await makeVedicChartPages([chart,...divisionalCharts(chart,[9,10,2]),...annualCharts],layout,language,{branded:true});
  const doc=new PDFKit({size:'A4',margin:52,autoFirstPage:false});
  registerReportBodyFonts(doc);
  doc.registerFont('AnnualTamilBold',fileURLToPath(new URL('./assets/fonts/NotoSansTamil-Bold.ttf',import.meta.url)));
  const bold={ta:'AnnualTamilBold',ml:'MalayalamBold',te:'TeluguBold'}[language]??font;
  const chunks=[];
  const ready=new Promise((resolve,reject)=>{doc.on('data',p=>chunks.push(p));doc.once('end',()=>resolve(Buffer.concat(chunks)));doc.once('error',reject);});
  let generatedCount=0;
  doc.on('pageAdded',()=>generatedCount++);
  const pieces=[];
  let current;
  function face(text,b=false){return /^[\x20-\x7E]+$/.test(text)?'ReportLatin':b?bold:font;}
  function fresh(){
    signal?.throwIfAborted();doc.addPage();drawReportBadge(doc,52);
    doc.moveTo(52,88).lineTo(543,88).lineWidth(.7).strokeColor(rule).stroke();doc.y=105;
  }
  function text(value,{size=11.2,b=false,color=ink,x=52,y=doc.y,w=width,gap=3.5,link,align='left'}={}){
    value=String(value);if(language==='ta')value=respectfulTamil(value);
    doc.font(face(value,b)).fontSize(size);
    const height=doc.heightOfString(value,{width:w,lineGap:gap});
    if(height>650)throw new Error('The report paragraph is too long to display.');
    if(y+height>778){
      if(current.fixed)throw new Error('The report could not fit its '+current.key+' page.');
      fresh();text(current.title,{size:19,b:true});y=doc.y+15;
    }
    doc.font(face(value,b)).fontSize(size).fillColor(color);
    writeReportText(doc,value,x,y,{width:w,lineGap:gap,align,...(link?{link}:{} )});
  }
  function section(heading,paragraphs,{size=11.2,headingSize=12.6}={}){
    paragraphs=Array.isArray(paragraphs)?paragraphs:[paragraphs];
    doc.font(face(heading,true)).fontSize(headingSize);
    const headingHeight=doc.heightOfString(heading,{width,lineGap:3.5});
    if(doc.y+headingHeight+55>770&&!current.fixed){fresh();text(current.title,{size:19,b:true});}
    text(heading,{y:doc.y+10,size:headingSize,b:true,color:gold});
    for(const p of paragraphs)text(p,{y:doc.y+6,size});
  }
  const textHeight=(value,size,b=false)=>{doc.font(face(value,b)).fontSize(size);return doc.heightOfString(value,{width,lineGap:3.5});};
  const blockHeight=(heading,paragraphs,size=11.2,headingSize=12.6)=>10+textHeight(heading,headingSize,true)+[paragraphs].flat().reduce((sum,p)=>sum+6+textHeight(p,size),0);
  function continuation(heading){fresh();text(current.title,{size:19,b:true});text(heading,{y:doc.y+9,size:11.4,color:gold});}
  function forecastTopic(heading,paragraphs,size,tailHeight){
    section(heading,[]);
    for(const [i,p]of paragraphs.entries()){
      const height=textHeight(p,size)+6;
      if(i===paragraphs.length-1&&doc.y+height+tailHeight>778&&height+tailHeight<590)continuation(heading);
      text(p,{y:doc.y+6,size});
    }
  }
  function row(values,{header=false,widths}={}){
    const sizes=values.map((v,i)=>{doc.font(face(v,header)).fontSize(11);return doc.heightOfString(v,{width:(widths?.[i]??width/values.length)-14,lineGap:3.5});});
    const h=Math.max(...sizes)+16;
    if(doc.y+h+9>778){if(current.fixed)throw new Error('The report table is too long.');fresh();text(current.title,{size:19,b:true});}
    const y=doc.y+9;let x=52;
    values.forEach((value,i)=>{const w=widths?.[i]??width/values.length;text(value,{x,y,w:w-14,size:11,b:header,color:header?gold:ink});x+=w;});
    doc.y=y+h;doc.moveTo(52,doc.y).lineTo(543,doc.y).lineWidth(.5).strokeColor(rule).stroke();
  }
  function page(key,title,render,{subtitle,art,artHeight=125,fixed=false}={}){
    current={key,title,first:generatedCount,fixed};fresh();text(title,{size:language==='en'?24:22,b:true});
    if(subtitle)text(subtitle,{y:doc.y+7,size:11.4,color:gold});
    if(art){const y=doc.y+12;doc.image(asset(art),52,y,{fit:[width,artHeight],align:'center',valign:'center'});doc.y=y+artHeight+8;}
    render();current.count=generatedCount-current.first;pieces.push({...current});
  }
  page('cover',annualCopy[language][0],()=>{
    const y=doc.y+20;doc.image(asset('ganesha-annual-cover'),52,y,{fit:[width,330],align:'center',valign:'center'});doc.y=y+350;
    text(profile.name,{size:18,b:true});text(c.time+' · '+birthDate+' · '+birthTime,{y:doc.y+10,size:11.5});
    text(profile.birth.place,{y:doc.y+8});text(c[layout],{y:doc.y+14,color:gold});text(c.noGuarantee,{y:doc.y+12,size:9.8});
  },{fixed:true});
  page('summary',c.summary,()=>{
    const height=(value,size,b=false)=>{doc.font(face(value,b)).fontSize(size);return doc.heightOfString(value,{width,lineGap:3.5});};
    let size=10.8;
    while(size>9.5&&keys.reduce((sum,key)=>sum+16+height(c[key],12.2,true)+height(editorial.summary[key],size),0)+height(c.noGuarantee,9.8)+12>778-doc.y)size-=.2;
    for(const key of keys)section(c[key],editorial.summary[key],{size,headingSize:12.2});
    text(c.noGuarantee,{y:doc.y+12,size:9.8,color:'#626866'});
  },{subtitle:profile.name,fixed:true});
  pieces.push({key:'contents',title:c.contents,count:1});
  page('method',c.method,()=>{
    row([c.ayanamsa,c.lahiri]);row([c.zodiac,c.houses]);row([c[layout],c.dasha]);
    row([c.time,birthDate+' · '+birthTime]);row([c.place,profile.birth.place+' · '+zone]);
    section(c.facts,c.methodFacts,{size:10.6});section(c.calendar,c.methodPeriods,{size:10.6});section(c.wellbeing,c.medical,{size:10.6});
  });
  page('calendar',c.calendar,()=>{
    section(c.calculated,[]);
    // Every Bhukti has its own exact date range. No event dates are invented by the writer.
    for(const period of timing.periods)row([period.date,period.title],{widths:[265,226]});
    row([stamp(boundary),c.return],{widths:[265,226]});
    section(c.highlights,[]);
    for(const h of editorial.highlights)row([annualPeriodLabel(months[h.id],language),h.note],{widths:[155,336]});
  });
  pieces.push({key:'charts',title:c.charts,pdf:charts,count:charts.getPageCount()});
  page('annual',c.annual,()=>{
    section(c.annual,c.varshphal);text(c.return+' · '+stamp(boundary),{y:doc.y+12,color:gold});section(c.charts,c.divisions);
  },{art:'shiva-annual'});
  page('birth',c.birth,()=>{
    row([c.name,profile.name]);row([c.time,birthDate+' · '+birthTime]);row([c.place,profile.birth.place+' · '+zone]);
    for(const values of panchang)row(values);
  });
  page('positions',c.positions,()=>{
    const widths=[140,135,126,90];row([c.planet,c.sign,c.degrees,c.house],{header:true,widths});
    for(const [planet,sign,degrees,house]of source.supporting[1].rows.slice(1)){
      const retro=planet.endsWith('(R)'),name=planet.replace(' (R)','');
      const retroLabel={en:'R',ta:'வ',hi:'व',ml:'വ',te:'వ'}[language];
      row([annualTerm(name,language)+(retro?' ('+retroLabel+')':''),annualTerm(sign,language),degrees,house],{widths});
    }
    text(c.retro,{y:doc.y+14,size:10.4});
  });
  page('foundation',c.foundation,()=>{
    text(c.ascendant+' · '+annualTerm(chart.ascendant,language),{y:doc.y+12,size:15,color:gold});
    for(const fact of editorial.facts)row([annualTerm(fact.planet,language),
      annualTerm(fact.sign,language)+' · '+c.house+' '+fact.house+(fact.rules.length?' · '+c.rules+' '+fact.rules.join(', '):'')],{widths:[125,366]});
  });
  for(const [i,period]of editorial.periods.entries()){
    const label=annualPeriodLabel(months[i],language);
    const evidence=key=>period.evidence[key].map(id=>annualFactText([...editorial.facts,...months[i].monthlyFacts].find(f=>f.id===id),language,c,{compact:true})).join(' | ');
    const reference=c.monthlyReference+' · '+dates.format(new Date(Date.UTC(2027,i,15)))+' · 12:00 ('+zone+')';
    const context=key=>section(c.facts,[evidence(key),reference],{size:9.4,headingSize:11.5});
    const contextHeight=key=>blockHeight(c.facts,[evidence(key),reference],9.4,11.5);
    page('work-'+i,label,()=>{forecastTopic(c.work,period.work,11.2,contextHeight('work'));context('work');},{subtitle:c.work,art:'shiva-annual'});
    page('money-'+i,label,()=>{forecastTopic(c.money,period.money,11.2,contextHeight('money'));context('money');},{subtitle:c.money,art:'wealth-perumal'});
    page('family-'+i,label,()=>{
      // Hind Guntur's taller line metrics need a smaller nominal point size.
      const familySize=language==='te'?9.8:11,wellbeingSize=language==='te'?9.7:10.8;
      const tail=blockHeight(c.wellbeing,period.wellbeing,wellbeingSize)+blockHeight(c.emotions,period.emotions,wellbeingSize)+contextHeight('family');
      forecastTopic(c.family,period.family,familySize,tail);
      if(doc.y+tail>778&&tail<590)continuation(c.family);
      section(c.wellbeing,period.wellbeing,{size:wellbeingSize});section(c.emotions,period.emotions,{size:wellbeingSize});context('family');
    },{subtitle:c.family,art:'shiva-parvati-matching',artHeight:72});
  }
  page('timing',timing.title,()=>{
    text(timing.intro,{y:doc.y+12});
    for(const period of timing.periods){section(period.title,period.date);section(timing.templesLabel,[]);
      for(const t of period.temples)text(t.planet+' · '+t.title,{y:doc.y+9,link:t.url});}
  });
  let n=1;const map=new Map();
  for(const piece of pieces){map.set(piece.key,{first:n,last:n+piece.count-1});n+=piece.count;}
  const entries=[...['summary','method','calendar','charts','annual','birth','positions','foundation'].map(key=>[c[key],key]),
    ...months.map((p,i)=>[annualPeriodLabel(p,language),'work-'+i]),[timing.title,'timing']];
  const links=[];
  page('toc-generated',c.contents,()=>{
    text(c.click,{y:doc.y+8,size:10.5,color:'#626866'});
    function item([label,key],{x=52,y=doc.y+6,w=width,size=10.5}={}){
      const target=map.get(key),last=key.startsWith('work-')?map.get('family-'+key.split('-')[1]).last:target.last;
      const value=target.first+(last===target.first?'':' - '+last);
      text(label,{x,y,w:w-61,size});const bottom=doc.y;
      text(value,{x:x+w-55,y,w:55,size,color:gold,align:'right'});doc.y=Math.max(bottom,doc.y)+3;
      doc.moveTo(x,doc.y).lineTo(x+w,doc.y).lineWidth(.4).strokeColor(rule).stroke();
      links.push({x,w,y,end:doc.y,page:target.first});return doc.y;
    }
    for(const entry of entries.slice(0,8))item(entry);
    text(c.monthlyChapters,{y:doc.y+11,size:11.8,b:true,color:gold});doc.y+=3;
    for(let row=0;row<6;row++){
      const y=doc.y+6;
      const left=item(entries[8+row],{x:52,y,w:235,size:10.2});
      const right=item(entries[14+row],{x:309,y,w:234,size:10.2});
      doc.y=Math.max(left,right);
    }
    item(entries.at(-1),{y:doc.y+11});
  },{fixed:true});
  const toc=pieces.pop();Object.assign(pieces.find(p=>p.key==='contents'),{first:toc.first});
  doc.end();const generated=await PDFDocument.load(await ready),output=await PDFDocument.create();
  // Copy once so all editorial pages share font/image resources.
  const generatedPages=await output.copyPages(generated,generated.getPageIndices());
  for(const piece of pieces){
    if(piece.pdf){for(const p of await output.copyPages(piece.pdf,piece.pdf.getPageIndices()))output.addPage(p);}
    else for(let i=0;i<piece.count;i++)output.addPage(generatedPages[piece.first+i]);
  }
  const count=output.getPageCount();
  if(map.get('summary').first!==2||map.get('contents').first!==3)throw new Error('The report opening pages could not be verified.');
  const footer=await output.embedFont(StandardFonts.Helvetica);
  output.getPages().forEach((p,i)=>p.drawText(`Astrovaish · ${i+1} / ${count}`,{x:52,y:27,size:8,font:footer,color:rgb(.35,.39,.36)}));
  const contents=output.getPage(2);
  contents.node.set(PDFName.of('Annots'),output.context.obj(links.map(({x,w,y,end,page})=>output.context.register(output.context.obj({Type:'Annot',Subtype:'Link',Rect:[x,contents.getHeight()-end,x+w,contents.getHeight()-y],Border:[0,0,0],Dest:[output.getPage(page-1).ref,PDFName.of('Fit')]})))));
  output.setTitle('Astrovaish · '+annualCopy[language][0]);output.setAuthor('Astrovaish');output.setCreator('Astrovaish');output.setProducer('Astrovaish');
  output.setSubject(annualFormatVersion);
  const pdf=Buffer.from(await output.save());await verifyReportBranding(pdf,signal);
  return {pdf,pages:count,formatVersion:annualFormatVersion,sections:Object.fromEntries(map),periods:12};
}
