import PDFKit from 'pdfkit';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { startDivineDoshas, startDivineLife, startDivineMarriage, startDivineWealth, refreshDivineWealth, downloadDivineWealth } from './wealth-report.mjs';
import { createDivineLifeReport, readPages, verifyReportBranding } from './divine-life-report.mjs';

import { appendWealthLayout, moonBirthLabels, prepareWealthLayout } from './wealth-report-layout.mjs';
import { annualReport } from './annual-horoscope.mjs';
import { divisionalCharts, loadVedicBirthCharts, makeVedicChartPages } from './vedic-chart-addon.mjs';
import { vedicAnnualReading } from './vedic-annual-reading.mjs';
import { doshaBirthChart, doshaReadingFromPages, doshaReportType } from './dosha-remedies.mjs';
import { downloadDivineMatchingPdf, readMatchingPdf, startDivineMatchingPdf } from './divine-matching.mjs';
import { localPoruthamValue, poruthamCopy, poruthamFactors, poruthamResult } from './porutham-report-copy.mjs';
import { tamilMatchingSupportingPages } from './tamil-matching-support.mjs';

const file = path => fileURLToPath(new URL('./assets/' + path, import.meta.url));
const standardLanguages = ['en','ta','hi'];
export const birthReportTypes = Object.freeze({
  'vedic-life': { titles:['Full Horoscope','முழுமையான ஜாதகம்','संपूर्ण जन्म कुंडली'], art:'full-horoscope', start:startDivineLife },
  [annualReport]: { titles:['Personalized Horoscope 2027','2027 தனிப்பட்ட ஜாதகப் பலன்','2027 व्यक्तिगत वार्षिक राशिफल'], art:'ganesha-annual-cover' },
  [doshaReportType]: { titles:['Doshas & Remedies','தோஷங்களும் பரிகாரங்களும்','दोष और उपाय'], art:'shiva-annual' },
  wealth: { titles:['Wealth & Finance','செல்வமும் நிதியும்','धन और वित्त'], art:'wealth-perumal', start:startDivineWealth },
  marriage: { titles:['Marriage & Family','திருமணமும் குடும்பமும்','विवाह और परिवार'], art:'relationships', start:startDivineMarriage },
  matching: { titles:['Kundli Matching','ஜாதகப் பொருத்தம்','कुंडली मिलान'], art:'shiva-parvati-matching' }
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
const artCredits = {
  'career-wealth':'A Tantee or Indian Weavers · Charles D’Oyly · 1827',
  relationships:'Couple Seated Under a Tree · Brooklyn Museum'
};
const annualMethodLabel = {
  en:'Vedic astrology · Year ahead',
  ta:'வேத ஜோதிடம் · ஆண்டுப் பலன்',
  hi:'वैदिक ज्योतिष · वर्षफल'
};

function renderMatchingPages(doc,language,matching,{w,header,body,bodyFont,addArtwork}) {
  const copy = poruthamCopy[language];
  const score = ({obtained,maximum}) => `${obtained} / ${maximum}`;
  const value = text => localPoruthamValue(text,language);
  const ink = '#384a4e', gold = '#93632d', teal = '#285d58';
  const tones = {good:teal,satisfactory:gold,concern:'#8a4938'};
  const detailsTitle = factor => poruthamFactors[factor.id][language][0];
  const drawLine = y => doc.moveTo(52,y).lineTo(52+w,y).strokeColor('#e6ddcd').stroke();
  const startPage = title => { doc.addPage(); header(title); };
  const fitHeight = (text,size,width=w,lineGap=5) => bodyFont(text,size).heightOfString(text,{width,lineGap});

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
    bodyFont(status,11).fillColor(tones[factor.status]).text(status,52+titleWidth+14,y+1,{width:statusWidth,lineGap:5});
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
  const resultLabel = {en:'What your result means',ta:'உங்கள் முடிவின் விளக்கம்',hi:'आपके परिणाम का अर्थ'}[language];
  for (let offset=0; offset<matching.factors.length; offset+=2) {
    startPage(copy.detail);
    for (const factor of matching.factors.slice(offset,offset+2)) {
      const [title,meaning,prompt] = poruthamFactors[factor.id][language];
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
        bodyFont(text,11).fillColor(ink).text(text,62+index*(w/2),compareY,{width:compareWidth,lineGap:5});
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
  detailText({en:'The supplementary DivineAPI pages that follow are in English.',
    ta:'அடுத்த பகுதியில் மூல அறிக்கையின் கணக்குகளும் விளக்கங்களும் தமிழில் தரப்பட்டுள்ளன.',
    hi:'आगे दिए गए DivineAPI के पूरक पृष्ठ अंग्रेज़ी में हैं।'}[language],doc.y+10,11);
}

async function illustratedPages(type, profile, language, {matching,moon,annual,doshas}={}) {
  const report = birthReportTypes[type], lang = standardLanguages.indexOf(language), copy = labels[language];
  const doc = new PDFKit({size:'A4',margin:52,info:{Title:`Astrovaish · ${report.titles[lang]}`,Author:'Astrovaish'}});
  const chunks = [];
  const output = new Promise((resolve,reject)=>{
    doc.on('data',chunk=>chunks.push(chunk));
    doc.once('end',()=>resolve(Buffer.concat(chunks)));
    doc.once('error',reject);
  });
  doc.registerFont('Tamil',file('fonts/NotoSansTamil-Regular.ttf'));
  doc.registerFont('Hindi',file('fonts/NotoSansDevanagari.ttf'));
  const font = {en:'Helvetica',ta:'Tamil',hi:'Hindi'}[language];
  const w = doc.page.width - 104;
  const fontIncrease = type==='wealth' ? 2 : 0;
  function bodyFont(text,size) {
    const matchingFont = matching && /\p{Script=Tamil}/u.test(text) ? 'Tamil'
      : matching && /\p{Script=Devanagari}/u.test(text) ? 'Hindi' : font;
    const textFont = (matching || annual || doshas) && /^[\x20-\x7E]+$/.test(text) ? 'Helvetica' : matchingFont;
    return doc.font(textFont).fontSize(size+fontIncrease);
  }
  function body(text,y,size=11,color='#384a4e',options={}) {
    bodyFont(text,size).fillColor(color).text(text,52,y,{width:w,lineGap:5,...options});
  }
  function header(title) {
    doc.font('Helvetica-Bold').fontSize(11+fontIncrease).fillColor('#93632d').text('ASTROVAISH',52,55);
    doc.moveTo(52,79).lineTo(52+w,79).strokeColor('#d9cebb').stroke();
    body(title,92,27);
  }
  function addArtwork(art, maxWidth, maxHeight) {
    const image = doc.openImage(file('report/vedic-life/'+art+'.jpg'));
    const scale = Math.min(maxWidth/image.width,maxHeight/image.height);
    const width = image.width*scale, height = image.height*scale;
    const y = doc.y + 20;
    doc.image(image,(doc.page.width-width)/2,y,{width,height});
    doc.y = y + height;
  }
  if (matching) {
    const mark = fileURLToPath(new URL('./public/astrovaish-deepam-favicon.png',import.meta.url));
    doc.image(mark,52,48,{width:34,height:34});
    doc.font('Times-Bold').fontSize(18).fillColor('#10392f').text('Astrovaish',96,56);
    doc.moveTo(52,92).lineTo(52+w,92).strokeColor('#d9cebb').stroke();
    body(report.titles[lang],103,27);
    body(poruthamCopy[language].method,doc.y+9,12,'#93632d');
  } else header(report.titles[lang]);
  const art = report.art;
  const image = doc.openImage(file('report/vedic-life/'+art+'.jpg'));
  const scale = matching ? Math.min(w/image.width,(language==='en'?292:226)/image.height) : type === annualReport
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
  doc.y += 27;
  for (const [index,{name,birth,gender}] of (matching?.people ?? [profile]).entries()) {
    if (matching) body(poruthamCopy[language][gender==='male'?'groom':'bride'],doc.y,11,'#93632d');
    body(name,doc.y,18);
    const date = [birth.day,birth.month,birth.year].join('/');
    const time = [birth.hour,birth.min].map(number=>String(number).padStart(2,'0')).join(':');
    body(`${copy[0]}  ${date}    ·    ${copy[1]}  ${time}`,doc.y+4);
    if ((matching || annual || doshas) && language!=='en') {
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
  if(moon) {
    const moonLabels = {
      en:['Moon sign (Rasi)','Birth Nakshatra','Pada'],
      ta:['சந்திர ராசி','ஜென்ம நட்சத்திரம்','பாதம்'],
      hi:['चंद्र राशि','जन्म नक्षत्र','चरण']
    }[language];
    const y = doc.y;
    doc.roundedRect(43,y-10,w+18,105,8).fill('#edf5f2');
    moonLabels.forEach((label,index)=>body(label+'  ·  '+moon[index],y+index*27));
  }
  if (matching) renderMatchingPages(doc,language,matching,{w,header,body,bodyFont,addArtwork});
  if (annual) {
    for (const {title,art,paragraphs} of annual.topics) {
      doc.addPage();
      header(title);
      if (art) {
        const image = doc.openImage(file('report/vedic-life/'+art+'.jpg'));
        const scale = Math.min(w/image.width,320/image.height);
        const y = doc.y + 18;
        doc.image(image,(doc.page.width-image.width*scale)/2,y,{width:image.width*scale});
        doc.y = y + image.height*scale;
        if (artCredits[art]) body(artCredits[art],doc.y+8,8);
      }
      for (const paragraph of paragraphs) body(paragraph,doc.y+16,14);
    }
    const {title,intro,periods} = annual.timing;
    doc.addPage();
    header(title);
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
    const height = (text,size,width=w,lineGap=5) => bodyFont(text,size).heightOfString(text,{width,lineGap});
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
      bodyFont(caption,9).fillColor('#384a4e').text(caption,photoX,y+photoHeight+4,centered);
      doc.font('Helvetica').fontSize(8).fillColor('#596460')
        .text(photo.photographer,photoX,doc.y+2,{...centered,link:photo.source})
        .text(photo.license,photoX,doc.y+1,{...centered,link:photo.licenseUrl});
      const resized = doshaLabels.resizedPhoto;
      bodyFont(resized,8).fillColor('#596460').text(resized,photoX,doc.y+1,centered);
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
    doc.addPage();
    header(copy[3]);
    body(copy[4],doc.y+14,13);
  }
  doc.end();
  return output;
}

// These headings identify the dedicated birth and divisional chart pages. Other interpretation and table pages stay intact.
const chartHeadings = /^(?:horoscopecharts|birthchart|rasichart|lagna(?:chart|kundli)|navam[sś](?:h)?a(?:chart|\()|dasa[mṃ]s(?:h)?a(?:chart|\()|horachart|ஜாதக(?:வரை|வைர)படங்கள்|ராசிக்கட்டம்|ராசிகட்டம்|நவாம்சக்கட்டம்|நவாம்சகட்டம்|தசாம்சக்கட்டம்|தசாம்சகட்டம்|(?:ேஹா|ஹோ)ராகட்டம்|(?:जन्म|लग्न|राशि)(?:कुंडली|कुण्डली|चार्ट)|(?:नवमांश|नवांश|दशमांश|होरा)(?:कुंडली|कुण्डली|चार्ट|\())/iu;
function chartPage(rows) {
  return rows.slice(0,2).some(row=>chartHeadings.test(row.text.replace(/[\s\0]/gu,'').normalize('NFC')));
}

async function insertCharts(output, charts, layout, language) {
  const rendered = await makeVedicChartPages(charts,layout,language);
  const pages = await output.copyPages(rendered,rendered.getPageIndices());
  pages.forEach((page,index)=>output.insertPage(1+index,page));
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

export async function createIllustratedReport(type, profile, language, {signal,env=process.env,fetchImpl=fetch,onSource,matchingSource}={}) {
  const request = (url,options={}) => fetchImpl(url,{
    ...options,signal:AbortSignal.any([signal,options.signal??AbortSignal.timeout(20_000)].filter(Boolean))
  });
  const layout = profile.chartLayout ?? 'south';
  if (type===doshaReportType) return createDoshaReport(profile,layout,language,{signal,env,request,onSource});
  if (type==='matching') {
    const start = ()=>startDivineMatchingPdf(profile,env,request);
    const url = await (matchingSource ? matchingSource(start) : start());
    await onSource?.(url);
    return createMatchingReport(await downloadDivineMatchingPdf(url,request,signal),profile,layout,language,
      {signal,key:env.SARVAM_API_KEY,fetchImpl:request});
  }
  const charts = await loadVedicBirthCharts(profile,env,request);
  const report = birthReportTypes[type];
  if (type==='vedic-life' && language==='ta') {
    const result = await createDivineLifeReport(profile,{signal,env,fetchImpl:request,onSource,chart:charts[0].rows});
    const output = await PDFDocument.load(result.pdf);
    const rows = await readPages(result.pdf,signal);
    const replaced = output.getPageIndices().filter(index=>index>0 && chartPage(rows[index]));
    replaced.toReversed().forEach(index=>output.removePage(index));
    const supplemental = replaced.length ? divisionalCharts(charts[0],[9,10,2]) : [];
    await insertCharts(output,[...charts,...supplemental],layout,language);
    return {pdf:Buffer.from(await output.save()),pages:output.getPageCount()};
  }
  const annual = type===annualReport ? await vedicAnnualReading(charts[0],profile.birth,language,env,request) : null;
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
  const wealth = type==='wealth' ? await prepareWealthLayout(source,profile,{signal,moon}) : null;
  const output = await PDFDocument.load(await illustratedPages(type,profile,language,{moon:wealth?.moon[language],annual}));
  if(source){
    const original=await PDFDocument.load(source);
    const rows=wealth?.rows ?? await readPages(source,signal);
    const replaced=new Set(original.getPageIndices().filter(index=>chartPage(rows[index])));
    if (wealth){
      await appendWealthLayout(output,original,wealth,language,replaced);
    } else {
      const keep=original.getPageIndices().slice(1).filter(index=>!replaced.has(index));
      if(!keep.length) throw new Error('The report service returned an incomplete PDF.');
      const pages=await output.copyPages(original,keep);
      pages.forEach(page=>output.addPage(page));
    }
    if(replaced.size) charts.push(...divisionalCharts(charts[0], [9,10,2]));
  }
  await insertCharts(output,charts,layout,language);
  output.setAuthor('Astrovaish');
  output.setCreator('Astrovaish');
  output.setProducer('Astrovaish');
  const pdf=Buffer.from(await output.save());
  if(source) await verifyReportBranding(pdf,signal);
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
  const supporting = language==='ta' ? await tamilMatchingSupportingPages(keep.map(index=>rows[index]),matching.people,{signal,key,fetchImpl}) : original;
  const pagesToCopy = language==='ta' ? supporting.getPageIndices() : keep;
  for (const page of await output.copyPages(supporting,pagesToCopy)) {
    output.addPage(page);
    // The provider numbers its pages in the bottom margin. Replace just that
    // label once the supporting pages have been placed in the new report.
    if (language!=='ta') page.drawRectangle({x:page.getWidth()-99,y:0,width:99,height:17,color:rgb(1,1,1)});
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
  await insertCharts(output,[chart],layout,language);
  output.setCreator('Astrovaish');
  output.setProducer('Astrovaish');
  return {
    pdf:Buffer.from(await output.save()),pages:output.getPageCount(),
    doshaStatuses:Object.fromEntries(doshas.findings.map(({key,status})=>[key,status]))
  };
}
