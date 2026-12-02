import PDFDocument from 'pdfkit/js/pdfkit.standalone.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ganeshaBytes = readFileSync(fileURLToPath(new URL('./assets/report/ganesha-cover.png', import.meta.url)));
const GANESHA = ganeshaBytes.buffer.slice(ganeshaBytes.byteOffset, ganeshaBytes.byteOffset + ganeshaBytes.byteLength);
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const C = { ink:'#503b31', muted:'#78685f', gold:'#b57b20', pale:'#fff8e8', teal:'#28756f', mint:'#eef8f5', rose:'#fff2ed', line:'#e3d5c2', white:'#ffffff' };

const HOUSES = {
  1:{name:'Identity and direction',gain:'Rework your image, confidence and personal direction.',risk:'Self-focus can make cooperation harder.',action:'Choose one identity change and let consistent behaviour prove it.'},
  2:{name:'Money, family and speech',gain:'Build new earning skills and clearer financial priorities.',risk:'Sharp speech, status spending or uncertain promises can disturb stability.',action:'Put important money and family decisions in writing.'},
  3:{name:'Skills and communication',gain:'Learning, enterprise, writing and courageous outreach can grow.',risk:'Restlessness can scatter effort or provoke avoidable disputes.',action:'Finish one course, campaign or communication project before adding another.'},
  4:{name:'Home and inner stability',gain:'Modernise your home base and redefine emotional security.',risk:'Domestic restlessness can be mistaken for an urgent need to escape.',action:'Repair the foundation before making a dramatic property or family decision.'},
  5:{name:'Creativity, children and judgment',gain:'Creative work, study and self-expression can become more ambitious.',risk:'Speculation, romantic drama or pressure around children can distort judgment.',action:'Test creative and investment ideas with limits, dates and evidence.'},
  6:{name:'Work, health and problem-solving',gain:'Competition, service and difficult practical problems can be handled strongly.',risk:'Overwork, conflict and obsessive problem-solving can exhaust the body and mind.',action:'Use routines, records and professional advice instead of fighting every battle alone.'},
  7:{name:'Partnership and agreements',gain:'Unusual partnerships and wider public contact can open doors.',risk:'Intensity or speed can hide unequal expectations.',action:'Clarify roles, money, exclusivity and exit terms before committing.'},
  8:{name:'Change and shared resources',gain:'Research, therapy and honest financial restructuring can be transformative.',risk:'Secrecy, fear or dependency can complicate shared money and trust.',action:'Audit joint obligations, protect privacy and ask direct questions.'},
  9:{name:'Beliefs, mentors and long journeys',gain:'Higher learning, travel and new philosophies can widen perspective.',risk:'A fascinating teacher or belief can be accepted too quickly.',action:'Explore widely while checking claims against ethics and lived results.'},
  10:{name:'Career and public standing',gain:'Ambition, visibility and unconventional career moves can accelerate.',risk:'Recognition may be chased faster than capability or reputation can support.',action:'Make delivery, evidence and professional conduct your public strategy.'},
  11:{name:'Networks, gains and long goals',gain:'Communities, collaborations and income goals can expand.',risk:'Large promises, social comparison or unreliable alliances can waste effort.',action:'Choose networks by shared values, contribution and measurable follow-through.'},
  12:{name:'Rest, expenses and release',gain:'Research, foreign links, contemplation and behind-the-scenes work can deepen.',risk:'Isolation, sleep disruption, hidden costs or avoidance may grow unnoticed.',action:'Protect recovery time and review recurring expenses and private worries.'}
};

const AXES = {
  '1-7':'self-direction and partnership: develop a stronger identity without turning relationships into a contest.',
  '2-8':'personal security and shared resources: strengthen your values while handling trust, debt and joint money transparently.',
  '3-9':'practical skills and larger beliefs: test big ideas through study, communication and real-world experience.',
  '4-10':'private stability and public responsibility: career movement works best when home and emotional foundations are maintained.',
  '5-11':'personal creativity and collective gains: express your talent while choosing communities and long-term goals carefully.',
  '6-12':'service and surrender: solve practical problems without sacrificing sleep, recovery, compassion or perspective.'
};

