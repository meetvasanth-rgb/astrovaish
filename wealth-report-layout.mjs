import { registerReportBodyFonts, reportBodyFonts } from './report-body-fonts.mjs';
import PDFKit from 'pdfkit';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { nakshatraFromLongitude, prokeralaBirthParams, prokeralaGet, prokeralaPlanetRows } from './prokerala.mjs';
import { regionalBasicChart } from './basic-report-regional-copy.mjs';
import { signNames } from './kundli-timeline.mjs';
import { taStar } from './rahu-ketu-report.mjs';

const signs = Object.keys(signNames);
const signsHindi = ['मेष','वृषभ','मिथुन','कर्क','सिंह','कन्या','तुला','वृश्चिक','धनु','मकर','कुंभ','मीन'];
const starsHindi = ['अश्विनी','भरणी','कृत्तिका','रोहिणी','मृगशिरा','आर्द्रा','पुनर्वसु','पुष्य','आश्लेषा','मघा','पूर्व फाल्गुनी','उत्तर फाल्गुनी','हस्त','चित्रा','स्वाती','विशाखा','अनुराधा','ज्येष्ठा','मूल','पूर्वाषाढ़ा','उत्तराषाढ़ा','श्रवण','धनिष्ठा','शतभिषा','पूर्व भाद्रपद','उत्तर भाद्रपद','रेवती'];
const artFolder = new URL('./assets/report/vedic-life/',import.meta.url);
const headingPattern = /^(?:Financial Personality|Dhana Yogas|Career Income|Investment & Speculation|Jaimini Wealth|Property, Real Estate|Ancestral Karma|Saturn, Sadhe Sati|Sources of Income)/i;
const artwork = {
  overview:['wealth-perumal.jpg','Golden Perumal · Astrovaish artwork'],
  work:['career-wealth.jpg','Indian weavers · Charles D’Oyly · 1827'],
  home:['relationships.jpg','Couple Seated Under a Tree · Brooklyn Museum']
};
const chapterArt = [
  [/^Financial Personality/i,artwork.overview],
  [/^Career Income/i,artwork.work],
  [/^Ancestral Karma/i,artwork.home]
];

async function wealthPages(bytes, signal) {
  const {getDocument} = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({data:Uint8Array.from(bytes),isEvalSupported:false,useSystemFonts:false,verbosity:0});
  try {
    const pdf = await task.promise;
    const pages = [];
    for (let number=1; number<=pdf.numPages; number++) {
      signal?.throwIfAborted();
      const page = await pdf.getPage(number);
      const rows = [];
      for (const item of (await page.getTextContent()).items) {
        const y = item.transform?.[5];
        if (!item.str?.trim() || y<26 || item.height<6) continue;
        const x = item.transform[4];
        let row = rows.find(row=>Math.abs(row.y-y)<1.5);
        if (!row) rows.push(row={y,x,size:item.height,items:[]});
        row.x=Math.min(row.x,x);
        row.size=Math.max(row.size,item.height);
        row.items.push({x,text:item.str.trim()});
      }
      pages.push(rows.sort((a,b)=>b.y-a.y).map(row=>({
        ...row,text:row.items.sort((a,b)=>a.x-b.x).map(part=>part.text).join(' ').replace(/([0-9]) \./g,'$1.')
      })));
    }
    return pages;
  } finally {
    await task.destroy();
  }
}

