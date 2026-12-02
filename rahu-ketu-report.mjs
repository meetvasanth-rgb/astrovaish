import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'node:url';

const GANESHA = fileURLToPath(new URL('./assets/report/ganesha-cover.png', import.meta.url));
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const C = { ink:'#5b4336', muted:'#806f64', gold:'#b57b20', pale:'#fff8e8', teal:'#347a73', line:'#e3d5c2', white:'#ffffff' };

const HOUSE_TEXT = {
  1:['Identity and direction','A strong urge to redefine your image, priorities and personal direction. Move deliberately; avoid making every new desire an emergency.'],
  2:['Money, family and speech','Finances, family expectations and communication need extra clarity. Verify promises, document money decisions and speak after emotions settle.'],
  3:['Skills and communication','Learning, enterprise, writing and short travel are activated. Experiment boldly, but finish what you begin and avoid unnecessary conflict.'],
  4:['Home and inner stability','Home, property and emotional security may feel unsettled. Improve the foundation before chasing outward expansion.'],
  5:['Creativity and children','Creative ambition, study, romance and children receive attention. Avoid speculation driven by excitement or fear of missing out.'],
  6:['Work, health and competition','Problem-solving and competition can improve, provided routines remain disciplined. Persistent symptoms require qualified medical care.'],
  7:['Partnership and agreements','Relationships and contracts can attract unusual opportunities. Slow down commitments and make expectations explicit.'],
  8:['Change and shared resources','Research, shared finances and deep change become important. Keep records, protect privacy and avoid fear-based decisions.'],
  9:['Beliefs and higher learning','Teachers, travel and belief systems may change. Explore widely while checking facts and respecting practical responsibilities.'],
  10:['Career and reputation','Career ambition and public visibility rise. Build credibility through consistent delivery, not dramatic promises.'],
  11:['Networks and gains','Friends, communities, income goals and long-term plans transform. Choose alliances by values and reliability.'],
  12:['Rest, expenses and release','Foreign links, expenses, sleep and solitude need attention. Simplify obligations and protect recovery time.']
};

function clean(value, fallback='Not available') { return value === undefined || value === null || value === '' ? fallback : String(value); }
function findPlanet(data, name) { return Array.isArray(data) ? data.find(item => clean(item?.name,'').toLowerCase() === name.toLowerCase()) : null; }
function houseFromSigns(transitSign, ascendantSign) {
  const t = SIGNS.findIndex(sign => sign.toLowerCase() === clean(transitSign,'').toLowerCase());
  const a = SIGNS.findIndex(sign => sign.toLowerCase() === clean(ascendantSign,'').toLowerCase());
  return t < 0 || a < 0 ? null : ((t - a + 12) % 12) + 1;
}

export function analyseRahuKetu({ natalPlanets, transitPlanets, asOf, source = 'AstrologyAPI' }) {
  const ascendant = findPlanet(natalPlanets, 'Ascendant');
  const natalMoon = findPlanet(natalPlanets, 'Moon');
  const rahu = findPlanet(transitPlanets, 'Rahu');
  const ketu = findPlanet(transitPlanets, 'Ketu');
  const ascendantSign = ascendant?.sign;
  const rahuHouse = houseFromSigns(rahu?.sign, ascendantSign);
  const ketuHouse = houseFromSigns(ketu?.sign, ascendantSign);
  return {
    asOf, source, ascendantSign, moonSign:natalMoon?.sign, birthNakshatra:natalMoon?.nakshatra,
    rahu:{ sign:rahu?.sign, nakshatra:rahu?.nakshatra, house:rahuHouse },
    ketu:{ sign:ketu?.sign, nakshatra:ketu?.nakshatra, house:ketuHouse }
  };
}

