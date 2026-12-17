import PDFKit from 'pdfkit';
import { PDFDocument } from 'pdf-lib';
import { fileURLToPath } from 'node:url';
import { prokeralaBirthParams, prokeralaGet, prokeralaPlanetRows } from './prokerala.mjs';
import { planetNames, signNames } from './kundli-timeline.mjs';
import { hindiPlanets, hindiSigns } from './kundli-hindi.mjs';

export const vedicChartLayouts = ['south','north'];
const zodiac = Object.keys(signNames);
const divisionTitles = {
  2: { en:'Hora (D2)', ta:'ஹோரா (D2)', hi:'होरा (D2)' },
  9: { en:'Navamsa (D9)', ta:'நவாம்சம் (D9)', hi:'नवांश (D9)' },
  10:{ en:'Dasamsa (D10)', ta:'தசாம்சம் (D10)', hi:'दशमांश (D10)' }
};
const southCells = [1,2,3,7,11,15,14,13,12,8,4,0];
const northCells = [
  [2,1,1.55],[1,.34,.68],[.39,1,.74],[1,2,1.55],[.39,3,.74],[1,3.66,.68],
  [2,3,1.55],[3,3.66,.68],[3.61,3,.74],[3,2,1.55],[3.61,1,.74],[3,.34,.68]
];
const labels = {
  en:['Vedic birth chart','South Indian layout','North Indian layout','Ascendant','Moon sign'],
  ta:['வேதப் பிறப்பு ஜாதகம்','தென்னிந்திய வடிவம்','வட இந்திய வடிவம்','லக்னம்','சந்திர ராசி'],
  hi:['वैदिक जन्म कुंडली','दक्षिण भारतीय शैली','उत्तर भारतीय शैली','लग्न','चंद्र राशि']
};
const colors = {ink:'#192e3b',gold:'#93632d',grid:'#c5ac89'};
const planets = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
const shorthand = {
  en:['Su','Mo','Ma','Me','Ju','Ve','Sa','Ra','Ke'],
  ta:['சூ','சந்','செ','பு','கு','சுக்','சனி','ரா','கே'],
  hi:['सू','चं','मं','बु','गु','शु','श','रा','के']
};
const file = filename=>fileURLToPath(new URL('./assets/fonts/'+filename,import.meta.url));

export async function loadVedicBirthCharts(profile,env,request) {
  return Promise.all((profile.partner?[profile,profile.partner]:[profile]).map(async person=>{
    try {
      const {birth,name} = person;
      const rows = prokeralaPlanetRows(await prokeralaGet('astrology/planet-position',prokeralaBirthParams(birth),env,request));
      const asc = rows.find(row=>/^(?:ascendant|lagna)$/i.test(row.name));
      if (!asc || planets.some(planet=>!rows.some(row=>row.name===planet)) || !zodiac.includes(asc.sign)) throw new Error('Incomplete chart');
      return {name,ascendant:asc.sign,rows};
    } catch (error) {
      throw new Error('The report could not verify the Vedic birth chart. Please try again.',{cause:error});
    }
  }));
}

export function divisionalCharts(chart, divisions) {
  return divisions.map(division=>{
    const rows = chart.rows.map(row=>{
      if (!Number.isFinite(row.fullDegree)) throw new Error('The report could not verify the divisional chart.');
      const longitude = ((row.fullDegree % 360) + 360) % 360;
      const sign = Math.floor(longitude / 30);
      const part = Math.floor((longitude % 30) * division / 30);
      // Hora alternates the Sun's Leo and the Moon's Cancer between odd and even signs.
      const placement = division===2 ? (sign % 2 === part ? 4 : 3)
        : division===9 ? (sign * 9 + part) % 12
        : (sign + (sign % 2 === 0 ? 0 : 8) + part) % 12;
      return {...row, sign:zodiac[placement]};
    });
    return {...chart,division,rows,ascendant:rows.find(row=>/^(?:ascendant|lagna)$/i.test(row.name)).sign};
  });
}

