import { createHash } from 'node:crypto';
import { PNG } from 'pngjs';
import { createRequire } from 'node:module';
import { dirname,join } from 'node:path';

const require = createRequire(import.meta.url);
const broken = /[\u0000-\u0008\u0900-\u0b7f\u0c00-\u0dff\u25cc\u2bd1\ufffd]/gu;
const names = new Map([
  ['Venus','சுக்கிரன்'],['Mercury','புதன்'],['Jupiter','குரு'],['Mars','செவ்வாய்'],
  ['Saturn','சனி'],['Sun','சூரியன்'],['Moon','சந்திரன்'],['Rahu','ராகு'],['Ketu','கேது'],
  ['Ascendant','லக்னம்'],['Aries','மேஷம்'],['Taurus','ரிஷபம்'],['Gemini','மிதுனம்'],
  ['Cancer','கடகம்'],['Leo','சிம்மம்'],['Virgo','கன்னி'],['Libra','துலாம்'],['Scorpio','விருச்சிகம்'],
  ['Sagittarius','தனுசு'],['Capricorn','மகரம்'],['Aquarius','கும்பம்'],['Pisces','மீனம்']
]);
const numeric = /\d+(?:[-/:.]\d+)*%?/g;
const date = /\b\d{1,2}[-/]\d{1,2}[-/]\d{4}\b/g;
const chapters = [
  [/your kundli and its calculations/i,'ஜாதகக் கணக்குகள்'],
  [/key elements of your kundli/i,'ஜாதகத்தின் முக்கிய அம்சங்கள்'],
  [/dosha,? healing/i,'தோஷங்களும் பரிகாரங்களும்'],
  [/comprehensive kundli analysis/i,'வாழ்க்கையின் பல துறைகள்'],
  [/planetary influences and predictions/i,'கிரகங்களின் தாக்கங்களும் பலன்களும்'],
  [/your future forecast/i,'எதிர்கால தசா பலன்கள்']
];

function redact(text, {name,birth}) {
  for(const value of [name,...birth.place.split(',').map(part=>part.trim()),String(birth.lat),String(birth.lon)]) {
    if(!value || value.length<2)continue;
    const escaped = value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    text=text.replace(new RegExp(escaped.replace(/\s+/g,'\\s+'),'giu'),'');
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

async function translate(text, key, fetchImpl, signal, schedule) {
  if(!/\p{Letter}/u.test(text))return text;
  let lastStatus;
  for(let attempt=0;attempt<3;attempt++){
    await schedule();
    const response=await fetchImpl('https://api.sarvam.ai/translate',{
      method:'POST',signal:AbortSignal.any([signal,AbortSignal.timeout(30_000)]),
      headers:{'Content-Type':'application/json','api-subscription-key':key},
      body:JSON.stringify({input:text,source_language_code:'en-IN',target_language_code:'ta-IN',model:'sarvam-translate:v1',mode:'formal'})
    });
    lastStatus=response.status;
    if(response.ok){
      const result=safeTamil(String((await response.json()).translated_text||''));
      if(!/[\u0b85-\u0bb9]/u.test(result))throw new Error('A section could not be translated into Tamil.');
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

let nextCall = 0;
async function scheduleTranslation(signal) {
  signal.throwIfAborted();
  const at=Math.max(nextCall,Date.now());
  nextCall=at+1100;
  if(at>Date.now())await new Promise(resolve=>setTimeout(resolve,at-Date.now()));
  signal.throwIfAborted();
}

export async function translateKundliPdf(bytes, profile, {key,signal,fetchImpl=fetch,schedule=scheduleTranslation}) {
  const {getDocument,OPS}=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdfRoot=dirname(require.resolve('pdfjs-dist/package.json'));
  const task=getDocument({data:Uint8Array.from(bytes),isEvalSupported:false,useSystemFonts:false,
    standardFontDataUrl:join(pdfRoot,'standard_fonts')+'/',verbosity:0});
  const blocks=[];
  const seenImages=new Set();
  try{
    const pdf=await task.promise;
    for(let n=2;n<=pdf.numPages;n++){
      signal.throwIfAborted();
      const page=await pdf.getPage(n);
      const {items}=await page.getTextContent();
      const rows=[];
      for(const item of items){
        if(!item.str)continue;
        const y=Math.round(item.transform[5]);
        if(y<32)continue;
        const last=rows.at(-1);
        if(last&&Math.abs(y-last.y)<=2)last.parts.push(item.str);
        else rows.push({y,parts:[item.str]});
      }
      const lines=rows.map(row=>row.parts.join(' ').replace(/\s+/g,' ').trim()).filter(Boolean);
      const heading=chapters.find(([pattern])=>lines.slice(0,3).some(line=>pattern.test(line)));
      if(heading)blocks.push({heading:heading[1]});
      // The opening pages already contain the birth information and navigation.
      if(lines.some(line=>/^Basic Astrological Details$/i.test(line)) || n===pdf.numPages && lines.length<8)continue;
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
      if(art.length)blocks.push({art});
      const text=redact(lines.filter(line=>!/^Basic Details$|^Date of birth|^Time of birth|^Place of birth|^Latitude|^Longitude/i.test(line)).join('\n'),profile);
      if(!text)continue;
      const numericalRows=lines.filter(line=>(line.match(numeric)||[]).length>=5);
      const localized=numericalRows.map(line=>redact(line,profile).replace(/[A-Za-z]+/g,word=>names.get(word)||word)).filter(Boolean);
      for(const part of splitText(text))blocks.push({input:part});
      if(localized.length)blocks.push({table:localized});
      page.cleanup();
    }
  } finally { await task.destroy(); }
  if(!blocks.some(block=>block.input))throw new Error('The Premium Kundli contains no text to translate.');
  let index=0;
  const work=async()=>{
    while(index<blocks.length){
      signal.throwIfAborted();
      const block=blocks[index++];
      if(block.input)block.text=await translate(block.input.replace(/(?<![.!?:\n])\n(?!\d+[.)])/g,' '),key,fetchImpl,signal,()=>schedule(signal));
    }
  };
  await Promise.all(Array.from({length:4},work));
  return blocks.map(({heading,text,table,art})=>({heading,text,table,art}));
}
