import { registerReportBodyFonts, reportBodyFonts, writeReportText } from './report-body-fonts.mjs';
import PDFKit from 'pdfkit';
import { PDFDocument } from 'pdf-lib';
import { drawReportBadge } from './pdf-report-brand.mjs';
import { regionalBasicChart } from './basic-report-regional-copy.mjs';
import { basicKundliDivisionalReadings } from './basic-kundli-divisional-reading.mjs';
import { prokeralaBirthParams, prokeralaGet, prokeralaPlanetRows } from './prokerala.mjs';
import { planetNames, signNames } from './kundli-timeline.mjs';
import { hindiPlanets, hindiSigns } from './kundli-hindi.mjs';

export const vedicChartLayouts = ['south','north'];
const zodiac = Object.keys(signNames);
const divisionTitles = {
  2: { en:'Hora (D2)', ta:'ஹோரா (D2)', hi:'होरा (D2)' },
  7: { en:'Saptamsa (D7)', ta:'சப்தாம்சம் (D7)', hi:'सप्तांश (D7)' },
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
      // Saptamsa starts from the same sign for odd signs and the seventh sign for even ones.
      const placement = division===2 ? (sign % 2 === part ? 4 : 3)
        : division===7 ? (sign + (sign % 2 === 0 ? 0 : 6) + part) % 12
        : division===9 ? (sign * 9 + part) % 12
        : (sign + (sign % 2 === 0 ? 0 : 8) + part) % 12;
      return {...row, sign:zodiac[placement]};
    });
    return {...chart,division,rows,ascendant:rows.find(row=>/^(?:ascendant|lagna)$/i.test(row.name)).sign};
  });
}

