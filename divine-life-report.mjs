import { registerReportBodyFonts, reportBodyFonts } from './report-body-fonts.mjs';
import PDFKit from 'pdfkit';
import { PDFDocument } from 'pdf-lib';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { dateLabel, planetNames, signNames } from './kundli-timeline.mjs';
import { assessTempleChart, weeklyTempleVisit } from './temple-guidance.mjs';
import { gemstoneReply } from './gemstone-guidance.mjs';
import { startDivineLife, refreshDivineWealth, downloadDivineWealth } from './wealth-report.mjs';
import { nakshatraFromLongitude, prokeralaBirthParams, prokeralaGet, prokeralaPlanetRows } from './prokerala.mjs';
import { dashaDate } from './ai-chat.mjs';
import { taStar } from './rahu-ketu-report.mjs';
import { tamilDoshaRemedies } from './tamil-dosha-remedies.mjs';

const asset = path => fileURLToPath(new URL('./assets/'+path,import.meta.url));
const compact = text => text.replace(/[\s\0]/g,'').normalize('NFC');
const signs = Object.keys(signNames);
const rulers = ['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
const textPlanet = new Map(Object.entries(planetNames).map(([name,ta])=>[compact(ta),name]));
for(const [ta,name] of Object.entries({'ெசவ்வாய்':'Mars','சந்தரன்':'Moon','ேகது':'Ketu','சுக்ரன்':'Venus','சுக்கரன்':'Venus','சூர்யன்':'Sun'}))textPlanet.set(ta,name);
const textSign=new Map(Object.entries(signNames).map(([name,ta])=>[compact(ta),name]));
for(const [ta,name] of Object.entries({'ேமஷம்':'Aries','மதுனம்':'Gemini','கன்ன':'Virgo','வருச்சகம்':'Scorpio','மீ னம்':'Pisces'}))textSign.set(compact(ta),name);
const datePattern = /\b\d{1,2}\/\d{1,2}\/\d{4}\b/g;
const dateValue = date => {
  const [day,month,year]=date.split('/').map(Number);
  const ms=Date.UTC(year,month-1,day);
  const parsed=new Date(ms);
  return parsed.getUTCDate()===day && parsed.getUTCMonth()===month-1 ? ms : NaN;
};
const label = ms => dateLabel(ms,'ta');

// Some Tamil PDFs return the vowel sign before the letter or omit a vowel.
// Compare heading words by their base letters, including across line breaks.
const headingKey = text => compact(text).replace(/[\u0bbe-\u0bcd\u0bd7]/g,'');
const sectionPatterns = {
  forecast: /நடபபணட|நடபபவரட|மனனறவபப|மனனற(?!ந)(?:பலன|கணபப)|ஆணடபலன|ஆணடகணபப/,
  periods: /சதகமனகலஙகள|அதரஷடமனகலஙகள|சதககலஙகள|வரவரககம.*கலம|எதரவரம.*கலம/,
  timeline: /தச.*கலவரச|வழகககடடஙகள/,
  career: /^(?:தழலம|தழலமறறம|பணவழகக)/,
  wealth: /^சலவம.*நத|^வரமனமம.*நத/,
  relationships: /^தரமணம.*உறவ/
};

function findLifeSection(pages,type) {
  return pages.findIndex((rows,index)=>{
    if(index<2||!rows.length)return false;
    const first=rows[0];
    const second=rows[1];
    const heading=first.text+(second&&first.y-second.y<32&&second.size>first.size*.85?second.text:'');
    return sectionPatterns[type].test(headingKey(heading));
  });
}

export async function readPages(bytes,signal,{includePositions=false,maxPages=Infinity}={}) {
  const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task=getDocument({data:Uint8Array.from(bytes),isEvalSupported:false,useSystemFonts:false,verbosity:0});
  try {
    const pdf=await task.promise;
    if (pdf.numPages>maxPages) throw new RangeError(`Use a PDF with ${maxPages} pages or fewer.`);
    const pages=[];
    for(let n=1;n<=pdf.numPages;n++){
      signal?.throwIfAborted();
      const page=await pdf.getPage(n);
      const rows=new Map();
      for(const item of (await page.getTextContent()).items){
        if(!item.str?.trim())continue;
        const y=Math.round(item.transform[5]);
        const baseline=[y,y-1,y+1].find(value=>rows.has(value))??y;
        if(!rows.has(baseline))rows.set(baseline,[]);
        rows.get(baseline).push(item);
      }
      pages.push([...rows].sort(([a],[b])=>b-a).map(([y,items])=>({
        y, size:Math.max(...items.map(item=>item.height||0)),text:items.map(item=>item.str).join(' ').replaceAll('\0',''),
        ...(includePositions ? {items:items.map(item=>({text:item.str,x:item.transform[4]})).sort((a,b)=>a.x-b.x)} : {}),
        columns:(from,to)=>compact(items.filter(item=>item.transform[4]>=from&&item.transform[4]<to).map(item=>item.str).join(''))
      })));
    }
    return pages;
  } finally { await task.destroy(); }
}

const forecasts = {
  Moon:['வீட்டுக்கும் வேலைக்கும் நேரத்தைப் பகிர்வது இந்த மாதத்தின் முக்கிய கவனம். குடும்பத்துடன் பகிரும் நேரத்தையும் ஓய்வு நேரத்தையும் வார அட்டவணையில் முன்பே ஒதுக்குங்கள்.','குடும்பப் பொறுப்புகள்'],
  Mars:['ஒரு புதிய முயற்சியைத் தேர்ந்து, அதன் பணிச்சுமை, செலவு, முடிக்கும் தேதியை முன்பே வரையறுக்கவும்.','முயற்சியும் செயல்பாடும்'],
  Rahu:['புதிய வேலை அல்லது கூட்டுத் திட்டத்தைச் சிறிய அளவில் சோதியுங்கள். அடுத்த கட்டத்துக்கு முன் ஒவ்வொருவரின் பங்களிப்பையும் தெளிவுபடுத்துங்கள்.','புதிய தொடர்புகளும் முயற்சிகளும்'],
  Saturn:['தொடர்ந்து தாமதமாகும் ஒரு பணியைத் தேர்ந்தெடுத்து அதன் நடைமுறையைச் சீரமைக்கவும். கூடுதல் பொறுப்பை ஏற்கும் முன் நேரமும் ஆதரவும் போதுமா என்று பாருங்கள்.','பணி ஒழுங்கும் பொறுப்புகளும்'],
  Mercury:['முக்கிய உரையாடல்கள், பணம் வரவேண்டிய தேதிகள், ஒப்புக்கொண்ட நிபந்தனைகளை ஒரே இடத்தில் பதிவு செய்யுங்கள்.','தொடர்பும் ஒப்பந்தங்களும்'],
  Jupiter:['தொடர விரும்பும் ஒரு திறன் அல்லது பயிற்சியைத் தேர்ந்தெடுத்து அதன் நேரம், செலவு, பயன்பாட்டை எழுதிப் பாருங்கள்.','கற்றலும் நீண்டகாலத் திட்டமும்'],
  Venus:['பகிர்ந்த செலவுகள், குடும்ப நேரம், விருப்பச் செலவுகள் ஆகியவற்றை முன்கூட்டியே பேசித் தீர்மானியுங்கள்.','உறவுகளும் பகிர்ந்த செலவுகளும்'],
  Sun:['உங்கள் பொறுப்பு எங்கு தொடங்குகிறது, எந்த முடிவுகளை நீங்கள் எடுக்க முடியும் என்பதைத் தெளிவுபடுத்துங்கள்.','தலைமையும் பொறுப்பும்'],
  Ketu:['பயன் குறைந்த ஒரு பொறுப்பைத் தேர்ந்து எளிமைப்படுத்துங்கள். அதை மாற்றும்போது ஏற்கெனவே கொடுத்த வாக்குறுதிகளைக் கணக்கில் கொள்ளுங்கள்.','நிலுவைப் பொறுப்புகளும் மாற்றமும்']
};
const houseFocus=['தனிப்பட்ட முன்னுரிமைகள்','வருமானமும் குடும்பச் செலவும்','தொடர்பும் திறன் வளர்ச்சியும்','வீடும் குடும்பப் பொறுப்புகளும்','கல்வியும் படைப்பாற்றலும்','அன்றாடப் பணியும் ஓய்வு நேரமும்','ஒப்பந்தங்களும் கூட்டாண்மையும்','கூட்டுப் பணமும் நிலுவைப் பொறுப்புகளும்','கற்றலும் பயணமும்','தொழில் பொறுப்புகள்','தொடர்புகளும் வருமான வளர்ச்சியும்','ஓய்வும் மறைமுகச் செலவுகளும்'];

function chartStar(row) {
  if (!row || !signs.includes(row.sign)) return {};
  if (row.nakshatra && Number.isInteger(row.pada) && row.pada>=1 && row.pada<=4){
    return {nakshatra:row.nakshatra,pada:row.pada};
  }
  const {normDegree,fullDegree}=row;
  return nakshatraFromLongitude(Number.isFinite(fullDegree) ? fullDegree
    : Number.isFinite(normDegree) ? signs.indexOf(row.sign)*30+normDegree : null);
}

export async function reviseDivineLife(bytes,profile,{now=Date.now(),signal,verifiedChart,loadChart,loadPeriods}={}) {
  const pages=await readPages(bytes,signal);
  const remedies=tamilDoshaRemedies(pages.slice(2).map(rows=>rows.map(row=>row.text).join('\n')));
  const source=await PDFDocument.load(bytes);
  const title = index => compact(pages[index]?.[0]?.text??'');
  const periodsIndex=findLifeSection(pages,'periods');
  const forecastIndex=findLifeSection(pages,'forecast');
  const chartInPdf=pages.map(rows=>rows.flatMap(row=>{
    const name=textPlanet.get(row.columns(30,100));
    const sign=textSign.get(row.columns(119,190));
    const degree=row.text.match(/(\d{1,2})[°º]\s*(\d{1,2})['′]\s*(\d{1,2})["″]/);
    return name&&sign&&degree?[{name,sign,normDegree:+degree[1]+degree[2]/60+degree[3]/3600}]:[];
  })).find(rows=>new Set(rows.map(row=>row.name)).size===10);
  const chart=verifiedChart??chartInPdf??await loadChart?.();
  const asc=chart?.find(row=>row.name==='Ascendant'&&signs.includes(row.sign));
  const moon=chart?.find(row=>row.name==='Moon'&&signs.includes(row.sign));
  const birthStar=chartStar(moon);
  const lagnaStar=chartStar(asc);
  const temple=assessTempleChart(chart);
  if(!asc||!moon||!temple||!birthStar.nakshatra||!lagnaStar.nakshatra)
    throw new Error('DivineAPI returned a chart that could not be verified for personal guidance.');
  const house = name => {
    const planet=chart.find(row=>row.name===name);
    return planet ? (signs.indexOf(planet.sign)-signs.indexOf(asc.sign)+12)%12+1 : null;
  };
  const periodRows=pages.slice(2).flat();
  let periods=[...new Map(periodRows.flatMap(row=>{
    const dates=row.text.match(datePattern);
    const head=compact(row.text.replace(/^\s*\d+\s*\.\s*/,'').split(/[(:]/)[0]);
    const names=head.split(/[-–]/).map(word=>textPlanet.get(word.replace(/அந்தர்தைச$|அந்தர்தசை$/,'')));
    const [major,minor]=names;
    if(!dates||dates.length<2||!forecasts[major]||!forecasts[minor])return [];
    const [start,end]=dates.slice(0,2).map(dateValue);
    return start<end?[[start,{start,end,major,minor}]]:[];
  })).values()].sort((a,b)=>a.start-b.start);
  const today=Date.parse(new Date(now+5.5*3600_000).toISOString().slice(0,10));
  const month=new Intl.DateTimeFormat('ta-IN',{month:'long',year:'numeric',timeZone:'UTC'}).format(today);
  const active=rows=>rows.find(row=>row.start<=today&&today<row.end);
  if(!active(periods))periods=await loadPeriods?.()??periods;
  const current=active(periods);
  if(!current)throw new Error('DivineAPI did not supply the Bhukti dates for the current month.');
  const next=periods.find(row=>row.start===current.end);
  const {width,height}=source.getPage(forecastIndex<0?1:forecastIndex).getSize();
  const doc=new PDFKit({size:[width,height],margin:0,autoFirstPage:false});
  registerReportBodyFonts(doc);
  doc.registerFont('Bold',asset('fonts/NotoSansTamil-Bold.ttf'));
  const chunks=[];
  doc.on('data',chunk=>chunks.push(chunk));
  const complete=new Promise((resolve,reject)=>{
    doc.once('end',()=>resolve(Buffer.concat(chunks)));
    doc.once('error',reject);
  });
  const left=30, bodyWidth=width-60;
  const brown='#514036', ink='#433B35', gold='#9C681E';
  const heading='முக்கிய தசா காலங்கள்', forecast=month+' முன்னறிவிப்பு';
  const addText=(value,x,y,size=11,bold=false,w=bodyWidth)=>doc.font(bold?'Bold':reportBodyFonts.ta).fontSize(size).fillColor(bold?brown:ink).text(value,x,y,{width:w,lineGap:4});
  const footer=()=>{
    doc.moveTo(57,height-44).lineTo(width-57,height-44).lineWidth(.7).strokeColor('#000000').stroke();
    doc.font('ReportLatin').fontSize(7).fillColor('#262626').text('Astrovaish',57,height-40);
  };
  const chapter=title=>{
    doc.addPage();
    addText(title,left,55,17,true);
    doc.moveTo(left,doc.y+7).lineTo(width-left,doc.y+7).lineWidth(.75).strokeColor('#E8DCCB').stroke();
    doc.y+=22;
  };
  const artSources={
    'temple-banner':['Indian artist · Wellcome Collection · toned',
      'Rameshwaram-_inner_view_of_the_long_temple_corridors._Wellcome_V0046021.jpg'],
    'career-wealth':['Indian weavers · Charles D’Oyly · 1827',
      'A_Tantee_or_Indian_weavers.jpg'],
    relationships:['Couple Seated Under a Tree · Brooklyn Museum',
      'Brooklyn_Museum_-_Couple_Seated_Under_a_Tree.jpg'],
    'ishta-deivam-gemstone':['Shiva and Parvati · Rijksmuseum',
      'Shiva_en_Parvati_op_berg,_RP-T-1993-314.jpg']
  };
  const addArt=(file,y,w,h)=>{
    const art=doc.openImage(asset('report/vedic-life/'+file+'.jpg'));
    const scale=Math.min(w/art.width,h/art.height);
    const imageWidth=art.width*scale, imageHeight=art.height*scale;
    const x=(width-imageWidth)/2;
    doc.rect(x-3,y-3,imageWidth+6,imageHeight+6).lineWidth(.65).strokeColor('#C9A66C').stroke();
    doc.image(art,x,y,{width:imageWidth,height:imageHeight});
    if (!artSources[file]) {
      doc.y = y + imageHeight;
      return;
    }
    const [credit,archiveFile]=artSources[file];
    const creditY=y+imageHeight+8;
    const caption=doc.font('ReportLatin').fontSize(8).fillColor(brown);
    if(file==='temple-banner'){
      caption.text(credit,left,creditY,{
        width:bodyWidth,align:'center',link:'https://commons.wikimedia.org/wiki/File:'+archiveFile
      });
      caption.text('CC BY 4.0',left,doc.y,{width:bodyWidth,align:'center',link:'https://creativecommons.org/licenses/by/4.0/'});
    }else{
      caption.text(credit,left,creditY,{width:bodyWidth,align:'center',link:'https://commons.wikimedia.org/wiki/File:'+archiveFile});
    }
  };
  const subsection=(title,body)=>{
    addText(title,left,doc.y,11,true);
    addText(body,left,doc.y+4);
    doc.y+=13;
  };
  const range = row=>label(row.start)+' முதல் '+label(row.end)+' வரை';
  const pair = row=>planetNames[row.major]+' மகாதசை · '+planetNames[row.minor]+' புக்தி';

  chapter(heading);
  addText(label(today)+' நிலவரம் · தேதிகள் இந்த அறிக்கையின் தசா அட்டவணையிலிருந்து எடுக்கப்பட்டவை.',left,doc.y,10);
  doc.y+=14;
  const past=periods.filter(row=>row.end<=today).slice(-2);
  if(past.length)subsection('முடிந்த காலங்கள்',past.map(row=>range(row)+' · '+pair(row)).join('\n'));
  subsection('நடப்புக் காலம் · '+pair(current),range(current)+'\n'+forecasts[current.minor][0]);
  for(const row of periods.filter(row=>row.start>today).slice(0,4)){
    subsection(pair(row),range(row)+' · '+forecasts[row.minor][1]+'.');
  }
  footer();

  chapter(forecast);
  const bhuktiHouse=house(current.minor);
  const monthEnd=Date.UTC(new Date(today).getUTCFullYear(),new Date(today).getUTCMonth()+1,1);
  subsection(pair(current),range(current)+'. '+planetNames[current.minor]+' பிறப்புக் கட்டத்தில் '+bhuktiHouse+'ஆம் பாவத்தில் இருக்கிறார். இந்த வாசிப்பில் '+houseFocus[bhuktiHouse-1]+' முக்கிய இடம் பெறுகின்றன.');
  subsection('இந்த மாதத்தின் முன்னுரிமை',forecasts[current.minor][0]);
  subsection('வேலையும் தொழிலும்','உங்கள் லக்னத்திலிருந்து பத்தாம் பாவத்தின் அதிபதி '+planetNames[rulers[(signs.indexOf(asc.sign)+9)%12]]+'. இந்த மாதம் திரும்பத் திரும்ப தாமதமாகும் ஒரு பணியைத் தேர்ந்தெடுத்து அதன் காரணத்தையும் நீங்கள் செய்த மாற்றத்தையும் பதிவு செய்யுங்கள்.');
  subsection('வருமானமும் குடும்பச் செலவும்','மாத இறுதியில் கைக்கு வந்த தொகை, இன்னும் வரவேண்டிய தொகை, அடுத்த மாதம் செலுத்த வேண்டிய கட்டணங்கள் ஆகியவற்றைத் தனித்தனியாகப் பதிவு செய்யுங்கள். பகிர்ந்த செலவு இருந்தால் யார் எவ்வளவு செலுத்துவது, எப்போது செலுத்துவது என்பதையும் பேசுங்கள்.');
  subsection('உறவுகளும் வீட்டுப் பொறுப்புகளும்','வேலை நேரம் குடும்ப நேரத்தைப் பாதித்தால், மாற்றக்கூடிய ஒரு ஏற்பாட்டைத் தேர்ந்தெடுத்து பேசுங்கள். யார் என்ன பொறுப்பு ஏற்கிறார் என்பதையும் அதை எப்போது மீண்டும் பார்ப்பது என்பதையும் முடிவு செய்யுங்கள்.');
  if(next)subsection((next.start<monthEnd?'இந்த மாதத்தின் அடுத்த புக்தி · ':'அடுத்த புக்தி · ')+label(next.start),pair(next)+'. '+forecasts[next.minor][0]);
  footer();

  chapter('இஷ்ட தெய்வமும் ரத்தினக் கல்லும்');
  const visit=weeklyTempleVisit(temple,'ta');
  subsection(temple.devotion
    ? `இஷ்ட தெய்வம் · ${temple.devotion[1]}`
    : 'இஷ்ட தெய்வம் · ஜைமினி நவாம்ச வாசிப்பு',visit.reason);
  subsection('லக்ன அதிபதியின் அடிப்படையில் ரத்தினத் தேர்வு',gemstoneReply('life',[{
    id:'life',house:1,planet:rulers[signs.indexOf(asc.sign)],planetHouse:house(rulers[signs.indexOf(asc.sign)])
  }],'ta'));
  const personalArt = temple.devotion?.[1]==='கௌரி (பார்வதி அம்மன்)';
  const guideWidth=Math.min(280,bodyWidth-36);
  const guideHeight=Math.min(185,height-111-doc.y);
  if(guideHeight>=90){
    addArt(personalArt?'ishta-deivam-gemstone':'temple-banner',doc.y+16,guideWidth,guideHeight);
  }
  footer();

  doc.addPage();
  doc.font('ReportLatinBold').fontSize(21).fillColor(brown).text('Astrovaish Full Horoscope',left,130,{width:bodyWidth,align:'center'});
  addText(profile.name,left,165,11,true);
  const {birth}=profile;
  addText(`${birth.day}/${birth.month}/${birth.year}  ·  ${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')}  ·  ${birth.place}`,left,195,9);
  addText('உள்ளடக்கம்',left,244,13,true);
  const contents=['அடிப்படை ஜோதிட விவரங்கள்','கிரக நிலைகள்','ஜாதக வரைபடங்கள்','பாவ எல்லைகள்','விம்சோத்தரி தசா',
    'உங்கள் அண்டத் திட்டம்','ஆளுமை மற்றும் இயல்பு','வாழ்க்கைப் பகுதி மதிப்பெண்','வாழ்க்கைப் பலங்களும் சவால்களும்','கிரக யோகங்கள்',
    'தொழிலும் பணிவாழ்க்கையும்','தொழில்சார் திறன் மதிப்பீடு','செல்வமும் நிதியும்','திருமணமும் உறவுகளும்','ஆரோக்கியம்',
    'ஆன்மீக வளர்ச்சி','ஏழரை சனி','வாழ்க்கைக் கட்டங்களும் தசா காலவரிசையும்',heading,'பித்ரு தோஷம்',forecast,
    'அதிர்ஷ்டக் கூறுகள்','வாழ்க்கையின் வழிகாட்டும் செய்தி','இஷ்ட தெய்வமும் ரத்தினக் கல்லும்'];
  if(remedies.length) contents.push('தோஷங்களுக்கான பாரம்பரியப் பரிகாரங்கள்');
  for(const [column,start,end] of [[0,0,13],[1,13,contents.length]]){
    let y=280;
    const x=left+column*(bodyWidth/2+12);
    for(let i=start;i<end;i++){
      doc.font('ReportLatinBold').fontSize(10).fillColor(gold).text(String(i+1).padStart(2,'0'),x,y+2,{width:23});
      addText(contents[i],x+24,y,10,false,bodyWidth/2-37);
      y=doc.y+9;
    }
  }
  footer();
  doc.addPage();
  doc.roundedRect(30,715,bodyWidth,57,4).fill('#F7F3EE');
  addText('யோகங்களின் சுருக்கம்',44,726,10,true);
  addText('முந்தைய பகுதியில் இந்த ஜாதகத்தில் காணப்பட்ட முக்கிய யோகங்கள் பட்டியலிடப்பட்டுள்ளன.',44,745,10);

  doc.addPage();
  doc.roundedRect(24,24,width-48,height-48,10).lineWidth(0.8).strokeColor('#E8DCCB').stroke();
  const bannerWidth=Math.min(334,bodyWidth-56);
  addArt('full-horoscope',56,bannerWidth,149);
  doc.font('ReportLatinBold').fontSize(23).fillColor(brown).text('Astrovaish Full Horoscope',left,doc.y+18,{width:bodyWidth,align:'center'});
  doc.font('Bold').fontSize(16).fillColor(brown).text(profile.name,left+18,doc.y+18,{width:bodyWidth-36,align:'center',lineGap:4});
  doc.font(reportBodyFonts.ta).fontSize(10).fillColor(ink)
    .text(`${label(Date.UTC(birth.year,birth.month-1,birth.day))} · ${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')}`,
      left+18,doc.y+10,{width:bodyWidth-36,align:'center'});
  doc.text(birth.place,left+18,doc.y+4,{width:bodyWidth-36,align:'center',lineGap:4});
  const panelX=58, panelWidth=width-2*panelX;
  let panelY=doc.y+27;
  for(const [title,fields] of [
    ['சந்திரன் அடிப்படையில்',[
      ['சந்திர ராசி',signNames[moon.sign]],
      ['ஜென்ம நட்சத்திரம்',taStar(birthStar.nakshatra)],
      ['ஜென்ம நட்சத்திரப் பாதம்',String(birthStar.pada)]
    ]],
    ['லக்னம் அடிப்படையில்',[
      ['லக்ன ராசி',signNames[asc.sign]],
      ['லக்ன நட்சத்திரம்',taStar(lagnaStar.nakshatra)]
    ]]
  ]){
    const panelHeight=41+fields.length*33;
    doc.roundedRect(panelX,panelY,panelWidth,panelHeight,7).fillAndStroke('#FBF6ED','#E8DCCB');
    doc.font('Bold').fontSize(11).fillColor(gold).text(title,panelX+16,panelY+11,{width:panelWidth-32});
    for(const [index,[field,value]] of fields.entries()){
      const y=panelY+39+index*33;
      doc.moveTo(panelX+16,y).lineTo(panelX+panelWidth-16,y).strokeColor('#E8DCCB').lineWidth(.55).stroke();
      addText(field,panelX+16,y+7,10,true,panelWidth*.53);
      doc.font('Bold').fontSize(12).fillColor(ink).text(value,panelX+panelWidth*.5,y+5,{
        width:panelWidth*.5-16,align:'right'
      });
    }
    panelY+=panelHeight+16;
  }

  if(remedies.length){
    chapter('தோஷங்களுக்கான பாரம்பரியப் பரிகாரங்கள்');
    addText('இந்த அறிக்கையில் குறிப்பிடப்பட்டுள்ள தோஷங்களுக்கு, குடும்ப மரபுக்கும் தனிப்பட்ட விருப்பத்துக்கும் ஏற்ப பின்பற்றக்கூடிய வழிபாட்டு முறைகள் கீழே உள்ளன.',left,doc.y,10);
    doc.y+=14;
    for(const {title,remedy} of remedies)subsection(title+' · பரிகாரம்',remedy);
    footer();
  }
  const illustrations=[];
  for(const [type,title,file] of [
    ['career','தொழிலும் பணிவாழ்க்கையும்','career-wealth'],
    ['wealth','செல்வமும் நிதியும்','wealth-perumal'],
    ['relationships','திருமணமும் உறவுகளும்','relationships']
  ]){
    const index=findLifeSection(pages,type);
    if(index<0)continue;
    chapter(title);
    const imageWidth=Math.min(412,bodyWidth-34);
    addArt(file,doc.y+18,imageWidth,Math.min(495,height-doc.y-95));
    footer();
    illustrations.push(index);
  }

  doc.end();
  const rendered=await PDFDocument.load(await complete);
  const appendix=await source.copyPages(rendered,[0,1,2,3,5]);
  for(const [index,page] of [[0,appendix[4]],[1,appendix[3]],[periodsIndex,appendix[0]],[forecastIndex,appendix[1]]]){
    if(index<0){
      source.addPage(page);
      continue;
    }
    source.removePage(index);
    source.insertPage(index,page);
  }
  source.addPage(appendix[2]);
  if(remedies.length){
    const [remedyPage]=await source.copyPages(rendered,[6]);
    source.addPage(remedyPage);
  }
  // The provider sometimes spills a short yoga summary onto its own page.
  const summaryIndex=pages.findIndex((rows,i)=>i>2&&rows.length<=5&&/^8\.அைனத்து.*ேயாகாக்கள்/.test(title(i)));
  const summaryCount=summaryIndex>=0?pages[summaryIndex].slice(1).map(row=>row.text).join(' ').match(/\b(\d+)\b.*ேயா/):null;
  const contactIndex=pages.findIndex((rows,i)=>i>1&&rows.length<=8&&title(i)==='Astrovaish'&&rows.some(row=>/https:\/\/astrovaish\.com/.test(row.text)));
  const removeSummary=Boolean(summaryCount&&summaryIndex>0&&pages[summaryIndex-1].every(row=>row.y>130||row.y<50));
  if(removeSummary){
    const overlay=await source.embedPage(rendered.getPage(4));
    source.getPage(summaryIndex-1).drawPage(overlay,{x:0,y:0,width,height});
    source.removePage(summaryIndex);
  }
  if(contactIndex>=0) source.removePage(contactIndex-(removeSummary&&summaryIndex<contactIndex?1:0));
  const firstArt=remedies.length?7:6;
  const illustratedPages=await source.copyPages(rendered,illustrations.map((_,i)=>firstArt+i));
  illustrations.map((index,i)=>({index,page:illustratedPages[i]})).sort((a,b)=>b.index-a.index).forEach(({index,page})=>{
    const removedBefore=Number(removeSummary&&summaryIndex<index)+Number(contactIndex>=0&&contactIndex<index);
    source.insertPage(index-removedBefore,page);
  });
  source.setTitle('Astrovaish Full Horoscope');
  source.setAuthor('Astrovaish');
  source.setCreator('Astrovaish');
  source.setProducer('Astrovaish');
  const pdf=Buffer.from(await source.save());
  await verifyReportBranding(pdf,signal);
  return {pdf,pages:source.getPageCount()};
}

export async function verifyReportBranding(pdf,signal) {
  const finalPages=await readPages(pdf,signal);
  const providerName=/\b(?:divine\s*(?:api|\.com)|astrology\s*(?:api|\.com)|prokerala(?:\.com)?|sarvam(?:\s*ai)?|api)\b/i;
  if(finalPages.some(rows=>rows.some(row=>providerName.test(row.text)))){
    throw new Error('The report could not be prepared with Astrovaish branding.');
  }
}

export async function createDivineLifeReport(profile,{signal,env=process.env,fetchImpl=fetch,now=Date.now(),onSource,chart}={}) {
  const request=(url,options)=>fetchImpl(url,{
    ...options,signal:signal?AbortSignal.any([signal,options.signal]):options.signal
  });
  try {
    let job=await startDivineLife({...profile,language:'ta'},env,request);
    for(let attempt=0;!job.pdfUrl&&!job.failed&&attempt<55;attempt++){
      await delay(4000,undefined,{signal});
      job=await refreshDivineWealth(job,request);
    }
    if(!job.pdfUrl)throw new Error(job.failed?'DivineAPI could not complete this report.':'DivineAPI did not finish the report in time.');
    await onSource?.(job.pdfUrl);
    const params=prokeralaBirthParams(profile.birth);
    return await reviseDivineLife(await downloadDivineWealth(job,request),profile,{
      now,signal,verifiedChart:chart,
      loadChart:async()=>prokeralaPlanetRows(await prokeralaGet('astrology/planet-position',params,env,request)),
      loadPeriods:async()=>{
        const result=await prokeralaGet('astrology/dasha-periods',params,env,request);
        return (result?.data?.dasha_periods??[]).flatMap(major=>(major.antardasha??[]).map(minor=>({
          major:major.name,minor:minor.name,start:dashaDate(minor.start),end:dashaDate(minor.end)
        }))).filter(row=>forecasts[row.major]&&forecasts[row.minor]&&row.start<row.end).sort((a,b)=>a.start-b.start);
      }
    });
  } catch(error) {
    if(signal?.aborted) throw error;
    if(error.message.startsWith('DivineAPI')) throw error;
    throw new Error(error.message.replaceAll('Wealth Report','Full Horoscope').replace(/^The Full Horoscope/,'DivineAPI Full Horoscope'));
  }
}
