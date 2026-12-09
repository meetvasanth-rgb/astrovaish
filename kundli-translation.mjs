import { createHash } from 'node:crypto';
import { PNG } from 'pngjs';
import { createRequire } from 'node:module';
import { dirname,join } from 'node:path';
import {planetNames,signNames} from './kundli-timeline.mjs';

const require = createRequire(import.meta.url);
const broken = /[\u0000-\u0008\u0900-\u0b7f\u0c00-\u0dff\u25cc\u2bd1\ufffd]/gu;
const names = new Map([
  ...Object.entries(planetNames), ...Object.entries(signNames),
  ['House','வீடு'],['Planets','கிரகங்கள்'],['Sign','ராசி'],['Degrees','பாகை'],
  ['Sign Lord','ராசி அதிபதி'],['Nakshatra','நட்சத்திரம்'],['Nakshatra Lord','நட்சத்திர அதிபதி'],
  ['Bhav Madhya','வீட்டின் மையம்'],['Bhav Sandhi','வீட்டின் எல்லை'],
  ['Basic Details','பிறப்பு விவரங்கள்'],['Panchang Details','பஞ்சாங்க விவரங்கள்'],['Tithi','திதி'],
  ['Basic Astrological Details','அடிப்படை ஜோதிட விவரங்கள்'],['Astrological Details','ஜோதிட விவரங்கள்'],
  ['Ghat Chakra','காத சக்கரம்'],['Planetary Positions','கிரக நிலைகள்'],
  ['Latitude','அட்சரேகை'],['Longitude','தீர்க்கரேகை'],['Timezone','நேர மண்டலம்'],
  ['Ayanamsha','அயனாம்சம்'],['Sunrise','சூரிய உதயம்'],['Sunset','சூரிய அஸ்தமனம்'],
  ['Varna','வர்ணம்'],['Vashya','வசியம்'],['Yoni','யோனி'],['Gan','கணம்'],['Nadi','நாடி'],
  ['Yog','யோகம்'],['Karan','கரணம்'],['Charan','பாதம்'],['Yunja','யுஞ்சம்'],
  ['Tatva','தத்துவம்'],['Name Alphabet','பெயரின் முதல் ஒலி'],['Paya','பாயா'],
  ['Ascendant Lord','லக்ன அதிபதி'],['Month','மாதம்'],['Day','கிழமை'],['Prahar','பிரஹர்'],
  ['Wednesday','புதன்'],['Saturday','சனி'],['Silver','வெள்ளி'],['Water','நீர்'],['Earth','நிலம்'],
  ['Shukla-Ashtami','வளர்பிறை அஷ்டமி'],['Shukla-Navami','வளர்பிறை நவமி'],
  ['Ashlesha','ஆயில்யம்'],['Ashwini','அசுவினி'],['Vishakha','விசாகம்'],['Swati','சுவாதி'],
  ['Anuradha','அனுஷம்'],['Purva Shadha','பூராடம்'],['Vishti','விஷ்டி'],['Vriddhi','விருத்தி'],
  ['Vipra','விப்ரம்'],['Vaishya','வைசியம்'],['Jalchar','நீர்வாழ்'],['Marjaar','பூனை'],
  ['Rakshasa','ராட்சசம்'],['Ant','அந்திய நாடி'],['Adi','ஆதி நாடி'],['Du','டு'],
  ['Pausha','பௌஷம்'],['Vyaghat','வியாகாதம்'],['Naag','நாகம்'],['Madhya','மத்தியம்'],
  ['Benefic','சுப கிரகம்'],['Malefic','அசுப கிரகம்'],['Neutral','சமநிலை'],['Retrograde','வக்கிரம்'],['R','வக்கிரம்'],
  ['Hast','அஸ்தம்'],['Mrigshira','மிருகசீரிடம்'],['Rohini','ரோகிணி'],['Ardra','திருவாதிரை'],
  ['Uttra Phalguni','உத்திரம்'],['Pushya','பூசம்'],['Shravan','திருவோணம்'],['Bharni','பரணி'],
  ['Yellow Sapphire','புஷ்பராகம்'],['Blue Sapphire','நீலக்கல்'],['Diamond','வைரம்'],
  ['Pearl','முத்து'],['Red Coral','சிவப்புப் பவளம்'],['Emerald','மரகதம்'],
  ['Recommended','பரிந்துரைக்கப்படுகிறது'],['Not Recommended','பரிந்துரைக்கப்படவில்லை']
]);
const date = /\b\d{1,2}[-/]\d{1,2}[-/]\d{4}\b/g;
const tamilLetter = /[\u0b85-\u0bb9]/u;
const zodiacTerms=new RegExp(`\\b(?:${Object.keys(signNames).join('|')})\\b`,'g');
const medicalCancer=/\b(?:cancer\s+(?:risk|diagnosis|screening|treatment|patients?|cells?|research|symptoms|rates)|(?:lung|breast|colon|skin|prostate|stomach|throat)\s+cancer|cancer\s+of\s+the|(?:risk|history|symptoms)\s+of\s+cancer)\b/gi;
const chartLabel=/^(?:ASC|Asc|Su|Mo|Ma|Me|Ju|Ve|Sa|Ra|Ke|Ne|Ur|Pl)$/;
const gemstoneTitle=/^(?:.+?\s)?(?:sapphire|diamond|pearl|coral|ruby|emerald|gomed|hessonite|cat['’]s eye)(?:\s+(?:not )?recommended)?$/i;
const chapters = [
  [/your kundli and its calculations/i,'ஜாதகக் கணக்குகள்'],
  [/key elements of your kundli/i,'ஜாதகத்தின் முக்கிய அம்சங்கள்'],
  [/dosha,? healing/i,'தோஷங்களும் பரிகாரங்களும்'],
  [/comprehensive kundli analysis/i,'வாழ்க்கையின் பல துறைகள்'],
  [/planetary influences and predictions/i,'கிரகங்களின் தாக்கங்களும் பலன்களும்'],
  [/your future forecast/i,'எதிர்கால தசா பலன்கள்']
];
const diagramPages=[
  [/^Horoscope Charts$/i,'ராசி, சந்திர மற்றும் நவாம்சக் கட்டங்கள்'],
  [/^House Cusps and Sandhi$/i,'வீடுகளின் மையமும் எல்லையும்'],
  [/^Divisional Charts$/i,'வர்க்கக் கட்டங்கள்'],
  [/^Composite$|^Five-fold Friendship$/i,'கிரக நட்பு அட்டவணை'],
  [/Bhinnashtak/i,'பின்னாஷ்டகவர்க்கம்'],
  [/^Sarvashtak Varga$/i,'சர்வாஷ்டகவர்க்கம்'],
  [/^Yogini Dasha/i,'யோகினி தசா அட்டவணை']
];

function redact(text, {name,birth}) {
  for(const value of [name,...birth.place.split(',').map(part=>part.trim()),String(birth.lat),String(birth.lon)]) {
    if(!value || value.length<2)continue;
    const escaped = value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    text=text.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escaped.replace(/\s+/g,'\\s+')}(?![\\p{L}\\p{N}])`,'giu'),'');
  }
  const day=String(birth.day).padStart(2,'0');
  const month=String(birth.month).padStart(2,'0');
  const time=`${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')}`;
  return text.replaceAll(time,'').replace(new RegExp(`\\b0?${Number(day)}[-/]0?${Number(month)}[-/]${birth.year}\\b`,'g'),'')
    .replace(broken,'').replace(/https?:\/\/\S+/g,'').trim();
}

function splitText(text) {
  const parts=[];
  while(text.length>1850){
    const boundary=Math.max(text.lastIndexOf('. ',1848)+1,text.lastIndexOf('\n',1850));
    const end=boundary>950?boundary:text.lastIndexOf(' ',1850);
    if(end<1)throw new Error('A Kundli paragraph could not be prepared for Tamil translation.');
    parts.push(text.slice(0,end).trim());
    text=text.slice(end).trim();
  }
  if(text)parts.push(text);
  return parts;
}

function safeTamil(text) {
  return text.normalize('NFC').replaceAll('சமাপ্তி','முடிவு').replace(broken,'')
    .replace(/(^|[\s(])([\u0bbe-\u0bcd])/gu,'$1')
    .replace(/[ \t]+/g,' ').trim();
}

function tamilCells(text) {
  if(names.has(text))return names.get(text);
  return text.replace(/\b\d+(?:st|nd|rd|th)\b/g, value=>value.replace(/[a-z]+$/,''))
    .replace(/\b(?:Not Recommended|Sign Lord|Nakshatra Lord|Uttra Phalguni|Yellow Sapphire|Blue Sapphire|Red Coral|[A-Za-z]+)\b/g,
      value=>names.get(value)??value);
}

export function prepareTamilProse(text) {
  const matches=[...text.matchAll(medicalCancer)];
  return text.replace(zodiacTerms,(term,offset)=>
    matches.some(match=>offset>=match.index && offset<match.index+match[0].length) ? term : signNames[term]);
}

function planetInterpretation(text) {
  const match=/^(?:The )?(\w+), (a neutral planet|a beneficial planet for you|a planet that may cause some challenges for you),.*?\b(\d+)(?:st|nd|rd|th) house,.*?\bsign of (\w+)\. (?:This advantageous position is likely to bring some good opportunities your way|This favorable placement brings positive influences into your life|This particular placement might bring a few obstacles, so it's important to be mindful of its influence)\.$/i.exec(text);
  if(!match || !planetNames[match[1]] || !signNames[match[4]])return null;
  const [,planet,assessment,house,sign]=match;
  const placement=`${planetNames[planet]} உங்கள் ${house}ஆம் வீட்டில், ${signNames[sign]} ராசியில் இருக்கிறார்.`;
  const meaning=assessment.toLowerCase()==='a neutral planet'
    ? 'இந்த கிரகத்தின் தாக்கம் கலவையாக இருக்கலாம். சூழலைப் பொறுத்து நல்ல வாய்ப்புகளும் உருவாகலாம்.'
    : assessment.toLowerCase()==='a beneficial planet for you'
      ? 'இந்த அமைப்பை ஜோதிட மரபு சாதகமாகக் கருதுகிறது.'
      : 'இந்த அமைப்பால் சில சவால்கள் வரலாம் என்று ஜோதிட மரபில் கருதப்படுகிறது.';
  return `${placement} ${meaning}`;
}

function readingRows(items) {
  const rows=[];
  for(const item of items){
    if(!item.str.trim() || item.transform[5]<32)continue;
    const [, , , , x,y]=item.transform;
    const row=rows.find(line=>Math.abs(y-line.y)<=2);
    const cell={x,end:x+item.width,text:item.str.trim(),size:Math.abs(item.transform[3])};
    if(row)row.cells.push(cell);
    else rows.push({y,cells:[cell]});
  }
  const result=[];
  for(const {y,cells} of rows.sort((left,right)=>right.y-left.y)){
    const spans=[];
    for(const cell of cells.sort((a,b)=>(b.end-b.x)-(a.end-a.x))){
      const overlap=spans.find(span=>Math.min(cell.end,span.end)-Math.max(cell.x,span.x)>2);
      if(!overlap){spans.push({...cell});continue;}
      const left=cell.x<overlap.x;
      const candidate=left?cell:overlap;
      const next=left?overlap:cell;
      if(next.end<=candidate.end+2)continue;
      let shared=Math.min(candidate.text.length,next.text.length);
      while(shared && !candidate.text.endsWith(next.text.slice(0,shared)))shared--;
      if(shared){
        overlap.text=candidate.text+next.text.slice(shared);
        overlap.x=candidate.x;
        overlap.end=next.end;
      }
    }
    spans.sort((a,b)=>a.x-b.x);
    result.push({y,cells:spans});
  }
  return result;
}

function birthTables(rows, birth) {
  const pad=value=>String(value).padStart(2,'0');
  const main=[
    ['பிறந்த தேதி',`${pad(birth.day)}-${pad(birth.month)}-${birth.year}`],
    ['பிறந்த நேரம்',`${pad(birth.hour)}:${pad(birth.min)}`],
    ['பிறந்த இடம்',birth.place]
  ];
  let left=main;
  const panchang=[], astrology=[], ghat=[];
  let right=panchang;
  for(const {cells,y} of rows){
    if(y>700)continue;
    for(const [side,table] of [[cells.filter(cell=>cell.x<290),left],[cells.filter(cell=>cell.x>=290),right]]){
      const text=side.map(cell=>cell.text).join(' ');
      if(/^Ghat Chakra$/i.test(text)){left=ghat;continue;}
      if(/^Astrological Details$/i.test(text)){right=astrology;continue;}
      if(side.length!==2 || /^(?:Date of|Time of|Place of|birth)$/i.test(side[0].text))continue;
      table.push(side.map(cell=>tamilCells(cell.text)));
    }
  }
  return [
    {heading:names.get('Basic Astrological Details')},
    {heading:'பிறப்பு விவரங்கள்',table:main},
    {heading:'பஞ்சாங்க விவரங்கள்',table:panchang},
    {heading:'ஜோதிட விவரங்கள்',table:astrology},
    {heading:'காத சக்கரம்',table:ghat}
  ].filter(block=>!block.table || block.table.length);
}

export function extractKundliBlocks(items, profile) {
  const rows=readingRows(items);
  const sourceTitle=rows[0]?.cells.map(cell=>cell.text).join(' ');
  if(/^Basic Astrological Details$/i.test(sourceTitle))return birthTables(rows,profile.birth);
  const blocks=[];
  let paragraph='';
  let previous=null;
  const flush=()=>{
    for(const part of splitText(paragraph)){
      const text=planetInterpretation(part);
      blocks.push(text?{text,planetNote:true}:{input:part});
    }
    paragraph='';
  };
  for(const {y,cells:spans} of rows){
    const prose=spans.filter(cell=>!cell.text.split(/\s+/).every(word=>chartLabel.test(word)));
    if(!prose.length)continue;
    const columns=prose.some((cell,i)=>i && cell.x-prose[i-1].end>17);
    const line=redact(prose.map(cell=>cell.text).join(' ').replace(/\s+/g,' '),profile);
    if(!line||/^Basic Details$|^Date of birth|^Time of birth|^Place of birth|^Latitude|^Longitude/i.test(line))continue;
    const chapter=chapters.find(([pattern])=>pattern.test(line));
    const size=Math.max(...prose.map(cell=>cell.size));
    const gemstone=gemstoneTitle.test(line);
    const isTitle=chapter || gemstone || size>=15 && !columns && !/[.!]$/.test(line) && line.length<115;
    if(isTitle || columns){
      flush();
      if(chapter)blocks.push({heading:chapter[1]});
      else if(isTitle){
        const translated=tamilCells(line);
        blocks.push(gemstone&&!/[A-Za-z]/.test(translated)?{heading:translated,feature:true}:{input:line,title:true,feature:gemstone});
      } else {
        const planetTable=/^Planetary Positions$/i.test(sourceTitle)&&y>=340;
        const row=planetTable
          ? [40,113,133,201,263,329,422,519].map((x,i,starts)=>prose.filter(
            cell=>cell.x>=x-4 && (i===starts.length-1 || cell.x<starts[i+1]-4)
          ).map(cell=>tamilCells(cell.text)).join(' '))
          : prose.map(cell=>redact(cell.text,profile)).filter(Boolean).map(tamilCells);
        blocks.push({table:[row]});
      }
      previous=null;
      continue;
    }
    if(previous && (previous.y-y>Math.max(24,previous.size*1.9) || /^\d+[.)]\s/.test(line)))flush();
    paragraph=paragraph?`${paragraph} ${line}`:line;
    previous={y,size};
  }
  flush();
  return blocks;
}

async function translate(text, key, fetchImpl, signal, schedule) {
  if(!/\p{Letter}/u.test(text))return text;
  let lastStatus;
  for(let attempt=0;attempt<3;attempt++){
    await schedule();
    const response=await fetchImpl('https://api.sarvam.ai/translate',{
      method:'POST',signal:AbortSignal.any([signal,AbortSignal.timeout(30_000)]),
      headers:{'Content-Type':'application/json','api-subscription-key':key},
      body:JSON.stringify({input:prepareTamilProse(text),source_language_code:'en-IN',target_language_code:'ta-IN',model:'sarvam-translate:v1',mode:'formal'})
    });
    lastStatus=response.status;
    if(response.ok){
      let result=safeTamil(String((await response.json()).translated_text||''));
      if(prepareTamilProse(text)!==text && /\bCancer\b/.test(text) && !text.match(medicalCancer)?.length)
        result=result.replace(/புற்று\s*நோய்(?:யில்)?|\bCancer\b/g,'கடகம்');
      const originalDates=[...new Set(text.match(date)??[])];
      const resultDates=new Set(result.match(date)??[]);
      const missingDates=originalDates.filter(value=>!resultDates.has(value));
      return missingDates.length?`${result}\nமூல அறிக்கையின் தேதிகள்: ${missingDates.join(', ')}`:result;
    }
    if(![429,503].includes(lastStatus))break;
    await new Promise(resolve=>setTimeout(resolve,3000*(attempt+1)));
  }
  throw new Error(lastStatus===402?'Tamil translation credits are unavailable.':'Tamil translation is temporarily unavailable.');
}

async function translateBlocks(batch,run) {
  if(batch.length>1){
    const combined=await run(batch.map(block=>block.input).join('\n||\n'));
    const parts=combined.split(/\s*\|\s*\|\s*/);
    if(parts.length===batch.length && parts.every((part,i)=>tamilLetter.test(part) &&
      [...(batch[i].input.match(date)??[])].every(value=>part.includes(value)))){
      batch.forEach((block,i)=>{block.text=parts[i];});
      return;
    }
  }
  for(const block of batch){
    const local=tamilCells(block.input);
    if(!/\p{Letter}/u.test(block.input) || (local!==block.input && !/[A-Za-z]/.test(local))){
      block.text=local;
      continue;
    }
    const translated=await run(block.input);
    block.text=tamilLetter.test(translated)?translated:prepareTamilProse(local);
    block.sourceText=!tamilLetter.test(translated);
  }
}

let nextCall = 0;
async function scheduleTranslation(signal) {
  signal.throwIfAborted();
  const at=Math.max(nextCall,Date.now());
  nextCall=at+1100;
  if(at>Date.now())await new Promise(resolve=>setTimeout(resolve,at-Date.now()));
  signal.throwIfAborted();
}

export async function translateKundliPdf(bytes, profile, {key,signal,fetchImpl=fetch,schedule=scheduleTranslation,chapterOnly=false}) {
  const {getDocument,OPS}=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdfRoot=dirname(require.resolve('pdfjs-dist/package.json'));
  const task=getDocument({data:Uint8Array.from(bytes),isEvalSupported:false,useSystemFonts:false,
    standardFontDataUrl:join(pdfRoot,'standard_fonts')+'/',verbosity:0});
  const blocks=[];
  const seenImages=new Set();
  let providerContents=false;
  let firstChapter=false;
  try{
    const pdf=await task.promise;
    for(let n=2;n<=pdf.numPages;n++){
      signal.throwIfAborted();
      const page=await pdf.getPage(n);
      const {items}=await page.getTextContent();
      let pageBlocks=extractKundliBlocks(items,profile);
      const title=pageBlocks[0]?.input;
      const basicDetails=pageBlocks[0]?.heading===names.get('Basic Astrological Details');
      if(n===2 && /^Contents$/i.test(title))providerContents=true;
      if(providerContents){
        if(!basicDetails&&!/^Planetary Positions$/i.test(title))continue;
        providerContents=false;
      }
      if((basicDetails||/^Planetary Positions$/i.test(title)) && !firstChapter){
        firstChapter=true;
        blocks.push({heading:'அத்தியாயம் 1 · ஜாதகக் கணக்குகள்',chapter:'ஜாதகக் கணக்குகள்'});
      }
      // A provider page break can fall in the middle of a paragraph.
      const last=blocks.at(-1), first=pageBlocks[0];
      if(last?.input && !last.title && !/[.!?]$/.test(last.input) && first?.input &&
         !first.title && (/^\p{Ll}/u.test(first.input) || /\bsign of$/i.test(last.input))){
        const joined=`${last.input} ${first.input}`;
        const parts=splitText(joined);
        const text=parts.length===1 && planetInterpretation(joined);
        blocks.pop();
        blocks.push(...(text?[{text,planetNote:true}]:parts.map(input=>({input}))));
        pageBlocks=pageBlocks.slice(1);
      }
      if(/^Foundation of Your/i.test(title)){
        if(chapterOnly)break;
        blocks.push({heading:'அத்தியாயம் 2 · ஜாதகத்தின் முக்கிய அம்சங்கள்',chapter:'ஜாதகத்தின் முக்கிய அம்சங்கள்'});
      }
      const diagram=firstChapter && diagramPages.find(([pattern])=>pattern.test(title??''));
      if(title==='Planetary Positions')pageBlocks[0]={heading:names.get(title)};
      if(diagram){
        blocks.push({heading:diagram[1],sourcePage:n-1});
        continue;
      }
      const operators=await page.getOperatorList();
      const art=[];
      for(const [i,operator] of operators.fnArray.entries()){
        if(operator!==OPS.paintImageXObject)continue;
        const [id,w,h]=operators.argsArray[i];
        if(w<100||h<85||w*h>4_000_000||seenImages.size>=150)continue;
        // PDFs may contain an unreadable object. Release the worker instead of waiting indefinitely.
        const image=await new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(new Error('A Premium Kundli illustration could not be read.')),5000);
          (id.startsWith('g_')?page.commonObjs:page.objs).get(id,object=>{
            clearTimeout(timer);
            resolve(object);
          });
        });
        if(!image?.data||![2,3].includes(image.kind))continue;
        const hash=createHash('sha256').update(image.data).digest('hex');
        if(seenImages.has(hash))continue;
        seenImages.add(hash);
        const output=new PNG({width:w,height:h});
        if(image.kind===3)output.data.set(image.data);
        else for(let j=0,k=0;j<image.data.length;j+=3,k+=4){
          output.data[k]=image.data[j];output.data[k+1]=image.data[j+1];output.data[k+2]=image.data[j+2];output.data[k+3]=255;
        }
        art.push(PNG.sync.write(output));
      }
      if(art.length){
        const featured=pageBlocks.findIndex(block=>block.feature);
        if(featured===0 || (featured===1 && pageBlocks[0].input?.length<10)){
          blocks.push(...pageBlocks.splice(0,featured+1));
        } else if(pageBlocks[0]?.heading||pageBlocks[0]?.title){
          blocks.push(pageBlocks.shift());
        }
        blocks.push({art});
      }
      blocks.push(...pageBlocks);
      page.cleanup();
    }
  } finally { await task.destroy(); }
  if(!blocks.some(block=>block.input))throw new Error('The Premium Kundli contains no text to translate.');
  const inputBlocks=blocks.filter(block=>block.input);
  const batches=[];
  for(const block of inputBlocks){
    const last=batches.at(-1);
    if(last && last.length+block.input.length+5<1700){
      last.blocks.push(block);
      last.length+=block.input.length+5;
    } else batches.push({blocks:[block],length:block.input.length});
  }
  let index=0;
  const work=async()=>{
    while(index<batches.length){
      signal.throwIfAborted();
      const batch=batches[index++].blocks;
      const run=text=>translate(text,key,fetchImpl,signal,()=>schedule(signal));
      await translateBlocks(batch,run);
    }
  };
  await Promise.all(Array.from({length:4},work));
  return blocks.map(({input,...block})=>block);
}