export async function makeVedicChartPages(charts,layout,language) {
  const doc = new PDFKit({size:'A4',margin:50,autoFirstPage:false});
  const chunks = [];
  const output = new Promise((resolve,reject)=>{
    doc.on('data',chunk=>chunks.push(chunk));
    doc.once('end',()=>resolve(Buffer.concat(chunks)));
    doc.once('error',reject);
  });
  if(language==='ta') doc.registerFont('Reading',file('NotoSansTamil-Regular.ttf'));
  if(language==='hi') doc.registerFont('Reading',file('NotoSansDevanagari.ttf'));
  const font = language==='en'?'Helvetica':'Reading';
  const label = labels[language];
  const localSign = sign=>({ta:signNames,hi:hindiSigns}[language]?.[sign] ?? sign);
  const fullPlanet = planet=>({ta:planetNames,hi:hindiPlanets}[language]?.[planet] ?? planet);
  const write = (text,x,y,{width=495,size=12,color=colors.ink,align='left',latin=false}={})=>
    doc.font(latin?'Helvetica':font).fontSize(size).fillColor(color).text(text,x,y,{width,align,lineGap:3});
  const u=105, ox=(595.28-4*u)/2, oy=205;
  const line=(x1,y1,x2,y2)=>doc.moveTo(ox+x1*u,oy+y1*u).lineTo(ox+x2*u,oy+y2*u).stroke();
  for (const chart of charts) {
    doc.addPage();
    write('ASTROVAISH',50,55,{color:colors.gold,latin:true});
    doc.moveTo(50,79).lineTo(545,79).strokeColor(colors.grid).stroke();
    const title = divisionTitles[chart.division]?.[language] ?? label[0];
    write(title,50,94,{size:24});
    write(label[layout==='south'?1:2],50,138);
    write(chart.name,50,162,{latin:/^[\x20-\x7E]+$/.test(chart.name)});
    doc.lineWidth(.8).strokeColor(colors.grid);
    doc.rect(ox,oy,4*u,4*u).stroke();
    const ascIndex=zodiac.indexOf(chart.ascendant);
    if(layout==='north'){
      line(0,0,4,4); line(4,0,0,4);
      line(2,0,4,2); line(4,2,2,4); line(2,4,0,2); line(0,2,2,0);
    } else {
      for(let index=1;index<=3;index++){
        line(index,0,index,1); line(index,3,index,4);
        line(0,index,1,index); line(3,index,4,index);
      }
      doc.rect(ox+u,oy+u,2*u,2*u).stroke();
      write(title,ox+u,oy+1.87*u,{size:15,width:2*u,align:'center'});
    }
    zodiac.forEach((sign,index)=>{
      const house=(index-ascIndex+12)%12;
      const ids=planets.flatMap((name,i)=>chart.rows.some(row=>row.sign===sign&&row.name===name)?[i]:[]);
      const groups=[ids.slice(0,3),ids.slice(3,6),ids.slice(6)].filter(group=>group.length);
      if(layout==='north'){
        const [cx,cy,span]=northCells[house];
        const width=span*u,x=ox+cx*u-width/2;
        const y=oy+cy*u-10-(groups.length>1?groups.length*4:0);
        write(String(index+1),x,y,{width,align:'center',size:9,color:colors.gold,latin:true});
        groups.forEach((group,r)=>write(group.map(i=>shorthand[language][i]).join(' '),x,y+12+r*10,{width,align:'center',size:8.5}));
      } else {
        const cell=southCells[index],x=ox+(cell%4)*u+7,y=oy+Math.floor(cell/4)*u+7;
        write(localSign(sign),x,y,{width:u-14,size:10,color:colors.gold});
        if(house===0)write(label[3],x,y+18,{width:u-14,size:9,color:colors.gold});
        groups.forEach((group,r)=>write(group.map(i=>shorthand[language][i]).join(' '),x,y+33+r*13,{width:u-14,size:10}));
      }
    });
    const moon=chart.rows.find(row=>row.name==='Moon');
    write(label[3]+' · '+localSign(chart.ascendant),50,647);
    write(label[4]+' · '+localSign(moon.sign),50,670);
    for (let i=0;i<planets.length;i+=3){
      write(planets.slice(i,i+3).map((planet,j)=>shorthand[language][i+j]+' = '+fullPlanet(planet)).join('    '),50,705+i/3*17,{size:9});
    }
  }
  doc.end();
  return PDFDocument.load(await output);
}
