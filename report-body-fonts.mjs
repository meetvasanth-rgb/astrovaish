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

export function registerReportBodyFonts(doc) {
  for (const [name,file] of Object.entries(files)) {
    // Buffers work with both Node PDFKit and the legacy standalone renderer.
    if(!pdfKitFontBytes.has(file))pdfKitFontBytes.set(file,readFileSync(new URL('./assets/fonts/'+file,import.meta.url)));
    doc.registerFont(name,pdfKitFontBytes.get(file));
  }
}
