import {registerReportBodyFonts} from './report-body-fonts.mjs';
import { makeVedicChartPages } from './vedic-chart-addon.mjs';
import PDFKit from 'pdfkit';
import { PDFDocument, PDFName } from 'pdf-lib';
import { fileURLToPath } from 'node:url';
import { duration, planetNames, signNames } from './kundli-timeline.mjs';
import { prokeralaTamilChapters, prokeralaTamilGuidance } from './prokerala-kundli-content.mjs';

export async function renderProkeralaPremium({profile,chart,details,schedule,marriage,numbers,providerPdf,born}) {
  const {name,birth,gender}=profile;
  const {from,to,periods}=schedule;
  const placements=[{planet:'Ascendant',...chart.ascendant},...chart.natal_planets];
  const chapters=prokeralaTamilChapters(chart,schedule,details,marriage);
  const source=await PDFDocument.load(providerPdf);
  const doc=new PDFKit({size:'A4',margin:0,autoFirstPage:false,bufferPages:true,info:{Title:name+' · ஆஸ்ட்ரோவைஷ் விரிவான ஜாதகம்',Author:'Astrovaish'}});
  registerReportBodyFonts(doc);
  const chunks=[];
  doc.on('data',chunk=>chunks.push(chunk));
  const finished=new Promise((resolve,reject)=>{doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);});
  const asset=file=>fileURLToPath(new URL('./assets/'+file,import.meta.url));
  doc.registerFont('Tamil',asset('fonts/NotoSansTamil-Regular.ttf'));
  doc.registerFont('Bold',asset('fonts/NotoSansTamil-Bold.ttf'));
  const ink='#382920', gold='#896026', muted='#685C53', line='#E7D9C4', cream='#FBF6EC';
  const colors=['#326A50','#806020','#984C46'];
  const labels=['சாதகம்','சீரான காலம்','கவனம் தேவை'];
  const left=55, width=485;
  let page=0;
  const toc=[];
  const links=[];
  const subsection=(text,x,y,opts={})=>doc.font(opts.bold?'Bold':'Tamil').fontSize(opts.size??11).fillColor(opts.color??ink)
    .text(text,x,y,{width:opts.width??width,align:opts.align??'left',lineGap:opts.lineGap??4});
  const rule=y=>doc.moveTo(left,y).lineTo(left+width,y).lineWidth(.65).stroke(line);
  const date=ms=>new Date(ms).toISOString().slice(0,10).split('-').reverse().join('-');
  const range=(a,b)=>`${date(a)} – ${date(b)}`;
  function newPage(title,subtitle,{size=22}={}){
    doc.addPage();page++;
    if(title===undefined)return;
    subsection('ASTROVAISH',left,41,{bold:true,color:gold,size:10});
    rule(64);rule(785);
    subsection(String(page).padStart(2,'0'),left,798,{align:'right',size:8,color:muted});
    if(title)subsection(title,left,85,{bold:true,size});
    if(subtitle)subsection(subtitle,left,doc.y+4,{size:10,color:muted});
  }
  function section(heading,body,y){
    doc.font('Bold').fontSize(12);
    const h=doc.heightOfString(heading,{width:width-28,lineGap:4})+14;
    doc.roundedRect(left,y,width,h,5).fill(cream);
    doc.rect(left,y+4,3,h-8).fill(gold);
    subsection(heading,left+13,y+6,{bold:true,size:12,color:gold,width:width-28});
    subsection(body,left,y+h+8,{size:10.5,lineGap:4});
    return doc.y+12;
  }
  newPage();
  doc.roundedRect(29,29,537,784,12).lineWidth(.7).stroke(line);
  subsection('A S T R O V A I S H',left,79,{align:'center',bold:true,color:gold,size:13});
  doc.image(asset('report/ganesha-cover.png'),223,111,{width:149});
  subsection('விரிவான வேத ஜாதகம்',left,305,{bold:true,align:'center',size:28});
  subsection(name,left,358,{align:'center',size:17,color:gold,lineGap:1});
  const birthRowsTop=Math.max(408,doc.y+11);
  const moon=placements.find(p=>p.planet==='Moon');
  const sun=placements.find(p=>p.planet==='Sun');
  const star=[details?.nakshatra?.name,details?.nakshatra?.pada?details.nakshatra.pada+'ஆம் பாதம்':''].filter(Boolean).join(' · ');
  const dob=new Intl.DateTimeFormat('ta-IN',{dateStyle:'long',timeZone:'UTC'}).format(born);
  const weekday=new Intl.DateTimeFormat('ta-IN',{weekday:'long',timeZone:'UTC'}).format(born);
  const time=[birth.hour,birth.min].map(part=>String(part).padStart(2,'0')).join(':');
  const offset=Math.round(Math.abs(birth.tzone)*60);
  const zone='UTC '+(birth.tzone<0?'−':'+')+[Math.floor(offset/60),offset%60].map(v=>String(v).padStart(2,'0')).join(':');
  const coverRows=[
    ['பிறந்த தேதி',dob],['பிறந்த நேரம்',time+' · '+zone],
    ['பிறந்த இடம்',birth.place],['பிறந்த கிழமை',weekday],
    ['சந்திர ராசி',signNames[moon.sign]],['லக்னம்',signNames[chart.ascendant.sign]],
    ['நட்சத்திரம்',star||'குறிப்பிடப்படவில்லை'],['சூரிய ராசி',signNames[sun.sign]],
    ['அயனாம்சம்','லஹிரி'],['பாலினம்',gender==='male'?'ஆண்':'பெண்'],
    ['அட்சரேகை / தீர்க்கரேகை',birth.lat+' / '+birth.lon]
  ];
  let coverY=birthRowsTop;
  for(let i=0;i<coverRows.length;i+=2){
    const rows=coverRows.slice(i,i+2);
    doc.font('Tamil').fontSize(10);
    const height=Math.max(43,...rows.map(([,value])=>24+doc.heightOfString(value,{width:218,lineGap:2})));
    rows.forEach(([label,value],j)=>{
      const x=left+j*249;
      doc.roundedRect(x,coverY,236,height,4).fill(cream);
      subsection(label,x+9,coverY+4,{color:gold,bold:true,size:9,width:218});
      subsection(value,x+9,coverY+20,{size:10,width:218,lineGap:2});
    });
    coverY+=height+7;
  }
  subsection('தனிப்பட்ட ஜாதக அறிக்கை',left,Math.max(750,coverY+8),{align:'center',size:9,color:muted});
  newPage('பிறப்புக் கட்டம்','லஹிரி அயனாம்சம் · தென்னிந்திய ராசிக் கட்டம்');
  const cells=['Pisces','Aries','Taurus','Gemini','Aquarius',null,null,'Cancer','Capricorn',null,null,'Leo','Sagittarius','Scorpio','Libra','Virgo'];
  const chartStart=83, chartTop=186, chartCell=107;
  doc.rect(chartStart+chartCell,chartTop+chartCell,2*chartCell,2*chartCell).fillAndStroke(cream,line);
  subsection('ராசிக் கட்டம்',chartStart+chartCell,chartTop+2*chartCell-11,{align:'center',width:2*chartCell,size:17,bold:true});
  for(const [i,sign] of cells.entries()){
    if(!sign)continue;
    const x=chartStart+i%4*chartCell,y=chartTop+Math.floor(i/4)*chartCell;
    doc.rect(x,y,chartCell,chartCell).fillAndStroke('#FFFFFF',line);
    subsection(signNames[sign],x+8,y+8,{width:92,bold:true,color:gold,size:10});
    const planets=placements.filter(p=>p.sign===sign).map(p=>planetNames[p.planet]);
    subsection(planets.join(' · '),x+8,y+31,{width:92,size:9,lineGap:3});
  }
  subsection('லக்னம் '+signNames[chart.ascendant.sign]+' · சந்திர ராசி '+signNames[moon.sign],left,649,{bold:true,size:11});
  subsection('வீட்டு எண்களும் கிரக நிலைகளும் பிறப்புக் கட்டத்தைக் காட்டுகின்றன.',left,690,{size:10,color:muted});
  newPage('பொருளடக்கம்','ஒரு தலைப்பைத் தேர்ந்தெடுத்து அந்தப் பகுதிக்குச் செல்லலாம்.');
  const index=page-1;
  const rulers=chart.derived_vedic_chart.houses.map(h=>h.lord);
  function rate(houses,period){
    const flags=planet=>{
      const h=placements.find(p=>p.planet===planet)?.house;
      const ruled=houses.filter(n=>rulers[n-1]===planet);
      const matches=houses.includes(h)||ruled.length>0;
      return {h,ruled,matches,caution:[6,8,12].includes(h)&&!houses.includes(h)};
    };
    const m=flags(period.major), s=flags(period.minor);
    const score=Number(m.matches)+2*Number(s.matches)-Number(m.caution)-2*Number(s.caution);
    const grade=score>=2?0:score<0?2:1;
    const evidence=(planet,f)=>`${planetNames[planet]} ${f.h}ஆம் வீட்டில்${f.ruled.length?`, ${f.ruled.join(', ')}ஆம் வீட்டு அதிபதி`:''}${f.caution?' (கவனக் குறி)':''}`;
    return {grade,score,reason:`${evidence(period.major,m)} · ${evidence(period.minor,s)}`};
  }
  function timelines(chapter,rows){
    const longest=Math.max(...rows.map(p=>p.end-p.start));
    for(let i=0;i<rows.length;i+=6){
      newPage(chapter.title+' · காலவரிசை',!chapter.marriage?range(from,to):'சாதகமான திருமணக் காலங்கள்',{size:18});
      let y=Math.max(159,doc.y+10);
      for(const p of rows.slice(i,i+6)){
        const {grade,reason}=!chapter.marriage?rate(chapter.houses,p):{grade:0,reason:'சந்திப்பு, திருமணப் பேச்சு அல்லது நிச்சயதார்த்தம் போன்ற நிகழ்வுகளுக்கான காலம்.'};
        rule(y);
        subsection(chapter.marriage?'திருமண நிகழ்வுக்கான காலம்':labels[grade],left+8,y+5,{size:10,bold:true,color:colors[grade],width:175});
        subsection(range(p.start,p.end),left+180,y+5,{align:'right',width:width-188,size:10,bold:true});
        subsection(`வயது ${duration(born,p.start,'ta')} – ${duration(born,p.end,'ta')}   ·   கால அளவு ${duration(p.start,p.end,'ta')}`,left+8,y+25,{size:9,color:muted,width:width-16});
        doc.roundedRect(left+8,y+49,245,5,2).fill(line);
        doc.roundedRect(left+8,y+49,245*(p.end-p.start)/longest,5,2).fill(colors[grade]);
        if(p.major&&p.minor)subsection(`${planetNames[p.major]} – ${planetNames[p.minor]}`,left+268,y+42,{align:'right',width:width-276,size:9,color:muted});
        subsection(reason,left+8,y+62,{width:width-16,size:9});
        y+=92;
      }
      subsection(!chapter.marriage?'நிறம் ஆஸ்ட்ரோவைஷ் வாசிப்பைக் குறிக்கிறது. பட்டையின் நீளம் கால அளவைக் காட்டுகிறது.':'பட்டையின் நீளம் கால அளவைக் காட்டுகிறது. வயது பிறந்த தேதியிலிருந்து கணக்கிடப்பட்டது.',left,744,{size:8,color:muted});
    }
  }
  for(const [i,chapter] of chapters.entries()){
    newPage(chapter.title,`அத்தியாயம் ${i+1} · ${chapter.subtitle}`);
    toc.push({title:chapter.title,target:page-1});
    let y=Math.max(150,doc.y+12);
    for(const [heading,body] of chapter.sections){
      const headingHeight=doc.font('Bold').fontSize(12).heightOfString(heading,{width:width-28,lineGap:4});
      const bodyHeight=doc.font('Tamil').fontSize(10.5).heightOfString(body,{width,lineGap:4});
      if(y+headingHeight+bodyHeight+36>765){
        newPage('');
        y=87;
      }
      y=section(heading,body,y);
    }
    if(chapter.marriage && !marriage.length){
      newPage('திருமணக் காலவரிசை');
      subsection('இந்தப் பிறப்புக் கணக்குக்கான அட்டவணையில் சாதகமான திருமணக் காலங்கள் கிடைக்கவில்லை.',left,155);
    }else if(chapter.houses)timelines(chapter,chapter.marriage?marriage:periods);
  }
  newPage('இஷ்ட தெய்வம், ரத்தினம், எண்கள்','வழிபாட்டு மரபும் தனிப்பட்ட விருப்பங்களும்',{size:20});
  toc.push({title:'இஷ்ட தெய்வம், ரத்தினம், எண்கள்',target:page-1});
  let personalY=Math.max(150,doc.y+13);
  for(const [heading,body] of prokeralaTamilGuidance(chart,numbers))personalY=section(heading,body,personalY);
  if(personalY>768)throw Error('The personal guidance page does not fit.');
  newPage('வாசிப்பு முறையும் பிறப்புக் கணக்குகளும்','காலவரிசையைப் புரிந்துகொள்ள');
  toc.push({title:'வாசிப்பு முறையும் பிறப்புக் கணக்குகளும்',target:page-1});
  let y=Math.max(152,doc.y+13);
  y=section('தேதி, வயது, பட்டை நீளம்','மகாதசை நீண்ட காலப்பகுதி. புக்தி என்பது அதற்குள் வரும் துணைக்காலம். தொழில், நிதி, உறவு ஆகிய காலவரிசைகள் '+range(from,to)+' வரையிலான தேதிகளை மட்டுமே காட்டுகின்றன. ஒரு புக்தி இந்த வரம்புக்கு முன்னரே தொடங்கியிருந்தால் அல்லது பின்னரும் தொடர்ந்தால், வரிசையில் தெரியும் தேதி அறிக்கையின் எல்லைத் தேதி. வயது பிறந்த தேதியிலிருந்து கணக்கிடப்படுகிறது. பட்டை நீளம் அந்த வரிசையின் கால அளவுக்கு ஏற்ப மாறும்.',y);
  y=section('நிறம் எப்படித் தீர்மானிக்கப்படுகிறது?', 'ஒரு கிரகம் அந்தப் பகுதிக்கான வீட்டில் இருந்தாலோ அதன் அதிபதியாக இருந்தாலோ தொடர்பு கணக்கில் சேரும். மகாதசை அதிபதிக்கு 1 புள்ளி, புக்தி அதிபதிக்கு 2 புள்ளிகள். அந்தப் பகுதிக்கான வீடுகளில் சேராத 6, 8 அல்லது 12ஆம் வீட்டில் இருந்தால் அதே அளவு கழிக்கப்படும். மொத்தம் 2 அல்லது அதற்கு மேல் பச்சை (சாதகம்), 0 அல்லது 1 பழுப்பு (சீரான காலம்), 0க்குக் கீழ் சிவப்பு (கவனம் தேவை).',y);
  const relationChapter=chapters.find(chapter=>chapter.houses?.join(',')==='4,5,7');
  const example=periods[0];
  const relationship=rate(relationChapter.houses,example);
  y=section('இந்த அறிக்கையிலிருந்தே ஓர் உதாரணம்',`${range(example.start,example.end)} உறவுக் காலவரிசையில் ${labels[relationship.grade]}. ${relationship.reason}. மொத்த மதிப்பெண் ${relationship.score}. தொழில் வாசிப்புக்கு 10, 6, 11ஆம் வீடுகள், நிதிக்கு 2, 11ஆம் வீடுகள், உறவுக்கு 4, 5, 7ஆம் வீடுகள் பயன்படுத்தப்படுகின்றன. அதனால் ஒரே தேதிக்கு வேறு பகுதியில் வேறு நிறம் வரலாம்.`,y);
  newPage('திருமணத் தேதிகளும் பின்னிணைப்பும்','வாசிப்பு முறை · தொடர்ச்சி');
  y=Math.max(152,doc.y+13);
  y=section('திருமண நிகழ்வுகளுக்கான காலங்கள்','திருமண அட்டவணையில் வரும் பச்சைப் பட்டைகள் சந்திப்பு, திருமணப் பேச்சு, நிச்சயதார்த்தம் போன்ற நிகழ்வுகளுக்கான காலங்களைக் காட்டுகின்றன. உறவின் தரத்தை மதிப்பிட உறவுக் காலவரிசையும் பிறப்புக் கட்ட வாசிப்பும் தனியே உள்ளன. திருமண அட்டவணை மற்றும் தசை அட்டவணை தனித்தனியாகக் கணக்கிடப்படுவதால் தொடக்க அல்லது முடிவுத் தேதிகள் சற்றே மாறலாம்.',y);
  section('பின்னிணைப்பில் எதைப் பார்க்கலாம்?', 'பிறப்புக் கட்டத்தையும் நவாம்சத்தையும் பார்க்க ராசி மற்றும் நவாம்சப் பக்கங்களுக்குச் செல்லுங்கள். ஒரு வரிசையின் கிரக நிலையைச் சரிபார்க்க கிரக நிலைகள் அட்டவணையையும், முழுப் புக்தித் தேதிக்குத் தசை அட்டவணையையும் பாருங்கள். யோகங்கள், தோஷங்கள், ஏழரை சனி, வர்க்கக் கட்டங்கள், அஷ்டகவர்க்கம், கிரக பலம் ஆகியவற்றுக்கான விரிவான கணக்குகளும் பின்னிணைப்பில் உள்ளன.',y);

  doc.switchToPage(index);
  for(const [i,item] of toc.entries()){
    const y=168+i*62;
    doc.roundedRect(left,y,width,53,6).fill(cream);
    subsection(item.title,left+14,y+16,{width:width-70,bold:true,size:12});
    subsection(String(item.target+1),left+width-60,y+16,{align:'right',width:44,color:gold,size:11});
    links.push({y,target:item.target});
  }
  doc.end();
  const output=await PDFDocument.load(await finished);
  if(output.getPageCount()!==page)throw Error('Unexpected page break.');
  if (profile.chartLayout==='north') {
    const rendered=await makeVedicChartPages([{
      name,ascendant:chart.ascendant.sign,rows:placements.map(({planet,sign})=>({name:planet,sign}))
    }],'north','ta');
    const [birthChart]=await output.copyPages(rendered,[0]);
    output.removePage(1);
    output.insertPage(1,birthChart);
  }
  const indexPage=output.getPage(index);
  const annotations=output.context.obj([]);
  indexPage.node.set(PDFName.of('Annots'),annotations);
  for(const {y,target} of links)annotations.push(output.context.register(output.context.obj({
    Type:PDFName.of('Annot'),Subtype:PDFName.of('Link'),Rect:[left,indexPage.getHeight()-y-55,left+width,indexPage.getHeight()-y],
    Border:[0,0,0],Dest:[output.getPage(target).ref,PDFName.of('Fit')]
  })));
  for(const original of await output.copyPages(source,source.getPageIndices().slice(1)))output.addPage(original);
  return {pdf:Buffer.from(await output.save()),pages:output.getPageCount()};
}
