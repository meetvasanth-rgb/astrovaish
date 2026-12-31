import { registerReportBodyFonts, reportBodyFonts, writeReportText } from './report-body-fonts.mjs';
import PDFKit from 'pdfkit';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { startDivineDoshas, startDivineLife, startDivineMarriage, startDivineWealth, refreshDivineWealth, downloadDivineWealth } from './wealth-report.mjs';
import { createDivineLifeReport, readPages, verifyReportBranding } from './divine-life-report.mjs';

import { appendWealthLayout, moonBirthLabels, prepareWealthLayout } from './wealth-report-layout.mjs';
import { annualHoroscopeCharts, annualReport, annualCopy } from './annual-horoscope.mjs';
import { divisionalCharts, loadVedicBirthCharts, makeVedicChartPages } from './vedic-chart-addon.mjs';
import { vedicAnnualPhases, vedicAnnualReading } from './vedic-annual-reading.mjs';
import { divineAnnualReading } from './divine-annual-report.mjs';
import { doshaBirthChart, doshaReadingFromPages, doshaReportType } from './dosha-remedies.mjs';
import { downloadDivineMatchingPdf, matchingPeople, readMatchingPdf, startDivineMatchingPdf } from './divine-matching.mjs';
import { localPoruthamValue, poruthamCopy, poruthamDescription, poruthamResult } from './porutham-report-copy.mjs';
import { basicReportCopy, basicReportUpgrades, basicMatchingReading } from './basic-report-reading.mjs';
import { regionalBasicChart } from './basic-report-regional-copy.mjs';
import { bhavaHoroscope } from './bhava-horoscope.mjs';
import { basicHoroscopeTiming } from './basic-horoscope-timing.mjs';
import { drawReportBadge } from './pdf-report-brand.mjs';
import { matchingSupportingPages } from './tamil-matching-support.mjs';

const file = path => fileURLToPath(new URL('./assets/' + path, import.meta.url));
const standardLanguages = ['en','ta','hi'];
const extendedReportLanguages = [...standardLanguages,...Object.keys(regionalBasicChart)];
const rupees = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'});
export const birthReportTypes = Object.freeze({
  'basic-horoscope': { free:true, languages:extendedReportLanguages, titles:['Basic Horoscope','அடிப்படை ஜாதகம்','बुनियादी जन्म कुंडली','അടിസ്ഥാന ജാതകം','ప్రాథమిక జాతకం'], art:'full-horoscope' },
  'basic-matching': { free:true, languages:extendedReportLanguages, titles:['Basic Horoscope Matching','அடிப்படை ஜாதகப் பொருத்தம்','बुनियादी कुंडली मिलान','അടിസ്ഥാന ജാതകപ്പൊരുത്തം','ప్రాథమిక జాతక పొంతన'], art:'vishnu-lakshmi-thirukalyanam' },
  'vedic-life': { paid:true, languages:extendedReportLanguages, titles:['Full Horoscope','முழுமையான ஜாதகம்','संपूर्ण जन्म कुंडली','സമ്പൂർണ്ണ ജാതകം','పూర్తి జాతకం'], art:'full-horoscope', start:startDivineLife },
  [annualReport]: { languages:extendedReportLanguages, titles:extendedReportLanguages.map(language=>annualCopy[language][0]), art:'ganesha-annual-cover' },
  [doshaReportType]: { languages:extendedReportLanguages, titles:['Doshas & Remedies','தோஷங்களும் பரிகாரங்களும்','दोष और उपाय','ദോഷങ്ങളും പരിഹാരങ്ങളും','దోషాలు, పరిహారాలు'], art:'shiva-annual' },
  wealth: { languages:extendedReportLanguages, titles:['Wealth & Finance','செல்வமும் நிதியும்','धन और वित्त','സമ്പത്തും ധനകാര്യവും','సంపద, ఆర్థిక వ్యవహారాలు'], art:'wealth-perumal', start:startDivineWealth },
  marriage: { languages:extendedReportLanguages, titles:['Marriage & Family','திருமணமும் குடும்பமும்','विवाह और परिवार','വിവാഹവും കുടുംബവും','వివాహం, కుటుంబం'], art:'relationships', start:startDivineMarriage },
  matching: { paid:true, languages:extendedReportLanguages, titles:['Kundli Matching','ஜாதகப் பொருத்தம்','कुंडली मिलान','വിശദമായ ജാതകപ്പൊരുത്തം','విస్తృత జాతక పొంతన'], art:'shiva-parvati-matching' }
});
export function supportsBirthReportLanguage(type,language) {
  return Object.hasOwn(birthReportTypes,type) &&
    (birthReportTypes[type].languages ?? standardLanguages).includes(language);
}

const labels = {
  en:['Birth date','Local birth time','Birthplace','Family conversations',
    'Talk through how you will share household responsibilities, manage money, and make time for both families. Agree on how you will handle disagreements and revisit the arrangement when routines change.'],
  ta:['பிறந்த தேதி','பிறந்த நேரம்','பிறந்த இடம்','குடும்பத்தில் பேச வேண்டியவை',
    'வீட்டுப் பொறுப்புகள், குடும்பச் செலவுகள், இரு குடும்பங்களுக்கும் ஒதுக்கும் நேரம் ஆகியவற்றைப் பற்றிப் பேசுங்கள். கருத்து வேறுபாடுகளை எப்படிச் சமாளிப்பது என்பதை முடிவு செய்யுங்கள். சூழல் மாறும்போது அந்த ஏற்பாட்டை மீண்டும் பேசுங்கள்.'],
  hi:['जन्म तिथि','स्थानीय जन्म समय','जन्म स्थान','परिवार में बातचीत',
    'घर की ज़िम्मेदारियों, खर्च और दोनों परिवारों के लिए समय पर बात करें। मतभेद सुलझाने का तरीका तय करें और दिनचर्या बदलने पर अपनी व्यवस्था की फिर से समीक्षा करें।'],
};
const regionalFamilyConversations = {
  ml:['കുടുംബത്തിൽ സംസാരിക്കേണ്ട കാര്യങ്ങൾ','വീട്ടുചുമതലകളും ചെലവുകളും എങ്ങനെ പങ്കിടുമെന്നും ഇരുകുടുംബങ്ങൾക്കും എങ്ങനെ സമയം നൽകുമെന്നും സംസാരിക്കുക. അഭിപ്രായവ്യത്യാസങ്ങൾ പരിഹരിക്കുന്ന രീതിയും ദിനചര്യ മാറുമ്പോൾ തീരുമാനങ്ങൾ എപ്പോൾ വീണ്ടും നോക്കണമെന്നും ചേർന്ന് നിശ്ചയിക്കുക.'],
  te:['కుటుంబంలో మాట్లాడుకోవాల్సిన విషయాలు','ఇంటి బాధ్యతలు, ఖర్చులు ఎలా పంచుకోవాలో, రెండు కుటుంబాలకూ ఎలా సమయం కేటాయించాలో మాట్లాడుకోండి. అభిప్రాయభేదాలను ఎలా పరిష్కరించాలో, రోజువారీ పరిస్థితులు మారినప్పుడు ఏర్పాట్లను ఎప్పుడు సమీక్షించాలో కలిసి నిర్ణయించుకోండి.']
};
const basicAscendant = {en:'Ascendant',ta:'லக்னம்',hi:'लग्न'};