function southIndianChart(doc, analysis) {
  const x=66,y=190,size=116;
  const cells=[
    ['Pisces',0,0],['Aries',1,0],['Taurus',2,0],['Gemini',3,0],
    ['Aquarius',0,1],['Cancer',3,1],['Capricorn',0,2],['Leo',3,2],
    ['Sagittarius',0,3],['Scorpio',1,3],['Libra',2,3],['Virgo',3,3]
  ];
  const occupants = new Map();
  const add=(sign,label)=>{if(!sign)return;const list=occupants.get(sign)||[];list.push(label);occupants.set(sign,list);};
  add(analysis.ascendantSign,'ASC'); add(analysis.moonSign,'MOON'); add(analysis.rahu.sign,'RAHU'); add(analysis.ketu.sign,'KETU');
  for(const [sign,col,row] of cells){
    const cx=x+col*size,cy=y+row*size;
    doc.rect(cx,cy,size,size).fillAndStroke(C.white,C.gold);
    doc.fillColor(C.muted).font('Helvetica-Bold').fontSize(9).text(sign.toUpperCase(),cx+8,cy+8,{width:size-16});
    doc.fillColor(C.teal).font('Helvetica-Bold').fontSize(12).text((occupants.get(sign)||[]).join('\n'),cx+8,cy+38,{width:size-16,align:'center',lineGap:6});
  }
  doc.rect(x+size,y+size,size*2,size*2).fillAndStroke(C.pale,C.gold);
  doc.fillColor(C.ink).font('Times-Bold').fontSize(23).text('Rahu–Ketu',x+size,y+size+50,{width:size*2,align:'center'});
  doc.fillColor(C.muted).font('Helvetica').fontSize(10).text(`Transit chart\n${analysis.asOf}`,x+size+20,y+size+88,{width:size*2-40,align:'center',lineGap:5});
}

function page(doc, title, intro='') {
  doc.addPage().rect(0,0,595.28,841.89).fill(C.white);
  doc.x=46; doc.y=42;
  doc.fillColor(C.gold).font('Helvetica-Bold').fontSize(10).text('ASTROVAISH · RAHU-KETU TRANSIT',46,42,{characterSpacing:1.2});
  doc.fillColor(C.ink).font('Times-Bold').fontSize(28).text(title,46,66,{width:503});
  doc.moveTo(46,108).lineTo(549,108).strokeColor(C.gold).stroke();
  if(intro) doc.fillColor(C.muted).font('Helvetica').fontSize(10).text(intro,46,124,{width:503,lineGap:4});
  doc.y=intro?174:130;
}
function card(doc,title,text,tone=C.pale){
  doc.font('Helvetica').fontSize(10);
  const h=doc.heightOfString(text,{width:465,lineGap:5})+54;
  if(doc.y+h>735) page(doc,'Guidance continued');
  const y=doc.y; doc.roundedRect(46,y,503,h,8).fillAndStroke(tone,C.line);
  doc.fillColor(C.teal).font('Helvetica-Bold').fontSize(12).text(title,62,y+15,{width:470});
  doc.fillColor(C.ink).font('Helvetica').fontSize(10).text(text,62,y+38,{width:465,lineGap:5}); doc.y=y+h+14;
}