const NAKSHATRAS = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
const NAKSHATRA_LORDS = ['Ketu','Venus','Sun','Moon','Mars','Rahu','Jupiter','Saturn','Mercury','Ketu','Venus','Sun','Moon','Mars','Rahu','Jupiter','Saturn','Mercury','Ketu','Venus','Sun','Moon','Mars','Rahu','Jupiter','Saturn','Mercury'];
const NAKSHATRA_FOCUS = {
  Ashwini:['quick beginnings and recovery','rushing before the direction is clear'],Bharani:['discipline and carrying responsibility','control, pressure or silent resentment'],Krittika:['discernment and decisive correction','criticism that cuts more than it clarifies'],Rohini:['growth, resources and attraction','possessiveness or comfort becoming excess'],Mrigashira:['research, curiosity and searching','restless comparison without commitment'],Ardra:['truth after disruption and emotional release','provocation, upheaval or destructive speech'],Punarvasu:['renewal and returning to what works','repeating the past instead of learning from it'],Pushya:['nourishment, teaching and dependable support','over-responsibility or dependence on approval'],Ashlesha:['strategy, bonds and hidden motives','manipulation, suspicion or emotional entanglement'],Magha:['legacy, leadership and ancestral duty','status anxiety or entitlement'],
  'Purva Phalguni':['creativity, pleasure and mutual affection','indulgence or avoiding necessary effort'],'Uttara Phalguni':['agreements, patronage and durable commitment','unequal obligations or staying from duty alone'],Hasta:['practical skill and making ideas tangible','micromanagement or trying to control every outcome'],Chitra:['design, visibility and building something distinctive','appearance being valued above substance'],Swati:['independence, trade and flexible movement','drifting, inconsistency or isolation'],Vishakha:['focused ambition and reaching a chosen goal','obsession with winning or divided loyalties'],Anuradha:['friendship, devotion and organised cooperation','loyalty becoming self-neglect'],Jyeshtha:['authority, protection and mature responsibility','defensiveness, rivalry or carrying everything alone'],Mula:['root causes, research and radical simplification','destroying a structure before understanding it'],'Purva Ashadha':['conviction, advocacy and inner renewal','certainty that refuses useful feedback'],'Uttara Ashadha':['endurance, integrity and lasting achievement','rigidity or success pursued without rest'],Shravana:['listening, learning and reputation through communication','gossip, mixed messages or following borrowed opinions'],Dhanishta:['timing, performance, wealth and productive networks','comparison, overextension or chasing applause'],Shatabhisha:['systems, privacy, healing and independent inquiry','withdrawal or trying to solve everything alone'],'Purva Bhadrapada':['ideals, intensity and courageous reform','extremes, cynicism or moral pressure'],'Uttara Bhadrapada':['depth, patience and emotional steadiness','passivity or carrying unspoken heaviness'],Revati:['completion, guidance and safe transitions','delay, escapism or rescuing others without limits']
};

function clean(value, fallback='Not available') { return value === undefined || value === null || value === '' ? fallback : String(value); }
function findPlanet(rows, name) { return Array.isArray(rows) ? rows.find(row => clean(row?.name,'').toLowerCase() === name.toLowerCase()) : null; }
function houseFromSigns(planetSign, referenceSign) {
  const p=SIGNS.findIndex(sign=>sign.toLowerCase()===clean(planetSign,'').toLowerCase());
  const r=SIGNS.findIndex(sign=>sign.toLowerCase()===clean(referenceSign,'').toLowerCase());
  return p<0||r<0?null:((p-r+12)%12)+1;
}
function nodePlacement(planet, ascendantSign, moonSign) {
  return { sign:planet?.sign||null, degree:planet?.normDegree, longitude:planet?.fullDegree, nakshatra:planet?.nakshatra||null, pada:planet?.pada||null, isRetro:Boolean(planet?.isRetro), moonHouse:houseFromSigns(planet?.sign,moonSign), ascendantHouse:houseFromSigns(planet?.sign,ascendantSign) };
}
function degreeText(value){return Number.isFinite(Number(value))?`${Number(value).toFixed(2)}°`:'Not available';}
function nakshatraLord(name){const i=NAKSHATRAS.indexOf(name);return i<0?null:NAKSHATRA_LORDS[i];}
function nakshatraFocus(name){return NAKSHATRA_FOCUS[name]||['a changing area of attention','acting without enough context'];}
function houseText(number){return HOUSES[number]||{name:'Placement unavailable',gain:'The calculation did not return a usable house.',risk:'Avoid drawing a conclusion from missing data.',action:'Check the birth details and regenerate the report.'};}
function axisText(a,b){const key=[a,b].filter(Boolean).sort((x,y)=>x-y).join('-');return AXES[key]||'two opposite life areas that need to be balanced rather than treated separately.';}
function reportDate(value){if(!value)return 'Not available';const date=new Date(`${String(value).slice(0,10)}T00:00:00Z`);return Number.isNaN(date.getTime())?clean(value):date.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});}
function activeDasha(response,date){
  const target=new Date(date).getTime(),roots=response?.data?.dasha_periods||[];
  const active=[];let list=roots;
  for(let depth=0;depth<3&&Array.isArray(list);depth++){
    const item=list.find(row=>new Date(row.start).getTime()<=target&&target<new Date(row.end).getTime());
    if(!item)break;active.push({name:item.name,start:item.start,end:item.end});list=item.antardasha||item.pratyantardasha;
  }
  return active;
}