const artCredits = {
  'career-wealth':'A Tantee or Indian Weavers · Charles D’Oyly · 1827',
  relationships:'Couple Seated Under a Tree · Brooklyn Museum'
};
const annualMethodLabel = {
  en:'Vedic astrology · Year ahead',
  ta:'வேத ஜோதிடம் · ஆண்டுப் பலன்',
  hi:'वैदिक ज्योतिष · वर्षफल',
  ml:'വൈദിക ജ്യോതിഷം · വാർഷികഫലം',
  te:'వైదిక జ్యోతిషం · వార్షిక ఫలాలు'
};

function renderMatchingPages(doc,language,matching,{w,header,body,textHeight,addArtwork}) {
  const copy = poruthamCopy[language];
  const score = ({obtained,maximum}) => `${obtained} / ${maximum}`;
  const value = text => localPoruthamValue(text,language);
  const ink = '#384a4e', gold = '#93632d', teal = '#285d58';
  const tones = {good:teal,satisfactory:gold,concern:'#8a4938'};
  const detailsTitle = factor => poruthamDescription(factor.id,language)[0];
  const drawLine = y => doc.moveTo(52,y).lineTo(52+w,y).strokeColor('#e6ddcd').stroke();
  const startPage = title => { doc.addPage(); header(title); };
  const fitHeight = (text,size,width=w,lineGap=5) => textHeight(text,size,{width,lineGap});

  startPage(copy.summary);
  body(copy.total,doc.y+13,12,gold);
  body(score(matching.overall),doc.y+4,28,teal);
  body(copy.reading,doc.y+14,12);
  const statusWidth = 143, scoreWidth = 66;
  const titleWidth = w-statusWidth-scoreWidth-30;
  doc.y += 16;
  for (const factor of matching.factors) {
    const title = detailsTitle(factor);
    const status = copy.status[factor.status];
    const y = doc.y+7;
    const height = Math.max(fitHeight(title,12,titleWidth),fitHeight(status,11,statusWidth),20);
    drawLine(y-4);
    body(title,y,12,ink,{width:titleWidth});
    body(status,y+1,11,tones[factor.status],{x:52+titleWidth+14,width:statusWidth});
    doc.font('Helvetica-Bold').fontSize(11).fillColor(ink).text(score(factor),52+w-scoreWidth,y+1,{width:scoreWidth,align:'right'});
    doc.y = y+height;
  }
  drawLine(doc.y+4);
  const summaryArtHeight = Math.min(142,doc.page.maxY()-doc.y-48);
  if (summaryArtHeight>=72) {
    addArtwork('lakshmi-vishnu-matching',w,summaryArtHeight);
    body(copy.summaryArtwork,doc.y+5,10,gold,{align:'center'});
  }

  let factorIndex = 0;
  const detailText = (text,y,size,color) => body(text,y,size,color,{lineGap:3});
  const resultLabel = copy.result ?? {en:'What your result means',ta:'உங்கள் முடிவின் விளக்கம்',hi:'आपके परिणाम का अर्थ'}[language];
  for (let offset=0; offset<matching.factors.length; offset+=2) {
    startPage(copy.detail);
    for (const factor of matching.factors.slice(offset,offset+2)) {
      const [title,meaning,prompt] = poruthamDescription(factor.id,language);
      const status = `${copy.status[factor.status]}   ·   ${score(factor)}`;
      const note = poruthamResult(factor,language);
      const comparison = [copy.groom,copy.bride].map((person,index)=>`${person}  ·  ${value(factor.values[index])}`);
      const compareWidth = (w-30)/2;
      const comparisonHeight = Math.max(...comparison.map(text=>fitHeight(text,11,compareWidth)));
      const textRows = [[title,17],[status,11],[copy.meaning,10],[meaning,12],[resultLabel,10],[note,11],[copy.discussion,10],[prompt,11]];
      const contentHeight = textRows.reduce((total,[text,size])=>total+fitHeight(text,size,w,3),0)+comparisonHeight+70;
      if (doc.y+contentHeight > doc.page.maxY()) startPage(copy.detail);
      const top = doc.y+16;
      if (factorIndex%2) drawLine(top-9);
      factorIndex += 1;
      detailText(`${factorIndex}. ${title}`,top,17,gold);
      detailText(status,doc.y+3,11,tones[factor.status]);
      const compareY = doc.y+7;
      doc.roundedRect(52,compareY-4,w,comparisonHeight+11,5).fill('#f5f0e7');
      comparison.forEach((text,index)=>{
        body(text,compareY,11,ink,{x:62+index*(w/2),width:compareWidth});
      });
      doc.y = compareY+comparisonHeight+7;
      detailText(copy.meaning,doc.y+4,10,gold);
      detailText(meaning,doc.y+2,12);
      detailText(resultLabel,doc.y+6,10,gold);
      detailText(note,doc.y+2,11);
      detailText(copy.discussion,doc.y+6,10,gold);
      detailText(prompt,doc.y+2,11);
    }
  }

  startPage(copy.closing);
  addArtwork('ganesha-annual-cover',w,155);
  body(copy.artwork,doc.y+5,10,gold,{align:'center'});
  const copyFinding = flag => copy.finding[flag===null?'unknown':flag?'yes':'no'];
  const groups = [
    [copy.strengths,matching.factors.filter(factor=>factor.status==='good')],
    [copy.review,matching.factors.filter(factor=>factor.status!=='good')]
  ];
  for (const [title,factors] of groups) {
    if (!factors.length) continue;
    detailText(title,doc.y+12,14,gold);
    detailText(factors.map(detailsTitle).join(' · '),doc.y+4,11);
  }
  detailText(copy.additional,doc.y+12,14,gold);
  detailText(copy.manglik,doc.y+5,11);
  detailText(`${copy.groom}  ·  ${copyFinding(matching.manglik[0])}     ${copy.bride}  ·  ${copyFinding(matching.manglik[1])}`,doc.y+2,11);
  if (matching.rajju || matching.manglik.includes(true)) detailText(copy.doshaNote,doc.y+6,11);
  detailText(copy.family,doc.y+11,12);
  detailText(copy.perspective,doc.y+8,11);
  detailText(copy.appendixNote ?? {en:'The supplementary DivineAPI pages that follow are in English.',
    ta:'அடுத்த பகுதியில் மூல அறிக்கையின் கணக்குகளும் விளக்கங்களும் தமிழில் தரப்பட்டுள்ளன.',
    hi:'आगे दिए गए DivineAPI के पूरक पृष्ठ अंग्रेज़ी में हैं।'}[language],doc.y+10,11);
}

