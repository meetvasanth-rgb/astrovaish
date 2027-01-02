import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import fontkit from '@pdf-lib/fontkit';

export const reportBodyFonts = {en:'ReportLatin',ta:'ReportTamil',hi:'ReportHindi',ml:'ReportMalayalam',te:'ReportTelugu'};
export const reportHeadingFonts = {en:'ReportLatinBold',ta:'ReportTamilBold',hi:'ReportHindiBold',ml:'MalayalamBold',te:'TeluguBold'};
const files = {
  ReportLatin:'DMSans-Regular.ttf',
  ReportLatinBold:'DMSans-Bold.ttf',
  ReportLatinItalic:'DMSans-Italic.ttf',
  ReportTamil:'NotoSansTamil-Medium.ttf',
  ReportTamilBold:'NotoSansTamil-Bold.ttf',
  ReportHindi:'NotoSansDevanagari-Medium.ttf',
  ReportHindiBold:'NotoSansDevanagari-Bold.ttf',
  ReportMalayalam:'Manjari-Regular.ttf',
  ReportTelugu:'HindGuntur-Medium.ttf',
  MalayalamBold:'Manjari-Bold.ttf',
  TeluguBold:'HindGuntur-Bold.ttf'
};
const fontBytes = new Map();
const pdfKitFontBytes = new Map();
const embeddedFonts = new WeakMap();

// Embed the same Latin face in PDF-lib additions, including page numbers.
export async function embedReportLatin(document,{bold=false}={}) {
  let fonts=embeddedFonts.get(document);
  if(!fonts){fonts=new Map();embeddedFonts.set(document,fonts);document.registerFontkit(fontkit);}
  const name=bold?'ReportLatinBold':'ReportLatin';
  if(!fonts.has(name)) fonts.set(name,(async()=>{
    if(!fontBytes.has(name))fontBytes.set(name,readFile(new URL('./assets/fonts/'+files[name],import.meta.url)));
    return document.embedFont(await fontBytes.get(name),{subset:true});
  })());
  return fonts.get(name);
}

// Keep logical Unicode order available when readers copy shaped Indic text.
export function writeReportText(doc,text,x,y,options) {
  if (!/[\p{Script=Malayalam}\p{Script=Telugu}]/u.test(text)) return doc.text(text,x,y,options);
  doc.markContent('Span',{actual:text});
  doc.text(text,x,y,options);
  return doc.endMarkedContent();
}

// Keep two lines on each page when breaking a paragraph.
export function flowReportParagraph(value,{bottom,position,measure,lineHeight,write,continuation}) {
  let remaining=value,atContinuation=false;
  while(remaining){
    const y=position(),available=bottom-y;
    if(measure(remaining)<=available){
      write(remaining,y);
      return;
    }
    const breaks=[...remaining.matchAll(/\s+(?=\S)/gu)].map(match=>match.index);
    let start=0,end=breaks.length-1,fit=-1;
    while(start<=end){
      const middle=Math.floor((start+end)/2),offset=breaks[middle];
      if(measure(remaining.slice(0,offset))<=available&&measure(remaining.slice(offset).trimStart())>=lineHeight*1.9){
        fit=offset;
        start=middle+1;
      }else end=middle-1;
    }
    const fragment=fit<0?'':remaining.slice(0,fit);
    if(fragment&&measure(fragment)>=lineHeight*1.9){
      write(fragment,y);
      remaining=remaining.slice(fit).trimStart();
    }else if(atContinuation){
      throw new Error('A report paragraph could not be fitted on a continuation page.');
    }
    continuation();
    atContinuation=true;
  }
}

export function registerReportBodyFonts(doc) {
  for (const [name,file] of Object.entries(files)) {
    // Buffers work with both Node PDFKit and the legacy standalone renderer.
    if(!pdfKitFontBytes.has(file))pdfKitFontBytes.set(file,readFileSync(new URL('./assets/fonts/'+file,import.meta.url)));
    doc.registerFont(name,pdfKitFontBytes.get(file));
  }
}