export function analyseRahuKetu({ natalPlanets, transitPlanets, cycle=null, dasha=null, asOf, source='Prokerala API' }) {
  const ascendant=findPlanet(natalPlanets,'Ascendant');
  const moon=findPlanet(natalPlanets,'Moon');
  const ascendantSign=ascendant?.sign;
  const moonSign=moon?.sign;
  const rahu=nodePlacement(findPlanet(transitPlanets,'Rahu'),ascendantSign,moonSign);
  const ketu=nodePlacement(findPlanet(transitPlanets,'Ketu'),ascendantSign,moonSign);
  rahu.house=rahu.moonHouse; ketu.house=ketu.moonHouse;
  return {
    asOf,source,ascendantSign,moonSign,birthNakshatra:moon?.nakshatra,birthPada:moon?.pada,
    natalRahu:nodePlacement(findPlanet(natalPlanets,'Rahu'),ascendantSign,moonSign),
    natalKetu:nodePlacement(findPlanet(natalPlanets,'Ketu'),ascendantSign,moonSign),
    rahu,ketu,cycle,dasha:activeDasha(dasha,cycle?.selected?.start||new Date().toISOString())
  };
}

function page(doc,title,intro=''){
  doc.addPage().rect(0,0,595.28,841.89).fill(C.white);
  doc._astroHeaders ||= [];
  doc._astroHeaders.push({page:doc.bufferedPageRange().count-1,title,intro});
  doc.fillColor(C.gold).font('Helvetica-Bold').fontSize(9).text('ASTROVAISH · RAHU–KETU TRANSIT',46,40,{characterSpacing:1.1});
  doc.fillColor(C.ink).font('Times-Bold').fontSize(27).text(title,46,64,{width:503});
  doc.moveTo(46,108).lineTo(549,108).strokeColor(C.gold).stroke();
  if(intro)doc.fillColor(C.muted).font('Helvetica').fontSize(10).text(intro,46,122,{width:503,lineGap:4});
  doc.y=intro?170:128;
}
function chartHeader(doc,title,intro){
  doc.rect(0,0,595.28,170).fill(C.white);
  doc.fillColor(C.gold).font('Helvetica-Bold').fontSize(9).text('ASTROVAISH · RAHU–KETU TRANSIT',46,40,{characterSpacing:1.1});
  doc.fillColor(C.ink).font('Times-Bold').fontSize(27).text(title,46,64,{width:503});
  doc.moveTo(46,108).lineTo(549,108).strokeColor(C.gold).stroke();
  doc.fillColor(C.muted).font('Helvetica').fontSize(10).text(intro,46,122,{width:503,lineGap:4});
}
function card(doc,title,text,tone=C.pale){
  doc.font('Helvetica').fontSize(10);
  const h=doc.heightOfString(text,{width:465,lineGap:5})+54,y=doc.y;
  doc.roundedRect(46,y,503,h,8).fillAndStroke(tone,C.line);
  doc.fillColor(C.teal).font('Helvetica-Bold').fontSize(12).text(title,62,y+14,{width:470});
  doc.fillColor(C.ink).font('Helvetica').fontSize(10).text(text,62,y+37,{width:465,lineGap:5});
  doc.y=y+h+13;
}
function factRow(doc,label,value){
  const y=doc.y;
  doc.fillColor(C.muted).font('Helvetica-Bold').fontSize(9).text(label.toUpperCase(),54,y,{width:175});
  doc.fillColor(C.ink).font('Helvetica').fontSize(10).text(clean(value),230,y,{width:310});
  doc.moveTo(52,y+21).lineTo(540,y+21).strokeColor(C.line).stroke(); doc.y=y+32;
}
function chart(doc,placements,subtitle){
  const x=66,y=188,size=116,cells=[['Pisces',0,0],['Aries',1,0],['Taurus',2,0],['Gemini',3,0],['Aquarius',0,1],['Cancer',3,1],['Capricorn',0,2],['Leo',3,2],['Sagittarius',0,3],['Scorpio',1,3],['Libra',2,3],['Virgo',3,3]];
  const occupants=new Map();
  for(const item of placements){if(!item.sign)continue;const list=occupants.get(item.sign)||[];list.push(item.label);occupants.set(item.sign,list);}
  for(const [sign,col,row] of cells){const cx=x+col*size,cy=y+row*size;doc.rect(cx,cy,size,size).fillAndStroke(C.white,C.gold);doc.fillColor(C.muted).font('Helvetica-Bold').fontSize(9).text(sign.toUpperCase(),cx+8,cy+8,{width:size-16});doc.fillColor(C.teal).font('Helvetica-Bold').fontSize(11).text((occupants.get(sign)||[]).join('\n'),cx+8,cy+38,{width:size-16,align:'center',lineGap:6});}
  doc.rect(x+size,y+size,size*2,size*2).fillAndStroke(C.pale,C.gold);
  doc.fillColor(C.ink).font('Times-Bold').fontSize(22).text('Rahu–Ketu',x+size,y+size+48,{width:size*2,align:'center'});
  doc.fillColor(C.muted).font('Helvetica').fontSize(9).text(subtitle,x+size+18,y+size+86,{width:size*2-36,align:'center',lineGap:5});
}
function placementLine(label,p){return `${label} is in ${clean(p.sign)} at ${degreeText(p.degree)}, ${clean(p.nakshatra)} Nakshatra${p.pada?`, Pada ${p.pada}`:''}. It occupies House ${clean(p.moonHouse)} from the Moon and House ${clean(p.ascendantHouse)} from the Ascendant.`;}