async function illustratedPages(type, profile, language, {matching,moon,annual,doshas,basic}={}) {
  const report = birthReportTypes[type];
  const lang = (report.languages ?? standardLanguages).indexOf(language);
  const regional = regionalBasicChart[language];
  const copy = labels[language] ?? regional.birth;
  const ascendantLabel = regional?.chart[3] ?? basicAscendant[language];
  const birthChartLabels = regional
    ? {moon:regional.chart[4],star:regional.star,pada:regional.pada,bride:regional.bride,groom:regional.groom}
    : poruthamCopy[language];
  const doc = new PDFKit({size:'A4',margin:52,info:{Title:`Astrovaish · ${report.titles[lang]}`,Author:'Astrovaish'}});
  const chunks = [];
  const output = new Promise((resolve,reject)=>{
    doc.on('data',chunk=>chunks.push(chunk));
    doc.once('end',()=>resolve(Buffer.concat(chunks)));
    doc.once('error',reject);
  });
  registerReportBodyFonts(doc);
  doc.registerFont('Hindi',file('fonts/NotoSansDevanagari.ttf'));
  doc.registerFont('TamilBold',file('fonts/NotoSansTamil-Bold.ttf'));
  const kundliType = {pageTitle:21,findingTitle:14,text:language==='ml' ? 12 : 11};
  const font = reportBodyFonts[language];
  const w = doc.page.width - 104;
  const fontIncrease = type==='wealth' ? 2 : 0;
  function bodyFont(text,size,bold=false) {
    const matchingFont = matching && /\p{Script=Tamil}/u.test(text) ? reportBodyFonts.ta
      : matching && /\p{Script=Devanagari}/u.test(text) ? reportBodyFonts.hi : font;
    const textFont = (matching || annual || doshas || basic || regional) && /^[\x20-\x7E]+$/.test(text) ? reportBodyFonts.en : matchingFont;
    const headingFont = {
      [reportBodyFonts.en]:'Helvetica-Bold',[reportBodyFonts.ta]:'TamilBold',
      [reportBodyFonts.ml]:'MalayalamBold',[reportBodyFonts.te]:'TeluguBold'
    }[textFont];
    return doc.font(bold && headingFont ? headingFont : textFont).fontSize(size+fontIncrease);
  }
  // Hind Guntur has a generous default line box which is larger than the printed type needs.
  const leading = (value,size,gap) => language==='te' && /\p{Script=Telugu}/u.test(value) ? gap-size*.4 : gap;
  function textHeight(value,size,{bold,width=w,lineGap=4}={}) {
    return bodyFont(value,size,bold).heightOfString(value,{width,lineGap:leading(value,size,lineGap)});
  }
  function body(text,y,size=11,color='#384a4e',{bold=false,x=52,lineGap=5,...options}={}) {
    bodyFont(text,size,bold).fillColor(color);
    writeReportText(doc,text,x,y,{width:w,lineGap:leading(text,size,lineGap),...options});
  }
  function header(title) {
    if (basic || regional || annual) drawReportBadge(doc,52);
    else doc.font('Helvetica-Bold').fontSize(11+fontIncrease).fillColor('#93632d').text('ASTROVAISH',52,55);
    doc.moveTo(52,79).lineTo(52+w,79).strokeColor('#d9cebb').stroke();
    body(title,92,basic ? kundliType.pageTitle : 27,'#384a4e',{bold:Boolean(basic)});
  }
  function kundliFinding(section,link,gap,{divider=false,pageTitle,chartLabel}={}) {
    const {label,title,reading,basis,reason,unlockQuestion,unlockLabel} = section;
    const {findingTitle,text} = kundliType;
    const lines = [
      {value:label,space:0,color:'#805725',size:findingTitle,bold:true},
      {value:title,space:3,color:'#214d46',size:findingTitle,bold:true},
      {value:reading,space:4,color:'#384a4e'},
      {value:chartLabel ? chartLabel+' · '+basis+' '+reason : basis,space:5,color:'#596460'},
      {value:unlockQuestion,space:6,color:'#285d58'},
      {value:unlockLabel,space:3,color:'#10392f',link,underline:true}
    ];
    const height = lines.reduce((total,{value,size=text,space,bold})=>total+space+
      textHeight(value,size,{bold}),gap);
    if (pageTitle && doc.y+height>doc.page.maxY()) {
      doc.addPage();
      header(pageTitle);
      divider=false;
    }
    if (divider) {
      const y = doc.y+5;
      doc.moveTo(52,y).lineTo(52+w,y).lineWidth(.6).strokeColor('#d9cebb').stroke();
    }
    doc.y+=gap;
    for (const {value,space,size=text,color,bold,link,underline} of lines) {
      body(value,doc.y+space,size,color,{lineGap:4,bold,link,underline});
    }
  }
  function devotionalCover(cover,names,coverWidth=418) {
    const {pageTitle,findingTitle} = kundliType;
    const {width,height} = doc.page;
    const coverHeight = cover.height*coverWidth/cover.width;
    const glow = doc.radialGradient(width/2,410,36,width/2,410,480);
    glow.stop(0,'#345747').stop(1,'#0d322a');
    doc.rect(0,0,width,height).fill(glow);
    doc.rect(27,27,width-54,height-54).lineWidth(.75).strokeColor('#b99054').stroke();
    drawReportBadge(doc,52);
    body(report.titles[lang],111,pageTitle,'#fff1d3',{align:'center',bold:true});
    doc.image(cover,(width-coverWidth)/2,177,{width:coverWidth});
    const nameY=177+coverHeight+42;
    doc.moveTo(width/2-78,nameY-16).lineTo(width/2+78,nameY-16).strokeColor('#b99054').stroke();
    for (const [index,name] of names.entries()) {
      body(name,index ? doc.y+5 : nameY,findingTitle,'#fff1d3',{align:'center',bold:true});
    }
    doc.addPage();
  }
  function devotionalInvocation(cover,invocation) {
    const {pageTitle,findingTitle} = kundliType;
    const {width,height} = doc.page;
    doc.rect(0,0,width,height).fill('#faf5e8');
    doc.rect(27,27,width-54,height-54).lineWidth(.65).strokeColor('#d4bc8e').stroke();
    drawReportBadge(doc,52);
    const emblemWidth = 118;
    doc.image(cover,(width-emblemWidth)/2,201,{width:emblemWidth});
    body(invocation.title,360,findingTitle,'#805725',{align:'center',bold:true});
    for (const line of invocation.verse) {
      body(line,doc.y+10,pageTitle,'#10392f',{align:'center',bold:true,lineGap:4});
    }
    body(invocation.meaning,doc.y+20,12,'#596460',{x:100,width:width-200,align:'center',lineGap:5});
    if (invocation.source) body(invocation.source,doc.y+11,10,'#805725',{align:'center'});
    const separator = doc.y+27;
    doc.moveTo(width/2-34,separator).lineTo(width/2+34,separator).strokeColor('#b99054').stroke();
    doc.addPage();
  }
  function kundliOpening() {
    const {findingTitle,text} = kundliType;
    const cover = doc.openImage(file('report/ganesha-cover.png'));
    const opening = basicReportCopy[language].opening;
    devotionalCover(cover,[profile.name]);
    devotionalInvocation(cover,opening.invocation);

    const chart = basic.chart;
    const birth = profile.birth;
    const moon = chart.rows.find(row=>row.name==='Moon');
    const chartLabels = birthChartLabels;
    const local = value => value ? localPoruthamValue(value,language) : '–';
    const date = [birth.day,birth.month,birth.year].join('/');
    const time = [birth.hour,birth.min].map(value=>String(value).padStart(2,'0')).join(':');
    header(opening.slogan);
    body(opening.birthDetails,doc.y+15,findingTitle,'#214d46',{bold:true});
    const detailRows = [
      [[opening.name,profile.name],[copy[2],birth.place]],
      [[copy[0],date],[copy[1],time]],
      [[ascendantLabel,local(chart.ascendant)],[chartLabels.moon,local(moon?.sign)]],
      [[chartLabels.star,local(moon?.nakshatra)],[chartLabels.pada,String(moon?.pada ?? '–')]]
    ];
    let y=doc.y+6;
    const pad=9,columnWidth=w/2;
    for (const [index,row] of detailRows.entries()) {
      const valueHeight=Math.max(...row.map(([,value])=>textHeight(value,text,{width:columnWidth-2*pad,lineGap:2})));
      const rowHeight=Math.max(42,27+valueHeight);
      doc.rect(52,y,w,rowHeight).fill(index%2 ? '#f8f2e6' : '#f0f5f0');
      row.forEach(([label,value],column)=>{
        const x=52+column*columnWidth+pad;
        body(label,y+5,text,'#805725',{x,width:columnWidth-2*pad,lineGap:2,bold:true});
        body(value,y+20,text,'#384a4e',{x,width:columnWidth-2*pad,lineGap:2});
      });
      y+=rowHeight;
    }

    body(opening.positions,y+17,findingTitle,'#214d46',{bold:true});
    y=doc.y+6;
    const widths=[w*.24,w*.19,w*.22,w*.24,w*.11];
    const table = [opening.columns,...chart.rows.map(row=>{
      const degree = Number.isFinite(row.fullDegree) ? ((row.fullDegree%30)+30)%30 : row.normDegree;
      const degreeText = Number.isFinite(degree) && degree>=0 && degree<30 ? degree.toFixed(2)+'°' : '–';
      return [/^(?:ascendant|lagna)$/i.test(row.name) ? ascendantLabel : local(row.name),
        local(row.sign),degreeText,local(row.nakshatra),String(row.pada ?? '–')];
    })];
    for (const [rowIndex,row] of table.entries()) {
      const bold = rowIndex===0;
      const rowHeight = Math.max(...row.map((value,column)=>textHeight(value,text,{bold,width:widths[column]-14,lineGap:2})))+10;
      doc.rect(52,y,w,rowHeight).fill(bold ? '#214d46' : rowIndex%2 ? '#f0f5f0' : '#f8f2e6');
      let x=52;
      for (const [column,value] of row.entries()) {
        body(value,y+5,text,bold ? '#fff1d3' : '#384a4e',{x:x+7,width:widths[column]-14,lineGap:2,bold});
        x+=widths[column];
      }
      y+=rowHeight;
    }
  }
  function basicMatchingOpening() {
    const opening = basicReportCopy[language].matchingOpening;
    const cover = doc.openImage(file('report/vedic-life/'+report.art+'.jpg'));
    devotionalCover(cover,basic.people.map(({name})=>name),w);
    devotionalInvocation(cover,opening.invocation);

    const chartLabels = birthChartLabels;
    const local = value => value ? localPoruthamValue(value,language) : '–';
    const detailLabels = [copy[0],copy[1],copy[2],ascendantLabel,
      chartLabels.moon,chartLabels.star,chartLabels.pada];
    const details = basic.people.map(({birth},index)=>{
      const chart = basic.charts[index];
      const moon = chart.rows.find(row=>row.name==='Moon');
      return [[birth.day,birth.month,birth.year].join('/'),
        [birth.hour,birth.min].map(value=>String(value).padStart(2,'0')).join(':'),
        birth.place,local(chart.ascendant),local(moon?.sign),local(moon?.nakshatra),String(moon?.pada ?? '–')];
    });
    header(opening.birthDetails);
    const widths = [w*.30,w*.35,w*.35];
    const pad = 11;
    let y = doc.y+18;
    const columns = [52,52+widths[0],52+widths[0]+widths[1]];
    const nameTop = y+34;
    const nameHeight = Math.max(...basic.people.map(({name},index)=>textHeight(name,14,{bold:true,width:widths[index+1]-2*pad,lineGap:2})));
    const bandHeight = nameTop-y+nameHeight+12;
    doc.roundedRect(52,y,w,bandHeight,5).fill('#214d46');
    basic.people.forEach(({name,gender},index)=>{
      const x = columns[index+1]+pad, width = widths[index+1]-2*pad;
      body(chartLabels[gender==='male' ? 'groom' : 'bride'],y+10,11,'#e5cb9b',{x,width,lineGap:2,bold:true});
      body(name,nameTop,14,'#fff1d3',{x,width,lineGap:2,bold:true});
    });
    y+=bandHeight+6;
    for (const [index,label] of detailLabels.entries()) {
      const row = [label,...details.map(person=>person[index])];
      const height = Math.max(48,...row.map((value,column)=>textHeight(value,12,{bold:column===0,width:widths[column]-2*pad,lineGap:2})+22));
      doc.rect(52,y,w,height).fill(index%2 ? '#f8f2e6' : '#f0f5f0');
      row.forEach((value,column)=>body(value,y+11,12,column===0 ? '#805725' : '#384a4e',
        {x:columns[column]+pad,width:widths[column]-2*pad,lineGap:2,bold:column===0}));
      y+=height;
    }
  }
  function addUpgradeButton(copy,title,link,price) {
    const effective = price?.offerPaise ?? price?.regularPaise;
    const hasPrice = effective>0;
    const y = doc.y+12, height = hasPrice ? 60 : 38;
    doc.roundedRect(52,y,w,height,7).fill('#10392f');
    const titleSize = basic?.chart ? kundliType.findingTitle : 13;
    body(title,y+10,titleSize,'#ffffff',{align:'center',bold:Boolean(basic?.chart)});
    if (hasPrice) {
      const current = rupees.format(effective/100);
      const original = price.regularPaise>effective ? rupees.format(price.regularPaise/100) : '';
      doc.font('Hindi').fontSize(titleSize);
      const gap = original ? 13 : 0;
      const originalWidth = doc.widthOfString(original);
      const center = (doc.page.width-originalWidth-gap-doc.widthOfString(current))/2;
      if (original) {
        doc.fillColor('#e2d5bf').text(original,center,y+33,{lineBreak:false});
        doc.moveTo(center,y+41).lineTo(center+originalWidth,y+41).strokeColor('#e2d5bf').stroke();
      }
      doc.fillColor('#ffffff').text(current,center+originalWidth+gap,y+33,{lineBreak:false});
      body(copy.currentPrice,y+height+5,basic?.chart ? kundliType.text : 9,'#596460',{align:'center'});
    }
    doc.link(52,y,w,height,link);
  }
  function addArtwork(art, maxWidth, maxHeight) {
    const image = doc.openImage(file('report/vedic-life/'+art+'.jpg'));
    const scale = Math.min(maxWidth/image.width,maxHeight/image.height);
    const width = image.width*scale, height = image.height*scale;
    const y = doc.y + 20;
    doc.image(image,(doc.page.width-width)/2,y,{width,height});
    doc.y = y + height;
  }
  if (basic?.chart) {
    kundliOpening();
  } else if (basic?.factors) {
    basicMatchingOpening();
  } else if (type==='vedic-life' && regional) {
    const cover = doc.openImage(file('report/ganesha-cover.png'));
    devotionalCover(cover,[profile.name]);
    const opening = basicReportCopy[language].opening;
    header(opening.birthDetails);
    const {birth} = profile;
    const summary = language==='ml' ? [
      ['ജന്മജാതകം','ജനനരാശി, ഗ്രഹനില, നവാംശം, ദശാംശം, ഹോര എന്നിവയുടെ ചാർട്ടുകളും പട്ടികകളും.'],
      ['ജീവിതമേഖലകൾ','സ്വഭാവം, തൊഴിൽ, ധനം, വിവാഹം, ബന്ധങ്ങൾ, ആരോഗ്യം, ആത്മീയത.'],
      ['പ്രധാന കാലഘട്ടങ്ങൾ','വിംശോത്തരി ദശ, ഗ്രഹയോഗങ്ങൾ, ശനിയുടെ സ്വാധീനം, പ്രധാന ജീവിതഘട്ടങ്ങൾ.'],
      ['പരമ്പരാഗത മാർഗനിർദേശങ്ങൾ','ദോഷങ്ങൾ, വൈദിക പരിഹാരങ്ങൾ, ഈ വർഷത്തെ സൂചനകൾ.']
    ] : [
      ['జన్మ జాతకం','జన్మ రాశి, గ్రహస్థితులు, నవాంశం, దశాంశం, హోరా చక్రాలు, పట్టికలు.'],
      ['జీవిత రంగాలు','స్వభావం, వృత్తి, ధనం, వివాహం, సంబంధాలు, ఆరోగ్యం, ఆధ్యాత్మికత.'],
      ['ముఖ్య కాలాలు','వింశోత్తరి దశ, గ్రహయోగాలు, శని ప్రభావం, జీవితంలోని ముఖ్య దశలు.'],
      ['సంప్రదాయ మార్గదర్శనం','దోషాలు, వైదిక పరిహారాలు, ఈ సంవత్సరపు సూచనలు.']
    ];
    body(profile.name,doc.y+20,18,'#214d46',{bold:true});
    const date = [birth.day,birth.month,birth.year].join('/');
    const time = [birth.hour,birth.min].map(value=>String(value).padStart(2,'0')).join(':');
    body(`${copy[0]} ${date}   ·   ${copy[1]} ${time}`,doc.y+7,12);
    body(copy[2],doc.y+8,12);
    body(birth.place,doc.y+2,13);
    for (const [title,description] of summary) {
      const y=doc.y+24;
      doc.moveTo(52,y).lineTo(52+w,y).strokeColor('#d9cebb').stroke();
      body(title,y+12,15,'#214d46',{bold:true});
      body(description,doc.y+5,12);
    }
  } else {
    if (matching) {
      const mark = fileURLToPath(new URL('./public/astrovaish-deepam-favicon.png',import.meta.url));
      doc.image(mark,52,48,{width:34,height:34});
      doc.font('Times-Bold').fontSize(18).fillColor('#10392f').text('Astrovaish',91,56);
      doc.moveTo(52,92).lineTo(52+w,92).strokeColor('#d9cebb').stroke();
      body(report.titles[lang],103,27);
      body(poruthamCopy[language].method,doc.y+9,12,'#93632d');
    } else header(report.titles[lang]);
    const art = report.art;
    const image = doc.openImage(file('report/vedic-life/'+art+'.jpg'));
    const scale = matching ? Math.min(w/image.width,(language==='en' ? 292 : regional ? 198 : 226)/image.height) : type === annualReport
      ? Math.min(w/image.width,380/image.height)
      : Math.min(290/image.width,274/image.height);
    const height = image.height*scale;
    const x = (doc.page.width-image.width*scale)/2, y = doc.y + 20;
    doc.image(image,x,y,{width:image.width*scale,height});
    if (artCredits[art]) {
      doc.font('Helvetica').fontSize(8+fontIncrease).fillColor('#596460')
        .text(artCredits[art],52,y+height+10,{width:w,align:'center'});
    } else {
      doc.y = y + height;
      if (matching) body(poruthamCopy[language].coverArtwork,doc.y+6,10,'#93632d',{align:'center'});
    }
    doc.y += regional && matching ? 16 : 27;
    for (const [index,{name,birth,gender}] of (matching?.people ?? [profile]).entries()) {
      if (matching) body(poruthamCopy[language][gender==='male'?'groom':'bride'],doc.y,11,'#93632d');
      body(name,doc.y,regional && matching ? 16 : 18);
      const date = [birth.day,birth.month,birth.year].join('/');
      const time = [birth.hour,birth.min].map(number=>String(number).padStart(2,'0')).join(':');
      body(`${copy[0]}  ${date}    ·    ${copy[1]}  ${time}`,doc.y+4);
      if ((matching || annual || doshas || basic) && language!=='en' && !regional) {
        body(copy[2],doc.y+4);
        body(birth.place,doc.y+2);
      } else {
        body(`${copy[2]}  ${birth.place}`,doc.y+4);
      }
      if (matching) {
        const labels = poruthamCopy[language];
        const moon = matching.charts[index].rows.find(row=>row.name==='Moon');
        const local = text => localPoruthamValue(text,language);
        const star = typeof moon.nakshatra === 'string' && moon.nakshatra.trim();
        const pada = [1,2,3,4].includes(moon.pada) ? ` · ${labels.pada} ${moon.pada}` : '';
        const lunarIdentity = `${labels.moon}  ${local(moon.sign)}`+
          (star ? `    ·    ${labels.star}  ${local(star)}${pada}` : '');
        body(lunarIdentity,doc.y+4,10,'#285d58');
      }
      if (type===annualReport) body(annualMethodLabel[language],doc.y+8,12);
      doc.y+=20;
    }
  }
  if (basic) {
    const copy = basicReportCopy[language];
    doc.addPage();
    if (basic.chart) {
      header(copy.horoscope);
      const unlockLink = `https://astrovaish.com/reports?report=${basicReportUpgrades[type]}`;
      for (const [index,section] of basic.findings.sections.entries()) {
        const newPage = regional && section.topic==='family';
        if (newPage) {
          doc.addPage();
          header(copy.horoscope);
        }
        kundliFinding(section,unlockLink,index && !newPage ? 14 : 9,{
          divider:index>0 && !newPage,pageTitle:copy.horoscope,chartLabel:section.reason && copy.chartLabel
        });
      }
    } else {
      header(copy.matching);
      const points = ({obtained,maximum}) => `${obtained} / ${maximum}`;
      body(copy.score,doc.y+12,11,'#93632d');
      body(points(basic.overall),doc.y+2,25,'#285d58');
      doc.y += 10;
      for (const factor of basic.factors) {
        const y = doc.y+6;
        doc.moveTo(52,y-4).lineTo(52+w,y-4).strokeColor('#e6ddcd').stroke();
        body(factor.title,y,12,'#384a4e',{width:w-90});
        const labelBottom = doc.y;
        doc.font('Helvetica-Bold').fontSize(12).fillColor('#285d58').text(points(factor),52+w-82,y,
          {width:82,align:'right'});
        doc.y = Math.max(doc.y,labelBottom,y+22);
      }
      body(basic.notes.join(' '),doc.y+14,11);
    }
    const upgrade = basic.chart ? 'horoscope' : 'matching';
    const link = `https://astrovaish.com/reports?report=${basicReportUpgrades[type]}`;
    if (basic.chart) {
      const timing = basic.findings.timing;
      const upgradeHeight = textHeight(copy.horoscopeUpgrade,kundliType.text) + 103;
      if (timing) {
        const basis = copy.chartLabel+' · '+timing.basis;
        const {pageTitle,findingTitle,text} = kundliType;
        const height = [
          [timing.label,pageTitle,true],[timing.dates,findingTitle,true],[timing.reading,text],[basis,text]
        ].reduce((sum,[value,size,bold])=>sum+
          textHeight(value,size,{bold}),55+upgradeHeight);
        if (doc.y+height>doc.page.maxY()) {
          doc.addPage();
          header(timing.label);
        } else {
          const y = doc.y+9;
          doc.moveTo(52,y).lineTo(52+w,y).lineWidth(.6).strokeColor('#d9cebb').stroke();
          body(timing.label,doc.y+17,pageTitle,'#384a4e',{lineGap:4,bold:true});
        }
        body(timing.dates,doc.y+11,findingTitle,'#285d58',{lineGap:4,bold:true});
        body(timing.reading,doc.y+8,text,'#384a4e',{lineGap:4});
        body(basis,doc.y+6,text,'#596460',{lineGap:4});
        doc.y+=13;
      } else if (doc.y+upgradeHeight>doc.page.maxY()) {
        doc.addPage();
        header(copy.horoscope);
      }
      body(copy.horoscopeUpgrade,doc.y+14,kundliType.text,'#285d58',{lineGap:4});
    } else body(copy[upgrade+'Upgrade'],doc.y+19,12,'#285d58');
    addUpgradeButton(copy,copy[upgrade+'Button'],link,basic.upgradePrice);
  }
  if(moon) {
    const moonLabels = {
      en:['Moon sign (Rasi)','Birth Nakshatra','Pada'],
      ta:['சந்திர ராசி','ஜென்ம நட்சத்திரம்','பாதம்'],
      hi:['चंद्र राशि','जन्म नक्षत्र','चरण']
    }[language] ?? [birthChartLabels.moon,birthChartLabels.star,birthChartLabels.pada];
    const y = doc.y;
    doc.roundedRect(43,y-10,w+18,105,8).fill('#edf5f2');
    moonLabels.forEach((label,index)=>body(label+'  ·  '+moon[index],y+index*27));
  }
  if (matching) renderMatchingPages(doc,language,matching,{w,header,body,textHeight,addArtwork});
  if (annual) {
    for (const {title,subtitle,art,rows,paragraphs} of annual.topics) {
      doc.addPage();
      header(title);
      if (subtitle) body(subtitle,doc.y+9,12,'#93632d');
      for (const row of rows ?? []) {
        const columnWidth=w/row.length;
        const height=Math.max(...row.map(value=>textHeight(value,11,{width:columnWidth-18,lineGap:4})))+20;
        if (doc.y+height+8>doc.page.maxY()) {
          doc.addPage();
          header(title);
        }
        const y=doc.y+8;
        row.forEach((value,index)=>body(value,y,11,'#384a4e',{x:52+index*columnWidth,width:columnWidth-18,lineGap:4}));
        doc.y=y+height-8;
        doc.moveTo(52,doc.y).lineTo(52+w,doc.y).lineWidth(.5).strokeColor('#d9cebb').stroke();
      }
      if (art) {
        const image = doc.openImage(file('report/vedic-life/'+art+'.jpg'));
        const scale = Math.min(w/image.width,145/image.height);
        const y = doc.y + 14;
        doc.image(image,(doc.page.width-image.width*scale)/2,y,{width:image.width*scale});
        doc.y = y + image.height*scale;
        if (artCredits[art]) body(artCredits[art],doc.y+8,8);
      }
      for (const paragraph of paragraphs) {
        const size = 11.5;
        const lineGap = 4;
        if (doc.y+8+textHeight(paragraph,size,{lineGap})>doc.page.maxY()) {
          doc.addPage();
          header(title);
        }
        body(paragraph,doc.y+8,size,'#384a4e',{lineGap});
      }
    }
    const {title,intro,periods} = annual.timing;
    const first = periods[0];
    const firstPeriodHeight = first ? textHeight(first.title,16)+textHeight(first.date,12)+textHeight(first.description,13) : 0;
    const timingStart = textHeight(title,22,{bold:true})+textHeight(intro,13)+firstPeriodHeight+84;
    if (regional && doc.y+timingStart<doc.page.maxY()) {
      const y=doc.y+20;
      doc.moveTo(52,y).lineTo(52+w,y).strokeColor('#d9cebb').stroke();
      body(title,y+13,22,'#214d46',{bold:true});
    } else {
      doc.addPage();
      header(title);
    }
    body(intro,doc.y+12,13);
    for (const period of periods) {
      if (doc.y > 620) {
        doc.addPage();
        header(title);
      }
      body(period.title,doc.y+20,16,'#93632d');
      body(period.date,doc.y+5,12);
      body(period.description,doc.y+9,13);
    }
  }
  if (doshas) {
    const {labels:doshaLabels,findings,generatedOn} = doshas;
    doc.addPage();
    header(doshaLabels.summary);
    body(generatedOn,doc.y+7,11);
    for (const finding of findings) {
      const y = doc.y + 18;
      doc.roundedRect(43,y-9,w+18,56,6).fill('#f6f0e5');
      body(finding.name,y,14);
      body(doshaLabels.status[finding.status],doc.y+3,11,'#285d58');
      doc.y = y + 47;
    }
    addArtwork('ganesha-annual-cover',w,250);
    body(doshaLabels.optional,doc.y+14,12);

    doc.addPage();
    header(doshaLabels.finding);
    const height = (text,size,width=w,lineGap=5) => textHeight(text,size,{width,lineGap});
    const templeLineGap = 3;
    const templeHeight = ({title,practice}) => 13 + height(title,13,w,templeLineGap) + height(practice,11,w,templeLineGap);
    const detailPageHeight = doc.page.maxY() - doc.y;
    const photoColumn = 160;
    function drawTemplePhoto(photo,y) {
      const photoX = 52+w-photoColumn;
      const textBottom = doc.y;
      const image = doc.openImage(file('report/dosha-temples/'+photo.file));
      const scale = Math.min(photoColumn/image.width,95/image.height);
      const photoWidth = image.width*scale;
      const photoHeight = image.height*scale;
      doc.image(image,photoX+(photoColumn-photoWidth)/2,y,{width:photoWidth,height:photoHeight});
      const caption = photo.caption[language];
      const centered = {width:photoColumn,align:'center',lineGap:1};
      body(caption,y+photoHeight+4,9,'#384a4e',{...centered,x:photoX});
      doc.font('Helvetica').fontSize(8).fillColor('#596460')
        .text(photo.photographer,photoX,doc.y+2,{...centered,link:photo.source})
        .text(photo.license,photoX,doc.y+1,{...centered,link:photo.licenseUrl});
      const resized = doshaLabels.resizedPhoto;
      body(resized,doc.y+1,8,'#596460',{...centered,x:photoX});
      doc.y = Math.max(textBottom,doc.y);
    }
    for (const finding of findings) {
      const hasTemples = finding.temples.length>0;
      const width = hasTemples ? w-photoColumn-18 : w;
      const status = doshaLabels.status[finding.status];
      const templeHeightTotal = finding.temples.reduce((total,temple)=>total+templeHeight(temple),0);
      const remedyHeight = finding.remedies.reduce((total,remedy)=>total+6+height(remedy,12,width),0);
      const headingHeight = 28 + height(finding.name,17,width) + height(status,12,width) + height(finding.description,12,width);
      const introHeight = hasTemples ? 24 + height(doshaLabels.remedies,13,width) + remedyHeight
        + height(doshaLabels.temples,15,width) + height(doshaLabels.visitNote,11,width) : 0;
      const reviewHeight = finding.status==='review' ? 6+height(doshaLabels.review,12) : 0;
      const introduction = hasTemples ? Math.max(164,headingHeight+introHeight) : headingHeight+reviewHeight;
      const findingHeight = introduction + templeHeightTotal;
      const roomNeeded = findingHeight <= detailPageHeight ? findingHeight : introduction+templeHeight(finding.temples[0]);
      if (doc.y+roomNeeded > doc.page.maxY()) {
        doc.addPage();
        header(doshaLabels.finding);
      }
      const y = doc.y+16;
      body(finding.name,y,17,'#93632d',{width});
      body(status,doc.y+4,12,'#285d58',{width});
      body(finding.description,doc.y+8,12,'#384a4e',{width});
      if (finding.status === 'review') body(doshaLabels.review,doc.y+6,12);
      if (finding.remedies.length) {
        body(doshaLabels.remedies,doc.y+10,13,'#93632d',{width});
        for (const remedy of finding.remedies) body(remedy,doc.y+6,12,'#384a4e',{width});
      }
      if (hasTemples) {
        const continueTemples = () => {
          doc.addPage();
          header(doshaLabels.finding);
          body(finding.name,doc.y+16,17,'#93632d');
        };
        body(doshaLabels.temples,doc.y+8,15,'#93632d',{width});
        body(doshaLabels.visitNote,doc.y+6,11,'#384a4e',{width});
        drawTemplePhoto(finding.templePhoto,y+3);
        for (const temple of finding.temples) {
          if (doc.y + templeHeight(temple) > doc.page.maxY()) {
            continueTemples();
            body(doshaLabels.temples,doc.y+12,15,'#93632d');
          }
          const y = doc.y+5;
          doc.moveTo(52,y).lineTo(52+w,y).strokeColor('#e4d9c8').stroke();
          body(temple.title,y+6,13,'#285d58',{lineGap:templeLineGap,link:temple.url,underline:true});
          body(temple.practice,doc.y+2,11,'#384a4e',{lineGap:templeLineGap});
        }
      }
    }
  }
  if(type==='marriage'){
    const [title,guidance] = regionalFamilyConversations[language] ?? copy.slice(3);
    const sectionHeight = textHeight(title,16,{bold:true})+textHeight(guidance,13)+58;
    if (regional && doc.y+sectionHeight<doc.page.maxY()) {
      const y=doc.y+22;
      doc.moveTo(52,y).lineTo(52+w,y).strokeColor('#d9cebb').stroke();
      body(title,y+12,16,'#214d46',{bold:true});
    } else {
      doc.addPage();
      header(title);
    }
    body(guidance,doc.y+9,13);
  }
  doc.end();
  return output;
}