export async function makeVedicChartPages(charts,layout,language,{branded=false,divisionalPreview=false}={}) {
  const doc = new PDFKit({size:'A4',margin:50,autoFirstPage:false});
  const chunks = [];
  const output = new Promise((resolve,reject)=>{
    doc.on('data',chunk=>chunks.push(chunk));
    doc.once('end',()=>resolve(Buffer.concat(chunks)));
    doc.once('error',reject);
  });
  registerReportBodyFonts(doc);
  const font = reportBodyFonts[language];
  const regional = regionalBasicChart[language];
  const label = labels[language] ?? regional.chart;
  const abbreviations = regional?.shorthand ?? shorthand[language];
  const divisionTitle = division => divisionTitles[division]?.[language] ?? regional?.divisions[division] ?? label[0];
  const localSign = sign=>(regional?.terms[sign] ?? {ta:signNames,hi:hindiSigns}[language]?.[sign] ?? sign);
  const fullPlanet = planet=>(regional?.terms[planet] ?? {ta:planetNames,hi:hindiPlanets}[language]?.[planet] ?? planet);
  const write = (text,x,y,{width=495,size=12,color=colors.ink,align='left',latin=false}={})=>{
    doc.font(latin?reportBodyFonts.en:font).fontSize(size).fillColor(color);
    writeReportText(doc,text,x,y,{width,align,lineGap:3});
  };
  function pageHeading(title,name,titleSize=24,subtitle) {
    doc.addPage();
    if (branded) drawReportBadge(doc,50);
    else write('ASTROVAISH',50,55,{color:colors.gold,latin:true});
    doc.moveTo(50,79).lineTo(545,79).strokeColor(colors.grid).stroke();
    write(title,50,94,{size:titleSize});
    write(label[layout==='south'?1:2],50,138);
    write(name,50,162,{latin:/^[\x20-\x7E]+$/.test(name)});
    if (subtitle) write(subtitle,50,180,{size:10,color:colors.gold});
  }
  function chartGrid(chart,title,ox,oy,u,{compact=false}={}) {
    const line=(x1,y1,x2,y2)=>doc.moveTo(ox+x1*u,oy+y1*u).lineTo(ox+x2*u,oy+y2*u).stroke();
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
      write(title,ox+u,oy+1.87*u,{size:compact?12:15,width:2*u,align:'center'});
    }
    zodiac.forEach((sign,index)=>{
      const house=(index-ascIndex+12)%12;
      const ids=planets.flatMap((name,i)=>chart.rows.some(row=>row.sign===sign&&row.name===name)?[i]:[]);
      const groups=[ids.slice(0,3),ids.slice(3,6),ids.slice(6)].filter(group=>group.length);
      if(layout==='north'){
        const [cx,cy,span]=northCells[house];
        const width=span*u,x=ox+cx*u-width/2;
        const numberOffset = compact ? 8 : 12;
        const rowHeight = compact ? 7.5 : 10;
        const y=oy+cy*u-(compact?7:10)-(groups.length>1?groups.length*(compact?3.7:4):0);
        write(String(index+1),x,y,{width,align:'center',size:compact?7:9,color:colors.gold,latin:true});
        groups.forEach((group,r)=>write(group.map(i=>abbreviations[i]).join(' '),x,y+numberOffset+r*rowHeight,{width,align:'center',size:compact?6.8:8.5}));
      } else {
        const cell=southCells[index],inset=compact?5:7;
        const x=ox+(cell%4)*u+inset,y=oy+Math.floor(cell/4)*u+inset;
        const width=u-2*inset;
        write(localSign(sign),x,y,{width,size:compact?7.6:10,color:colors.gold});
        if(house===0)write(label[3],x,y+(compact?10:18),{width,size:compact?7:9,color:colors.gold});
        const rowStart=compact?(house===0?21:14):33;
        groups.forEach((group,r)=>write(group.map(i=>abbreviations[i]).join(' '),x,y+rowStart+r*(compact?9:13),{width,size:compact?7.6:10}));
      }
    });
  }
  function planetLegend(y) {
    if (regional) {
      planets.forEach((planet,i)=>write(abbreviations[i]+' = '+fullPlanet(planet),
        50+(i%3)*110,y+Math.floor(i/3)*17,{width:103,size:9}));
      return;
    }
    for (let i=0;i<planets.length;i+=3){
      write(planets.slice(i,i+3).map((planet,j)=>abbreviations[i+j]+' = '+fullPlanet(planet)).join('    '),50,y+i/3*17,{size:9});
    }
  }
  for (const chart of charts) {
    const title = chart.title ?? divisionTitle(chart.division);
    pageHeading(title,chart.name,chart.title ? 21 : 24,chart.subtitle);
    const u=105;
    chartGrid(chart,title,(doc.page.width-4*u)/2,205,u);
    const moon=chart.rows.find(row=>row.name==='Moon');
    write(label[3]+' · '+localSign(chart.ascendant),50,647);
    write(label[4]+' · '+localSign(moon.sign),50,670);
    planetLegend(705);
  }
  const natal=divisionalPreview ? charts[0] : null;
  const divisionRows=natal?.rows.filter(row=>planets.includes(row.name) || /^(?:ascendant|lagna)$/i.test(row.name));
  if (divisionRows?.every(row=>Number.isFinite(row.fullDegree))) {
    const divisions=divisionalCharts({...natal,rows:divisionRows},[2,9]);
    const paired=basicKundliDivisionalReadings(divisions,language,zodiac,localSign);
    pageHeading(paired.title,natal.name,21);
    const gap=25;
    const width=(doc.page.width-100-gap)/2;
    const top=225;
    const gridBottom=top+width;
    let bottom=gridBottom;
    for (const [index,{chart,label,basis,insight}] of paired.panels.entries()) {
      const x=50+index*(width+gap);
      const title=divisionTitle(chart.division);
      write(title,x,201,{width,size:14});
      chartGrid(chart,title,x,top,width/4,{compact:true});
      write(label,x,gridBottom+17,{width,size:14,color:colors.gold});
      write(basis,x,doc.y+6,{width,size:11});
      write(insight,x,doc.y+7,{width,size:11});
      bottom=Math.max(bottom,doc.y);
    }
    const ruleY=bottom+15;
    doc.moveTo(50,ruleY).lineTo(doc.page.width-50,ruleY).lineWidth(.6).strokeColor(colors.grid).stroke();
    planetLegend(ruleY+12);
  }
  doc.end();
  return PDFDocument.load(await output);
}