export async function buildRahuKetuPdf({name,birth,analysis}){
  const doc=new PDFDocument({size:'A4',margin:46,bufferPages:true,autoFirstPage:false,info:{Title:`${name} - Rahu Ketu Transit Report`,Author:'Astrovaish'}});
  const chunks=[];doc.on('data',c=>chunks.push(c));const done=new Promise((resolve,reject)=>{doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);});
  const rh=houseText(analysis.rahu.house),kh=houseText(analysis.ketu.house),axis=axisText(analysis.rahu.house,analysis.ketu.house);

  doc.addPage().rect(0,0,595.28,841.89).fill(C.white);doc.roundedRect(25,25,545,792,14).strokeColor(C.gold).stroke();
  doc.fillColor(C.gold).font('Helvetica-Bold').fontSize(12).text('ASTROVAISH',46,52,{characterSpacing:3});
  doc.fillColor(C.ink).font('Times-Bold').fontSize(39).text('Rahu–Ketu',46,142);doc.fillColor(C.gold).font('Times-Italic').fontSize(28).text('Personal Transit Guide',46,194);
  doc.image(GANESHA,304,82,{fit:[225,350]});doc.fillColor(C.ink).font('Helvetica-Bold').fontSize(18).text(name,46,312,{width:245});
  doc.fillColor(C.muted).font('Helvetica').fontSize(10).text(`${birth.day}/${birth.month}/${birth.year} · ${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')} · ${clean(birth.place)}`,46,345,{width:245,lineGap:4});
  doc.roundedRect(46,662,503,78,8).fill(C.mint);doc.fillColor(C.teal).font('Helvetica-Bold').fontSize(11).text(analysis.cycle?.selected?`${reportDate(analysis.cycle.selected.start).toUpperCase()} – ${reportDate(analysis.cycle.selected.end).toUpperCase()}`:`CALCULATED FOR ${analysis.asOf}`,62,680,{width:465});doc.fillColor(C.ink).font('Helvetica').fontSize(9).text('Future-cycle positions verified through Prokerala · original plain-language interpretation by Astrovaish',62,710,{width:465});
  doc.fillColor(C.muted).font('Helvetica').fontSize(8).text('Astrology is interpretive. Use this guide for reflection, never as medical, legal or financial advice.',46,766,{width:500});

  page(doc,'Start here: your report in one minute','This report follows the complete Rahu–Ketu sign cycle, not only the position on the day you downloaded it. The birth Moon is the primary Vedic reference; the Ascendant adds practical context.');
  card(doc,analysis.cycle?.useUpcoming?'Why this report looks ahead':'The cycle covered',analysis.cycle?.useUpcoming?`The current cycle ends on ${reportDate(analysis.cycle.current.end)}. Because that transition is close, the main reading covers the next full cycle from ${reportDate(analysis.cycle.selected.start)} to ${reportDate(analysis.cycle.selected.end)}.`:`This full cycle runs from ${reportDate(analysis.cycle?.selected?.start)} to ${reportDate(analysis.cycle?.selected?.end)}.`,C.mint);
  card(doc,'The headline',`Your Rahu–Ketu axis for this cycle is about ${axis}`,C.mint);
  card(doc,`Rahu · House ${clean(analysis.rahu.house)} from Moon`,`${rh.gain} Risk: ${rh.risk} Best response: ${rh.action}`,C.pale);
  card(doc,`Ketu · House ${clean(analysis.ketu.house)} from Moon`,`${kh.name} is the area to simplify and observe without avoidance. Best response: ${kh.action}`,C.rose);
  card(doc,'How to use this report','Begin with the cycle headline, then use the stage dates to see when the emphasis changes. Read opportunity and caution together; a transit suggests themes and timing, not a guaranteed event.');

  if(analysis.cycle?.selected){
    page(doc,'The complete transit period','Cycle boundaries are calculated from two Prokerala position anchors, avoiding excessive provider requests. This is the period the interpretation covers.');
    factRow(doc,'Cycle begins',reportDate(analysis.cycle.selected.start));factRow(doc,'Cycle ends',reportDate(analysis.cycle.selected.end));factRow(doc,'Rahu sign',analysis.rahu.sign);factRow(doc,'Ketu sign',analysis.ketu.sign);factRow(doc,'From birth Moon',`Rahu House ${analysis.rahu.moonHouse} · Ketu House ${analysis.ketu.moonHouse}`);factRow(doc,'From Ascendant',`Rahu House ${analysis.rahu.ascendantHouse} · Ketu House ${analysis.ketu.ascendantHouse}`);factRow(doc,'Calculation calls',`${analysis.cycle.apiCalls} Prokerala position checks, cached during generation`);
    card(doc,'What changes at the boundary',`Until ${reportDate(analysis.cycle.current.end)}, Rahu remains in ${analysis.cycle.current.rahu.sign} and Ketu in ${analysis.cycle.current.ketu.sign}. From the boundary onward, the ${analysis.rahu.sign}–${analysis.ketu.sign} axis becomes the main background influence.`,C.pale);

    page(doc,'Your Nakshatra timeline','The sign cycle contains distinct stages. Each stage changes the style of the same house-axis story.');
    for(const stage of analysis.cycle.selected.stages||[]){const rf=nakshatraFocus(stage.rahu.nakshatra),kf=nakshatraFocus(stage.ketu.nakshatra);card(doc,`${reportDate(stage.start)} – ${reportDate(stage.end)}`,`Rahu in ${stage.rahu.nakshatra} intensifies ${rf[0]} within ${rh.name.toLowerCase()}; watch for ${rf[1]}. Ketu in ${stage.ketu.nakshatra} asks you to simplify ${kf[0]} within ${kh.name.toLowerCase()}; do not let detachment become ${kf[1]}.`,C.pale);}

    page(doc,'Dasha overlay','Transit describes the weather; Dasha shows which natal themes have the stronger personal timing. The overlap below is calculated for the start of this cycle.');
    if(analysis.dasha?.length)analysis.dasha.forEach((period,index)=>card(doc,['Mahadasha','Antardasha','Pratyantardasha'][index]||`Level ${index+1}`,`${period.name} · ${reportDate(period.start)} to ${reportDate(period.end)}`,index===0?C.mint:C.pale));
    else card(doc,'Dasha unavailable','Prokerala did not return an active Dasha period for the selected cycle date. The report does not invent one.',C.rose);
    card(doc,'How to combine them',`Give more weight to events that repeat the same topic across the Dasha and the Rahu–Ketu house axis. If they point to different areas, treat the transit as background pressure rather than a standalone prediction.`);
  }

  page(doc,'Birth details and calculation basis','These are the inputs and reference points used for every interpretation that follows.');
  factRow(doc,'Name',name);factRow(doc,'Birth date',`${birth.day}/${birth.month}/${birth.year}`);factRow(doc,'Birth time',`${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')}`);factRow(doc,'Birth place',birth.place);factRow(doc,'Coordinates',`${birth.lat}, ${birth.lon}`);factRow(doc,'Ascendant',analysis.ascendantSign);factRow(doc,'Moon sign',analysis.moonSign);factRow(doc,'Birth star',`${clean(analysis.birthNakshatra)}${analysis.birthPada?` · Pada ${analysis.birthPada}`:''}`);factRow(doc,'Ayanamsa','Lahiri / Chitra Paksha');factRow(doc,'Provider',analysis.source);factRow(doc,'Transit snapshot',analysis.asOf);

  page(doc,'Your natal Rahu–Ketu axis','The birth axis is a long-term pattern: where unfamiliar growth and appetite meet familiar habits and detachment.');
  chart(doc,[{sign:analysis.ascendantSign,label:'ASC'},{sign:analysis.moonSign,label:'MOON'},{sign:analysis.natalRahu.sign,label:'NATAL RAHU'},{sign:analysis.natalKetu.sign,label:'NATAL KETU'}],'Birth reference\nAscendant, Moon and natal nodes');
  chartHeader(doc,'Your natal Rahu–Ketu axis','The birth axis is a long-term pattern: where unfamiliar growth and appetite meet familiar habits and detachment.');

  page(doc,'What your natal nodes describe','This background explains why parts of the current transit can feel personally familiar.');
  card(doc,'Natal Rahu',placementLine('Natal Rahu',analysis.natalRahu),C.pale);
  card(doc,'Natal Ketu',placementLine('Natal Ketu',analysis.natalKetu),C.rose);
  card(doc,'The long-term lesson',`Rahu in ${clean(analysis.natalRahu.sign)} points to qualities repeatedly explored and amplified. Ketu in ${clean(analysis.natalKetu.sign)} shows responses that can feel instinctive but become disconnected when used automatically. Neither node is simply good or bad.`);

  page(doc,'Your cycle transit chart','The selected full-cycle Rahu–Ketu axis is shown alongside your birth Ascendant and Moon.');
  chart(doc,[{sign:analysis.ascendantSign,label:'ASC'},{sign:analysis.moonSign,label:'MOON'},{sign:analysis.rahu.sign,label:'TRANSIT RAHU'},{sign:analysis.ketu.sign,label:'TRANSIT KETU'}],analysis.cycle?.selected?`${reportDate(analysis.cycle.selected.start)}\nto ${reportDate(analysis.cycle.selected.end)}`:`Transit snapshot\n${analysis.asOf}`);
  chartHeader(doc,'Your cycle transit chart','The selected full-cycle Rahu–Ketu axis is shown alongside your birth Ascendant and Moon.');

  page(doc,'Exact transit positions','Moon-based houses drive the main prediction. Ascendant houses show where the same theme may become visible in practical life.');
  card(doc,'Rahu position',placementLine('Transit Rahu',analysis.rahu),C.pale);
  card(doc,'Ketu position',placementLine('Transit Ketu',analysis.ketu),C.rose);
  card(doc,'Nakshatra filter',`Rahu moves through ${clean(analysis.rahu.nakshatra)}, ruled by ${clean(nakshatraLord(analysis.rahu.nakshatra))}; Ketu moves through ${clean(analysis.ketu.nakshatra)}, ruled by ${clean(nakshatraLord(analysis.ketu.nakshatra))}. Nakshatra adds nuance; the house axis remains the clearest starting point.`);
  if(analysis.rahu.isRetro&&Number.isFinite(Number(analysis.rahu.degree))&&Number(analysis.rahu.degree)<3)card(doc,'Transition watch',`Rahu is within ${Number(analysis.rahu.degree).toFixed(2)}° of the beginning of ${analysis.rahu.sign}. Because the nodes move retrograde, a sign transition may be close. Generate a fresh report after the change; this degree is not an exact transition date.`,C.mint);

  page(doc,`Rahu · Moon House ${clean(analysis.rahu.house)}`,'Rahu magnifies desire, experimentation and attention. The house is counted from your birth Moon; its opportunity is growth and its shadow is urgency without proportion.');
  card(doc,rh.name,rh.gain,C.mint);card(doc,'Practical expression',`From your Ascendant, Rahu activates House ${clean(analysis.rahu.ascendantHouse)}: ${houseText(analysis.rahu.ascendantHouse).name.toLowerCase()}. This is where the Moon-based theme may become visible in daily decisions.`);card(doc,'What to watch',rh.risk,C.rose);card(doc,'Best response',rh.action,C.pale);

  page(doc,`Ketu · Moon House ${clean(analysis.ketu.house)}`,'Ketu reduces attachment and exposes what has become automatic. The house is counted from your birth Moon; its opportunity is discernment and its shadow is withdrawal without resolution.');
  card(doc,kh.name,'This area may feel quieter, less satisfying in its old form, or ready to be simplified.',C.mint);card(doc,'Practical expression',`From your Ascendant, Ketu activates House ${clean(analysis.ketu.ascendantHouse)}: ${houseText(analysis.ketu.ascendantHouse).name.toLowerCase()}.`);card(doc,'What to watch',kh.risk,C.rose);card(doc,'Best response',kh.action,C.pale);

  page(doc,'How the two nodes work together','Rahu and Ketu are one axis. Progress at one end becomes unstable when the opposite end is neglected.');
  card(doc,'Your balancing act',`This is the axis of ${axis}`,C.mint);card(doc,'The unhelpful loop',`Rahu can keep demanding “more” in ${rh.name.toLowerCase()}, while Ketu can make you disengage from ${kh.name.toLowerCase()}. That creates activity without integration.`);card(doc,'The mature expression','Use Rahu for conscious experimentation and Ketu for intelligent simplification. Keep one measurable goal in the Rahu area and one stabilising routine in the Ketu area.');

  page(doc,'Career, business and money','This translates the transit into decisions a working adult can review. It does not predict income or guarantee an outcome.');
  card(doc,'Career and work',`Rahu’s ${rh.name.toLowerCase()} theme influences how you pursue results; Ketu’s ${kh.name.toLowerCase()} theme shows what needs simplification. Use written priorities, clear ownership and visible evidence of completion.`);card(doc,'Business and agreements','Verify the person, scope, payment, timeline and exit terms. If a proposal depends on secrecy, haste or guaranteed returns, pause.');card(doc,'Money','Track income, fixed obligations, debt and discretionary spending separately for three months. A chart can highlight attention; only real numbers show your financial position.');card(doc,'Decision rule','Write the expected benefit, worst plausible loss, evidence, alternatives and review date. Seek qualified advice when appropriate.',C.mint);

  page(doc,'Love, partnership and family','Relationships are shaped by communication and behaviour, not by a transit alone. Use these themes to ask better questions.');
  card(doc,'Partnership',`Notice whether ${rh.name.toLowerCase()} is taking disproportionate attention and whether ${kh.name.toLowerCase()} receives silence instead of resolution. State needs directly and ask what the other person experiences.`);card(doc,'Family','Avoid using astrology to prove somebody else is the problem. Agree on one practical responsibility, one boundary and a time to revisit the conversation.');card(doc,'If single','Intensity is not compatibility. Allow time to observe consistency, respect, emotional availability and shared values.');card(doc,'If committed','Protect ordinary connection while ambitions or inner changes are active. A short weekly check-in is more useful than waiting for tension to become a crisis.',C.mint);

  page(doc,'Wellbeing and inner growth','Astrology cannot diagnose or treat illness. Persistent physical or emotional symptoms require qualified care.');
  card(doc,'Body and routine','Keep sleep, meals, movement and medication consistent. Record symptoms and triggers rather than attributing every change to Rahu or Ketu.');card(doc,'Mental load','Rahu can intensify focus and Ketu can reduce engagement. If worry, low mood, compulsion or isolation affects daily life, speak with a qualified professional.');card(doc,'Spiritual practice','Choose a modest practice you can sustain: prayer, breath awareness, journaling, scripture, quiet walking or service. Its value is steadiness, not fear.');card(doc,'Grounding question','What is within my control today, what needs expert help, and what can be released without neglecting responsibility?',C.mint);

  page(doc,'Traditional remedies without fear','These are optional disciplines for attention, humility and service—not guaranteed cures.');
  card(doc,'For Rahu','Keep promises, verify information before sharing, reduce compulsive habits, serve excluded people and pause before high-stakes decisions.',C.pale);card(doc,'For Ketu','Simplify clutter, care for animals responsibly, practise quiet prayer or meditation, complete neglected duties and release resentment without abandoning boundaries.',C.rose);card(doc,'Giving','Donate only within your means and preferably to transparent organisations or people you can help directly. A remedy should never create debt.');card(doc,'Mantra or worship','Follow your family tradition or a trusted teacher. Consistency, ethical conduct and compassion matter more than expensive ritual.');

  page(doc,'Your 30-day action plan','Turn the report into a small experiment and review actual results after thirty days.');
  card(doc,'One Rahu goal',`Choose one measurable step connected with ${rh.name.toLowerCase()}. Define the result, deadline and evidence of completion.`,C.mint);card(doc,'One Ketu stabiliser',`Choose one repeatable practice connected with ${kh.name.toLowerCase()}: simplify, complete, rest, communicate or seek appropriate help.`);card(doc,'One relationship action','Have one calm conversation: describe the situation, your feeling, your need and one specific request.');card(doc,'One money action','Review thirty days of transactions and choose one realistic rule for the next thirty.');card(doc,'Review','Write what improved, what repeated, what evidence contradicted the report and what you will change next.');

  page(doc,'Method, limits and quality checks','Transparency is part of a premium report. This page explains what was calculated and what was not claimed.');
  card(doc,'Source and method',`Positions came from ${analysis.source} using the submitted birth data and Lahiri ayanamsa. Astrovaish counted whole-sign houses from both the birth Moon and Ascendant and generated this original explanation from those facts.`);card(doc,'Consistency check',`Rahu and Ketu must be opposite. Their Moon houses here are ${clean(analysis.rahu.moonHouse)} and ${clean(analysis.ketu.moonHouse)}; their Ascendant houses are ${clean(analysis.rahu.ascendantHouse)} and ${clean(analysis.ketu.ascendantHouse)}. The report refuses to invent a missing placement.`);card(doc,'Nakshatra and pada','The zodiac is divided into 27 Nakshatras and each into four padas. Astrovaish derives these deterministically from Prokerala’s sidereal longitude.');card(doc,'Limits','This report does not guarantee events, calculate personal wealth, diagnose health, replace professional advice or claim one transit overrides the complete horoscope.');

  const range=doc.bufferedPageRange();
  for(const [index,header] of (doc._astroHeaders||[]).entries()){doc.switchToPage(index+1);chartHeader(doc,header.title,header.intro);}
  for(let p=range.start;p<range.start+range.count;p++){doc.switchToPage(p);if(p===0)continue;doc.moveTo(46,760).lineTo(549,760).strokeColor(C.line).stroke();doc.fillColor(C.muted).font('Helvetica').fontSize(8).text('ASTROVAISH · PERSONAL RAHU–KETU GUIDE',46,771);doc.text(`${p+1} / ${range.count}`,490,771,{width:50,align:'right'});}
  doc.end();return done;
}