export async function buildRahuKetuPdf({ name, birth, analysis }) {
  const doc = new PDFDocument({size:'A4',margin:46,bufferPages:true,autoFirstPage:false,info:{Title:`${name} - Rahu Ketu Transit Report`,Author:'Astrovaish'}});
  const chunks=[]; doc.on('data',c=>chunks.push(c)); const done=new Promise((resolve,reject)=>{doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);});
  doc.addPage().rect(0,0,595.28,841.89).fill(C.white); doc.roundedRect(25,25,545,792,14).strokeColor(C.gold).stroke();
  doc.fillColor(C.gold).font('Helvetica-Bold').fontSize(12).text('ASTROVAISH',46,52,{characterSpacing:3});
  doc.fillColor(C.ink).font('Times-Bold').fontSize(40).text('Rahu-Ketu',46,142); doc.fillColor(C.gold).font('Times-Italic').fontSize(29).text('Transit Report',46,194);
  doc.image(GANESHA,300,86,{fit:[235,360]}); doc.fillColor(C.ink).font('Helvetica-Bold').fontSize(18).text(name,46,310,{width:240});
  doc.fillColor(C.muted).font('Helvetica').fontSize(10).text(`${birth.day}/${birth.month}/${birth.year} · ${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')} · ${clean(birth.place)}`,46,344,{width:240,lineGap:4});
  doc.fillColor(C.teal).font('Helvetica-Bold').fontSize(11).text(`TRANSIT SNAPSHOT · ${analysis.asOf}`,46,718,{width:300});
  doc.fillColor(C.muted).font('Helvetica').fontSize(8).text(`An original Astrovaish interpretation based on sidereal positions calculated by ${clean(analysis.source)}. Use for reflection, not as medical, legal or financial advice.`,46,750,{width:470,lineGap:3});

  page(doc,'Your Rahu–Ketu chart','A South Indian sign-fixed chart combining your birth ascendant and Moon with the present Rahu–Ketu axis.');
  southIndianChart(doc,analysis);

  page(doc,'Your Rahu-Ketu snapshot','The lunar nodes are interpreted as one axis: Rahu amplifies unfamiliar ambitions while Ketu encourages release, refinement and mature detachment.');
  card(doc,'Birth foundation',`Ascendant: ${clean(analysis.ascendantSign)} · Moon sign: ${clean(analysis.moonSign)} · Birth Nakshatra: ${clean(analysis.birthNakshatra)}.`);
  card(doc,'Rahu now',`Rahu is in ${clean(analysis.rahu.sign)}, ${clean(analysis.rahu.nakshatra)} Nakshatra, transiting House ${clean(analysis.rahu.house)} from your ascendant.`);
  card(doc,'Ketu now',`Ketu is in ${clean(analysis.ketu.sign)}, ${clean(analysis.ketu.nakshatra)} Nakshatra, transiting House ${clean(analysis.ketu.house)} from your ascendant.`);

  const rahuText=HOUSE_TEXT[analysis.rahu.house]||['Rahu focus','The calculated house was unavailable; review the sign and Nakshatra placement with a qualified astrologer.'];
  const ketuText=HOUSE_TEXT[analysis.ketu.house]||['Ketu focus','The calculated house was unavailable; review the sign and Nakshatra placement with a qualified astrologer.'];
  page(doc,'Rahu: where life expands','Rahu can increase appetite, urgency and experimentation. The most useful response is disciplined curiosity.');
  card(doc,`${rahuText[0]} · House ${clean(analysis.rahu.house)}`,rahuText[1]);
  card(doc,'Career and money','Test opportunities in stages. Keep written numbers, verify counterparties and avoid decisions based only on urgency, status or fear of missing out.');
  card(doc,'Relationships','Say what you want directly and allow the other person equal space. New connections may be stimulating, but reliability matters more than intensity.');

  page(doc,'Ketu: where life simplifies','Ketu can expose what has become automatic, over-familiar or emotionally disconnected. The goal is integration rather than withdrawal.');
  card(doc,`${ketuText[0]} · House ${clean(analysis.ketu.house)}`,ketuText[1]);
  card(doc,'Wellbeing','Protect sleep, movement and ordinary routines. Astrology cannot diagnose illness; persistent physical or emotional symptoms need qualified professional care.');
  card(doc,'Family and inner life','Reduce avoidable conflict, listen before correcting and keep spiritual practice simple enough to sustain.');

  page(doc,'Your practical plan','Use this page as a monthly review during the transit.');
  card(doc,'Do more','Choose one measurable career priority, one written money rule, one honest relationship conversation and one health-supporting routine.');
  card(doc,'Be careful with','Impulsive commitments, secrecy, fear-based remedies, dramatic predictions and advice that asks you to ignore evidence or qualified professionals.');
  card(doc,'Traditional low-cost remedies','Prayer or meditation, respectful service, feeding people or animals, keeping promises, and donating within your means can be used as reflective disciplines - not guaranteed cures.');
  card(doc,'Review monthly','What changed? What repeated? Which choice improved the situation? Let real-world evidence refine how you use this report.');

  const range=doc.bufferedPageRange(); for(let p=range.start;p<range.start+range.count;p++){doc.switchToPage(p);if(p===0)continue;doc.moveTo(46,760).lineTo(549,760).strokeColor(C.line).stroke();doc.fillColor(C.muted).font('Helvetica').fontSize(8).text('ASTROVAISH · RAHU-KETU TRANSIT',46,771);doc.text(`${p+1} / ${range.count}`,490,771,{width:50,align:'right'});}
  doc.end(); return done;
}