// These headings identify the dedicated birth and divisional chart pages. Other interpretation and table pages stay intact.
const chartHeadings = /^(?:horoscopecharts|birthchart|rasichart|lagna(?:chart|kundli)|navam[sś](?:h)?a(?:chart|\()|dasa[mṃ]s(?:h)?a(?:chart|\()|horachart|ஜாதக(?:வரை|வைர)படங்கள்|ராசிக்கட்டம்|ராசிகட்டம்|நவாம்சக்கட்டம்|நவாம்சகட்டம்|தசாம்சக்கட்டம்|தசாம்சகட்டம்|(?:ேஹா|ஹோ)ராகட்டம்|(?:जन्म|लग्न|राशि)(?:कुंडली|कुण्डली|चार्ट)|(?:नवमांश|नवांश|दशमांश|होरा)(?:कुंडली|कुण्डली|चार्ट|\())/iu;
function chartPage(rows) {
  return rows.slice(0,2).some(row=>chartHeadings.test(row.text.replace(/[\s\0]/gu,'').normalize('NFC')));
}

function nativeReportChartPage(rows,index) {
  if (index<2 || index>=8) return false;
  const heading = (rows[0]?.text ?? '').replace(/\s/g,'');
  return /^(?:ജാതകചാ|జాతకచా)/u.test(heading) || /\(D(?:2|7|9|10)\)$/u.test(heading);
}

async function insertCharts(output, charts, layout, language, {position=1,branded=false,divisionalPreview=false}={}) {
  const rendered = await makeVedicChartPages(charts,layout,language,{branded,divisionalPreview});
  const pages = await output.copyPages(rendered,rendered.getPageIndices());
  pages.forEach((page,index)=>output.insertPage(position+index,page));
}

export async function createIllustratedReportSample(type,language,layout) {
  const name = 'Sample Reader';
  const birth = {day:12,month:3,year:1985,hour:9,min:40,place:'Chennai, India'};
  const output = await PDFDocument.load(await illustratedPages(type,{name,birth},language));
  const placements = [
    ['Ascendant','Taurus'],['Sun','Aquarius'],['Moon','Libra'],['Mars','Aries'],['Mercury','Pisces'],
    ['Jupiter','Capricorn'],['Venus','Pisces'],['Saturn','Scorpio'],['Rahu','Aries'],['Ketu','Libra']
  ];
  const rows = placements.map(([planet,sign])=>({name:planet,sign}));
  await insertCharts(output,[{name,ascendant:'Taurus',rows}],layout,language);
  return output;
}

export async function createIllustratedReport(type, profile, language, {signal,env=process.env,fetchImpl=fetch,onSource,matchingSource,annualSource,basicMatch,upgradePrice}={}) {
  const request = (url,options={}) => fetchImpl(url,{
    ...options,signal:AbortSignal.any([signal,options.signal??AbortSignal.timeout(20_000)].filter(Boolean))
  });
  const layout = profile.chartLayout ?? 'south';
  if (type===doshaReportType) return createDoshaReport(profile,layout,language,{signal,env,request,onSource});
  if (type==='basic-matching') {
    const people = matchingPeople(profile);
    const [groom,bride] = people;
    const [data,charts] = await Promise.all([
      basicMatch(people,request),
      loadVedicBirthCharts({...groom,partner:bride},env,request)
    ]);
    if (charts.some(chart=>!chart.rows.find(row=>row.name==='Moon')?.nakshatra)) {
      throw new Error('The report could not verify both birth stars. Please try again.');
    }
    const pdf = await illustratedPages(type,profile,language,{basic:{
      people,charts,upgradePrice,...basicMatchingReading(data,language)
    }});
    return {pdf,pages:(await PDFDocument.load(pdf)).getPageCount()};
  }
  if (type==='matching') {
    const start = ()=>startDivineMatchingPdf(profile,env,request);
    const url = await (matchingSource ? matchingSource(start) : start());
    await onSource?.(url);
    return createMatchingReport(await downloadDivineMatchingPdf(url,request,signal),profile,layout,language,
      {signal,key:env.SARVAM_API_KEY,fetchImpl:request});
  }
  const charts = await loadVedicBirthCharts(profile,env,request);
  if (type==='basic-horoscope') {
    const chart = charts[0];
    const timingDeadline = AbortSignal.timeout(12_000);
    const timingRequest = (url,options) => request(url,{...options,signal:timingDeadline});
    const [reading,timing] = await Promise.all([
      bhavaHoroscope(profile,language,chart,{env,request}),
      basicHoroscopeTiming(profile,language,chart,{env,request:timingRequest}).catch(()=>null)
    ]);
    signal?.throwIfAborted();
    const copy = basicReportCopy[language];
    const sections = reading.sections.map(({topic,title,reading,reason,house,lord,placement,unlockQuestion})=>{
      const label = copy.sections[topic];
      const hook = {unlockQuestion,unlockLabel:copy.unlockLabels[topic]};
      if (topic==='personality') {
        const sign = localPoruthamValue(chart.ascendant,language);
        return {topic,title,reading,label,basis:copy.personalityBasis(sign,lord,placement),...hook};
      }
      return {topic,title,reading,label,reason,basis:copy.basis(house,lord,placement),...hook};
    });
    const findings = {sections,question:reading.question,upgradePrompt:copy.horoscopeUpgrade,...(timing ? {timing} : {})};
    const output = await PDFDocument.load(await illustratedPages(type,profile,language,{basic:{chart,findings,upgradePrice}}));
    await insertCharts(output,charts,layout,language,{position:3,branded:true,divisionalPreview:true});
    return {pdf:Buffer.from(await output.save()),pages:output.getPageCount(),findings};
  }
  const report = birthReportTypes[type];
  if (type==='vedic-life' && language==='ta') {
    const result = await createDivineLifeReport(profile,{signal,env,fetchImpl:request,onSource,chart:charts[0].rows});
    const output = await PDFDocument.load(result.pdf);
    const rows = await readPages(result.pdf,signal);
    const replaced = output.getPageIndices().filter(index=>index>0 && chartPage(rows[index]));
    for (const index of replaced.reverse()) output.removePage(index);
    const supplemental = replaced.length ? divisionalCharts(charts[0],[9,10,2]) : [];
    await insertCharts(output,[...charts,...supplemental],layout,language);
    return {pdf:Buffer.from(await output.save()),pages:output.getPageCount()};
  }
  let annual;
  if (type===annualReport) {
    const [birthReading, phases, providerReading] = await Promise.all([
      vedicAnnualReading(charts[0],profile.birth,language,env,request),
      annualHoroscopeCharts(profile,{signal,env,fetchImpl:request}),
      divineAnnualReading(profile,language,{signal,env,request,onSource,annualSource})
    ]);
    const yearly = vedicAnnualPhases(phases,language,profile.name,birthReading.topics);
    charts.push(...divisionalCharts(charts[0],[9,10,2]),...yearly.charts);
    annual = {timing:birthReading.timing,topics:[yearly.topics[0],...providerReading.topics]};
  }
  let source;
  if(report.start){
    let job=await report.start({...profile,language},env,request);
    for(let attempt=0; !job.pdfUrl && !job.failed && attempt<55; attempt++){
      await delay(4000,undefined,{signal});
      job=await refreshDivineWealth(job,request);
    }
    if(!job.pdfUrl)throw new Error('The report service could not finish this report.');
    await onSource?.(job.pdfUrl);
    source=await downloadDivineWealth(job,request);
  }
  const moon = charts[0].rows.find(row=>row.name==='Moon');
  const regional = Boolean(regionalBasicChart[language]);
  const wealth = type==='wealth' && !regional ? await prepareWealthLayout(source,profile,{signal,moon}) : null;
  const wealthMoon = type==='wealth' ? (wealth?.moon ?? moonBirthLabels(moon))[language] : undefined;
  const output = await PDFDocument.load(await illustratedPages(type,profile,language,{moon:wealthMoon,annual}));
  if(source){
    const original=await PDFDocument.load(source);
    const rows=wealth?.rows ?? await readPages(source,signal);
    const regionalLife = type==='vedic-life' && regional;
    const replaced=new Set(original.getPageIndices().filter(index=>chartPage(rows[index]) ||
      (regional && nativeReportChartPage(rows[index],index))));
    if (regional) {
      const script = language==='ml' ? /\p{Script=Malayalam}/gu : /\p{Script=Telugu}/gu;
      const prosePages = rows.slice(2).filter((page,index)=>!replaced.has(index+2) &&
        (page.map(row=>row.text).join(' ').match(script)?.length ?? 0)>=160);
      if (!replaced.size || prosePages.length<3) {
        throw new Error('The provider did not return a complete report in the selected language.');
      }
      // The Marriage report uses Saptamsa alongside Navamsa. Retain both in the selected layout.
      const divisions = type==='marriage' ? [9,7] : [9,10,2];
      charts.push(...divisionalCharts(charts[0],divisions));
    }
    if (wealth){
      await appendWealthLayout(output,original,wealth,language,replaced);
    } else {
      const keep=original.getPageIndices().slice(regionalLife ? 2 : 1).filter(index=>!replaced.has(index));
      if(!keep.length) throw new Error('The report service returned an incomplete PDF.');
      const pages=await output.copyPages(original,keep);
      pages.forEach(page=>output.addPage(page));
    }
    if(replaced.size && !regional) charts.push(...divisionalCharts(charts[0], [9,10,2]));
  }
  const regionalLife = type==='vedic-life' && Boolean(regionalBasicChart[language]);
  await insertCharts(output,charts,layout,language,{position:regionalLife?2:1,branded:regional || type===annualReport});
  if (type===annualReport) {
    const font=await output.embedFont(StandardFonts.Helvetica);
    for (const [index,page] of output.getPages().entries()) {
      page.drawText(`Astrovaish · ${index+1} / ${output.getPageCount()}`,{x:52,y:27,size:8,font,color:rgb(.35,.39,.36)});
    }
  }
  output.setAuthor('Astrovaish');
  output.setCreator('Astrovaish');
  output.setProducer('Astrovaish');
  const pdf=Buffer.from(await output.save());
  if(source || type===annualReport) await verifyReportBranding(pdf,signal);
  return {pdf,pages:output.getPageCount()};
}

async function createMatchingReport(source,profile,layout,language,{signal,key,fetchImpl}) {
  const rows = await readPages(source,signal,{includePositions:true});
  const matching = readMatchingPdf(rows,profile);
  const output = await PDFDocument.load(await illustratedPages('matching',profile,language,{matching}));
  const charts = [...matching.charts,...matching.charts.flatMap(chart=>divisionalCharts(chart,[9]))];
  await insertCharts(output,charts,layout,language);

  // Keep the provider's supporting report, with Astrovaish's cover and charts
  // taking the place of its default cover and fixed chart layout.
  const original = await PDFDocument.load(source);
  const keep = original.getPageIndices().slice(2).filter(index=>!chartPage(rows[index]));
  const localized = language==='ta' || Boolean(regionalBasicChart[language]);
  const supporting = localized
    ? await matchingSupportingPages(keep.map(index=>rows[index]),matching.people,{signal,key,fetchImpl,language}) : original;
  const pagesToCopy = localized ? supporting.getPageIndices() : keep;
  for (const page of await output.copyPages(supporting,pagesToCopy)) {
    output.addPage(page);
    // The provider numbers its pages in the bottom margin. Replace just that
    // label once the supporting pages have been placed in the new report.
    if (!localized) page.drawRectangle({x:page.getWidth()-99,y:0,width:99,height:17,color:rgb(1,1,1)});
  }
  output.setCreator('Astrovaish');
  output.setProducer('Astrovaish');
  const font = await output.embedFont(StandardFonts.Helvetica);
  const pages = output.getPages();
  pages.forEach((page,index)=>{
    const text = `${index+1} / ${pages.length}`;
    page.drawText(text,{font,size:9,color:rgb(.34,.39,.38),
      x:page.getWidth()-32-font.widthOfTextAtSize(text,9),y:28});
  });
  return {pdf:Buffer.from(await output.save()),pages:pages.length};
}

async function createDoshaReport(profile,layout,language,{signal,env,request,onSource}) {
  let source;
  try {
    let job = await startDivineDoshas(profile,env,request);
    for (let attempt=0; !job.pdfUrl && !source && !job.failed && attempt<50; attempt++) {
      await delay(4500,undefined,{signal});
      try {
        job = {...job,...await refreshDivineWealth(job,request)};
      } catch (error) {
        signal?.throwIfAborted();
        if (!job.pendingPdfUrl) throw error;
        source = await downloadDivineWealth({pdfUrl:job.pendingPdfUrl},request).catch(()=>null);
      }
    }
    if (!job.pdfUrl && !source) throw new Error('The source report did not finish.');
    const sourceUrl = job.pdfUrl ?? job.pendingPdfUrl;
    source ??= await downloadDivineWealth({pdfUrl:sourceUrl},request);
    await onSource?.(sourceUrl);
  } catch (error) {
    signal?.throwIfAborted();
    if (/insufficient report credits/i.test(error.message)) throw new Error('The report is temporarily unavailable.');
    throw new Error('The report could not complete the dosha checks. Please try again.',{cause:error});
  }
  const pages = await readPages(source,signal);
  const chart = doshaBirthChart(pages,profile);
  const doshas = doshaReadingFromPages(pages,language);
  doshas.generatedOn = new Intl.DateTimeFormat(language,{dateStyle:'long',timeZone:'Asia/Kolkata'}).format();
  const moon = moonBirthLabels(chart.rows.find(row=>row.name==='Moon'))[language];
  const output = await PDFDocument.load(await illustratedPages(doshaReportType,profile,language,{moon,doshas}));
  await insertCharts(output,[chart],layout,language,{branded:Boolean(regionalBasicChart[language])});
  output.setCreator('Astrovaish');
  output.setProducer('Astrovaish');
  return {
    pdf:Buffer.from(await output.save()),pages:output.getPageCount(),
    doshaStatuses:Object.fromEntries(doshas.findings.map(({key,status})=>[key,status]))
  };
}
