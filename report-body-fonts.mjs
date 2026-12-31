import { fileURLToPath } from 'node:url';

export const reportBodyFonts = {en:'ReportLatin',ta:'ReportTamil',hi:'ReportHindi',ml:'ReportMalayalam',te:'ReportTelugu'};
const files = {
  ReportLatin:'NotoSans-Medium.ttf',
  ReportTamil:'NotoSansTamil-Medium.ttf',
  ReportHindi:'NotoSansDevanagari-Medium.ttf',
  ReportMalayalam:'Manjari-Regular.ttf',
  ReportTelugu:'HindGuntur-Medium.ttf',
  MalayalamBold:'Manjari-Bold.ttf',
  TeluguBold:'HindGuntur-Bold.ttf'
};

// Keep logical Unicode order available when readers copy shaped Indic text.
export function writeReportText(doc,text,x,y,options) {
  if (!/[\p{Script=Malayalam}\p{Script=Telugu}]/u.test(text)) return doc.text(text,x,y,options);
  doc.markContent('Span',{actual:text});
  doc.text(text,x,y,options);
  return doc.endMarkedContent();
}

export function registerReportBodyFonts(doc) {
  for (const [name,file] of Object.entries(files)) {
    doc.registerFont(name,fileURLToPath(new URL('./assets/fonts/'+file,import.meta.url)));
  }
}
