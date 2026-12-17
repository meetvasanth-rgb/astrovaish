import PDFKit from 'pdfkit';
import { PDFDocument } from 'pdf-lib';
import { parseDocument } from 'htmlparser2';
import { fileURLToPath } from 'node:url';

const width = 491;
const margin = 52;
const readingTop = 82;
const readingBottomMargin = 77;
const fonts = {ta:'NotoSansTamil-Regular.ttf',hi:'NotoSansDevanagari.ttf'};
const ignored = new Set(['script','style','iframe','object','template','noscript']);
const children = node=>node?.children ?? [];
function textOf(node) {
  if (ignored.has(node.name)) return '';
  if (node.type==='text') return node.data;
  if (node.name==='br') return '\n';
  return children(node).map(textOf).join('');
}
function tidy(value) {
  return value.replace(/```(?:html|markdown)?/gi,'').replaceAll('**','')
    .replace(/[\t ]+/g,' ').replace(/\s*\n\s*/g,'\n').trim();
}
function descendants(node,match) {
  return children(node).flatMap(child=>match(child)?[child]:descendants(child,match));
}

export async function flowAnnualTranslation(html,language,{signal,pageOffset=1}={}) {
  const dom = parseDocument(html);
  const root = descendants(dom,node=>node.name==='body')[0];
  if (!root || !Object.hasOwn(fonts,language)) throw new Error('Invalid translated horoscope.');
  const doc = new PDFKit({size:'A4',margins:{top:readingTop,bottom:readingBottomMargin,left:margin,right:margin},
    autoFirstPage:false,bufferPages:true});
  doc.registerFont('Reading',fileURLToPath(new URL('./assets/fonts/'+fonts[language],import.meta.url)));
  const chunks=[];
  const finished=new Promise((resolve,reject)=>{
    doc.on('data',chunk=>chunks.push(chunk));
    doc.once('end',()=>resolve(Buffer.concat(chunks)));
    doc.once('error',reject);
  });
  const art = new Set();
  const header = ()=>{
    font('ASTROVAISH',10,'#93632d').text('ASTROVAISH',margin,45,{width,lineBreak:false});
    doc.moveTo(margin,66).lineTo(margin+width,66).strokeColor('#d9cebb').stroke();
    doc.y=readingTop;
    doc.page.annualHeader=true;
  };
  let paragraphCount = 0;
  const script = language==='ta' ? /\p{Script=Tamil}/u : /\p{Script=Devanagari}/u;
  const font = (value,size,color='#273a42')=>doc.font(script.test(value)?'Reading':'Helvetica').fontSize(size).fillColor(color);
  const limit = 765;
  function newPage() {
    doc.addPage();
    header();
  }
  function write(text,size=11.2,gap=6) {
    if(!text || /^(?:Astrovaish\s*)?PG\s*\|?\s*\d+$/i.test(text) || /^Astrovaish$/i.test(text)) return;
    if(script.test(text)) paragraphCount++;
    font(text,size);
    const options={width,lineGap:gap};
    const lines = doc.heightOfString(text,options);
    if (doc.y+Math.min(lines,55)>limit) newPage();
    // Let PDFKit paginate running text rather than fitting it into source boxes.
    font(text,size).text(text,margin,doc.y,options);
    doc.y+=size>=15?11:7;
  }
  function table(node) {
    const rows = descendants(node,child=>child.name==='tr');
    const cellsOf = row=>children(row).filter(child=>['td','th'].includes(child.name));
    const columns=Math.max(1,...rows.map(row=>cellsOf(row).length));
    for (const row of rows) {
      const cells=cellsOf(row).map(cell=>tidy(textOf(cell)));
      const rowText=cells.filter(Boolean).join(' ');
      if(!rowText || /^(?:Astrovaish\s*)?PG\s*\|?\s*\d+$/i.test(rowText))continue;
      const cellWidth=width/columns;
      const height=Math.max(...cells.map(text=>font(text,9.5).heightOfString(text,{width:cellWidth-14,lineGap:4})))+16;
      if (height>limit-110) {
        cells.forEach(cell=>write(cell));
        continue;
      }
      if(doc.y+height>limit)newPage();
      const y=doc.y;
      doc.rect(margin,y,width,height).fill(cellsOf(row).some(c=>c.name==='th')?'#edf5f2':'#fbf8f2');
      cells.forEach((text,index)=>{
        if(script.test(text))paragraphCount++;
        font(text,9.5).text(text,margin+index*cellWidth+7,y+7,{width:cellWidth-14,lineGap:4});
      });
      doc.moveTo(margin,y+height).lineTo(margin+width,y+height).strokeColor('#d9cebb').stroke();
      doc.y=y+height+2;
    }
    doc.y+=10;
  }
  function image(node) {
    const data = /^data:image\/(png|jpe?g);base64,([A-Za-z0-9+/=\s]+)$/i.exec(node.attribs?.src ?? '');
    if(!data || art.has(data[2]))return;
    art.add(data[2]);
    const buffer=Buffer.from(data[2],'base64');
    if(buffer.length>12*1024*1024)return;
    const picture=doc.openImage(buffer);
    if(picture.width<60 || picture.height<50)return;
    const scale=Math.min(width/picture.width,360/picture.height,2);
    const w=picture.width*scale,h=picture.height*scale;
    if(doc.y+h>limit)newPage();
    doc.image(picture,margin+(width-w)/2,doc.y,{width:w,height:h});
    doc.y+=h+13;
  }
  function visit(node) {
    signal?.throwIfAborted();
    if (ignored.has(node.name)) return;
    if(node.type==='text') {write(tidy(node.data));return;}
    if(node.name==='img') {image(node);return;}
    if(node.name==='table') {table(node);return;}
    const heading=/^h[1-6]$/.test(node.name ?? '');
    if(heading || ['p','li','pre','blockquote','figcaption'].includes(node.name)){
      const text=tidy(textOf(node));
      if(heading && doc.y+90>limit)newPage();
      write(text,heading?17:node.name==='figcaption'?9:11.2);
      descendants(node,child=>child.name==='img').forEach(image);
      return;
    }
    children(node).forEach(visit);
  }
  newPage();
  doc.on('pageAdded',()=>{
  });
  children(root).forEach(visit);
  const range=doc.bufferedPageRange();
  for(let index=0;index<range.count;index++){
    doc.switchToPage(index);
    const oldBottom=doc.page.margins.bottom;
    if (!doc.page.annualHeader) header();
    doc.page.margins.bottom=0;
    doc.moveTo(margin,783).lineTo(margin+width,783).strokeColor('#d9cebb').stroke();
    const number=String(index+pageOffset+1);
    font(number,9,'#596460').text(number,margin,794,{width,align:'right',lineBreak:false});
    doc.page.margins.bottom=oldBottom;
  }
  doc.end();
  const bytes=await finished;
  if(paragraphCount<20) throw new Error('The translated horoscope did not include its reading chapters.');
  return PDFDocument.load(bytes);
}