function moonFromTable(pages) {
  for (const rows of pages) {
    if (!rows[0]?.text.match(/^Planetary Positions$/i)) continue;
    const row = rows.find(row=>/^Moon\b/i.test(row.text));
    if (!row) continue;
    const sign = signs.find(name=>row.items.some(item=>item.text===name));
    const degree = row.text.match(/(\d+)°\s*(\d+)[’']\s*(\d+(?:\.\d+)?)[”"]/u);
    if (!sign || !degree) continue;
    const index = signs.indexOf(sign);
    const longitude = index*30 + Number(degree[1]) + Number(degree[2])/60 + Number(degree[3])/3600;
    return {sign,fullDegree:longitude,...nakshatraFromLongitude(longitude)};
  }
}

export function moonBirthLabels(moon) {
  if(!moon?.nakshatra || !moon.pada || !signs.includes(moon.sign)) throw new Error('The report service could not verify the Moon sign and birth nakshatra.');
  const starIndex = Math.floor((((moon.fullDegree%360)+360)%360)/(360/27));
  return {
    en:[moon.sign,moon.nakshatra,String(moon.pada)],
    ta:[signNames[moon.sign],taStar(moon.nakshatra),String(moon.pada)],
    hi:[signsHindi[signs.indexOf(moon.sign)],starsHindi[starIndex],String(moon.pada)],
    ...Object.fromEntries(Object.entries(regionalBasicChart).map(([language,{terms}])=>
      [language,[terms[moon.sign],terms[moon.nakshatra],String(moon.pada)]]))
  };
}

export async function prepareWealthLayout(bytes, profile, {signal,env,fetchImpl,sourceHasCover=false,moon=undefined}={}) {
  const rows = await wealthPages(bytes,signal);
  moon ??= moonFromTable(rows);
  if (!moon) {
    const response = await prokeralaGet('astrology/planet-position',prokeralaBirthParams(profile.birth),env,fetchImpl);
    moon=prokeralaPlanetRows(response).find(row=>row.name==='Moon');
  }
  const intro = rows.slice(0,3).findIndex(page=>page.some(row=>/^CONTENTS$/i.test(row.text)));
  return {rows,first:sourceHasCover ? 1 : intro<0 ? 0 : intro,moon:moonBirthLabels(moon)};
}

function addIllustration(doc,[filename,credit],height=120) {
  const image = doc.openImage(fileURLToPath(new URL(filename,artFolder)));
  const scale = Math.min(420/image.width,height/image.height);
  const y = doc.y;
  doc.image(image,(doc.page.width-image.width*scale)/2,y,{width:image.width*scale,height:image.height*scale});
  doc.font('Helvetica').fontSize(10).fillColor('#596460').text(credit,52,y+image.height*scale+8,{
    width:doc.page.width-104,align:'center'
  });
  doc.y+=17;
}

async function reflowChapter(rows, continuation, art) {
  const doc = new PDFKit({size:'A4',margin:52});
  registerReportBodyFonts(doc);
  const chunks = [];
  const output = new Promise((resolve,reject)=>{
    doc.on('data',chunk=>chunks.push(chunk));
    doc.once('end',()=>resolve(Buffer.concat(chunks)));
    doc.once('error',reject);
  });
  const width = doc.page.width-104;
  const [title,...body] = rows;
  doc.font('Helvetica-Bold').fontSize(title.size+2).fillColor('#192e3b').text(title.text,{width});
  doc.moveDown(.7);
  if(art) addIllustration(doc,art);
  const paragraphs = [];
  for(const page of [body,...continuation]){
    for(let i=0;i<page.length;i++){
      const row = page[i], previous = page[i-1];
      const startsParagraph = previous && (previous.y-row.y>previous.size*2.05 || Math.abs(previous.size-row.size)>1);
      if (!paragraphs.length || startsParagraph || /^[•]|^\d+\. /u.test(row.text)) paragraphs.push({text:row.text,size:row.size});
      else paragraphs.at(-1).text += ' '+row.text;
    }
  }
  for (const paragraph of paragraphs) {
    doc.font(reportBodyFonts.en).fontSize(paragraph.size+2).fillColor('#384a4e').text(paragraph.text,{width,lineGap:4});
    doc.moveDown(.6);
  }
  doc.end();
  return PDFDocument.load(await output);
}

export async function appendWealthLayout(result, source, layout, language, replaced=new Set()) {
  const footerFont = await result.embedFont(StandardFonts.Helvetica);
  const addPageNumber = page=>page.drawText('Astrovaish  ·  '+result.getPageCount(),{
    x:52,y:19,size:10,font:footerFont,color:rgb(.32,.38,.4)
  });
  let artworkCount = 0;
  const hasRecognizedChapters = language==='en' && layout.rows.some(rows=>chapterArt.some(([pattern])=>pattern.test(rows[0]?.text ?? '')));
  for(let i=layout.first;i<layout.rows.length;i++){
    if (replaced.has(i)) continue;
    const rows=layout.rows[i], title=rows[0];
    const plainChapter = language==='en' && title && headingPattern.test(title.text) && rows.length>2 &&
      rows.slice(1).every(row=>row.size<=13 && row.x<108);
    if(plainChapter){
      const continuations=[];
      while(!replaced.has(i+1) && layout.rows[i+1]?.length && layout.rows[i+1].every(row=>row.size<=12 && row.x<108)) {
        continuations.push(layout.rows[++i]);
      }
      const art=chapterArt.find(([pattern])=>pattern.test(title.text))?.[1];
      if(art)artworkCount++;
      const chapter=await reflowChapter(rows,continuations,art);
      const pages=await result.copyPages(chapter,chapter.getPageIndices());
      for(const page of pages){result.addPage(page);addPageNumber(page);}
    }else{
      const original=source.getPage(i);
      const {width,height}=original.getSize();
      const cropped=await result.embedPage(original,{left:0,bottom:25,right:width,top:height});
      const scale=13/11;
      const sparse = rows.length>0 && rows.at(-1).y>325;
      const art = !hasRecognizedChapters && sparse && artworkCount<3 && i>layout.first+3 && i>layout.rows.length*(artworkCount+1)/4
        ? Object.values(artwork)[artworkCount] : null;
      const page=result.addPage([width*scale,height*scale]);
      page.drawPage(cropped,{x:0,y:25*scale,xScale:scale,yScale:scale});
      if(art){
        const image=await result.embedJpg(await readFile(new URL(art[0],artFolder)));
        const dimensions=image.scaleToFit(355,170);
        const y=rows.at(-1).y*scale-dimensions.height-45;
        page.drawImage(image,{x:(page.getWidth()-dimensions.width)/2,y,...dimensions});
        page.drawText(art[1],{x:(page.getWidth()-footerFont.widthOfTextAtSize(art[1],10))/2,y:y-16,size:10,font:footerFont,color:rgb(.32,.38,.4)});
        artworkCount++;
      }
      addPageNumber(page);
    }
  }
}
