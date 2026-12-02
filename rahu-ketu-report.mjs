import PDFDocument from 'pdfkit/js/pdfkit.standalone.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { weeklyTempleVisit } from './temple-guidance.mjs';

const ganeshaBytes = readFileSync(fileURLToPath(new URL('./assets/report/ganesha-cover.png', import.meta.url)));
const GANESHA = ganeshaBytes.buffer.slice(ganeshaBytes.byteOffset, ganeshaBytes.byteOffset + ganeshaBytes.byteLength);
const tamilRegularBytes = readFileSync(fileURLToPath(new URL('./assets/fonts/NotoSansTamil-Regular.ttf', import.meta.url)));
const TAMIL_REGULAR = tamilRegularBytes.buffer.slice(tamilRegularBytes.byteOffset, tamilRegularBytes.byteOffset + tamilRegularBytes.byteLength);
const tamilBoldBytes = readFileSync(fileURLToPath(new URL('./assets/fonts/NotoSansTamil-Bold.ttf', import.meta.url)));
const TAMIL_BOLD = tamilBoldBytes.buffer.slice(tamilBoldBytes.byteOffset, tamilBoldBytes.byteOffset + tamilBoldBytes.byteLength);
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

export function analyseRahuKetu({ natalPlanets, transitPlanets, cycle=null, dasha=null, asOf, source='Verified Vedic calculations' }) {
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
function card(doc,title,text,tone=C.pale,link=null){
  doc.font('Helvetica').fontSize(10);
  const h=doc.heightOfString(text,{width:465,lineGap:5})+54,y=doc.y;
  doc.roundedRect(46,y,503,h,8).fillAndStroke(tone,C.line);
  doc.fillColor(C.teal).font('Helvetica-Bold').fontSize(12).text(title,62,y+14,{width:470,link,underline:Boolean(link)});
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

const TA_SIGNS={Aries:'மேஷம்',Taurus:'ரிஷபம்',Gemini:'மிதுனம்',Cancer:'கடகம்',Leo:'சிம்மம்',Virgo:'கன்னி',Libra:'துலாம்',Scorpio:'விருச்சிகம்',Sagittarius:'தனுசு',Capricorn:'மகரம்',Aquarius:'கும்பம்',Pisces:'மீனம்'};
const TA_NAKSHATRAS={Ashwini:'அஸ்வினி',Bharani:'பரணி',Krittika:'கார்த்திகை',Rohini:'ரோகிணி',Mrigashira:'மிருகசீரிடம்',Ardra:'திருவாதிரை',Punarvasu:'புனர்பூசம்',Pushya:'பூசம்',Ashlesha:'ஆயில்யம்',Magha:'மகம்','Purva Phalguni':'பூரம்','Uttara Phalguni':'உத்திரம்',Hasta:'அஸ்தம்',Chitra:'சித்திரை',Swati:'சுவாதி',Vishakha:'விசாகம்',Anuradha:'அனுஷம்',Jyeshtha:'கேட்டை',Mula:'மூலம்','Purva Ashadha':'பூராடம்','Uttara Ashadha':'உத்திராடம்',Shravana:'திருவோணம்',Dhanishta:'அவிட்டம்',Shatabhisha:'சதயம்','Purva Bhadrapada':'பூரட்டாதி','Uttara Bhadrapada':'உத்திரட்டாதி',Revati:'ரேவதி'};
const TA_PLANETS={Jupiter:'குரு',Saturn:'சனி',Mercury:'புதன்',Venus:'சுக்கிரன்',Mars:'செவ்வாய்',Sun:'சூரியன்',Moon:'சந்திரன்',Rahu:'ராகு',Ketu:'கேது'};
const TA_HOUSES={
  1:['தன்மை மற்றும் வாழ்க்கை திசை','தன்னம்பிக்கையுடன் புதிய திசையை அமைக்கவும்.','தனிப்பட்ட விருப்பம் உறவுகளை புறக்கணிக்காதபடி கவனிக்கவும்.'],
  2:['பணம், குடும்பம் மற்றும் பேச்சு','வருமானத் திறனையும் சேமிப்பையும் ஒழுங்குபடுத்தவும்.','கடுமையான பேச்சும் அவசரச் செலவும் தவிர்க்கவும்.'],
  3:['திறன், முயற்சி மற்றும் தொடர்பு','புதிய திறன், வணிகத் தொடர்பு மற்றும் துணிச்சலான முயற்சிக்கு நல்ல காலம்.','பல வேலைகளில் சிதறாமல் ஒரு முக்கிய முயற்சியை முடிக்கவும்.'],
  4:['வீடு மற்றும் மன அமைதி','வீட்டு அடித்தளம் மற்றும் உள்ளார்ந்த பாதுகாப்பை வலுப்படுத்தவும்.','உணர்ச்சி அவசரத்தில் பெரிய சொத்து முடிவு எடுக்காதீர்கள்.'],
  5:['படைப்பு, குழந்தைகள் மற்றும் தீர்மானம்','படைப்பு, கல்வி மற்றும் சுய வெளிப்பாட்டை வளர்க்கவும்.','ஊக முதலீடு, காதல் நாடகம் மற்றும் குழந்தைகள் மீதான அழுத்தத்தில் கவனம்.'],
  6:['வேலை, உடல்நலம் மற்றும் சவால்கள்','போட்டி, சேவை மற்றும் கடினப் பிரச்சினைகளை ஒழுங்காக சமாளிக்கலாம்.','அதிக வேலை, மோதல் மற்றும் உடல் சோர்வை தவிர்க்கவும்.'],
  7:['திருமணம் மற்றும் கூட்டாண்மை','தெளிவான ஒப்பந்தங்களுடன் புதிய கூட்டாண்மை வளரலாம்.','பங்கு, பணம் மற்றும் எதிர்பார்ப்புகளை எழுதிப் பதிவு செய்யவும்.'],
  8:['மாற்றம் மற்றும் கூட்டு வளங்கள்','கடன், வரி, கூட்டு பணம் மற்றும் நம்பிக்கையை நேர்மையாக சீரமைக்கவும்.','ரகசியம் அல்லது பயம் முடிவை வழிநடத்தாதபடி கவனிக்கவும்.'],
  9:['நம்பிக்கை, உயர்கல்வி மற்றும் பயணம்','கல்வி, வழிகாட்டுதல் மற்றும் நீண்ட பயணம் பார்வையை விரிவாக்கும்.','ஆதாரம் இல்லாமல் ஒருவரை அல்லது ஒரு கருத்தை முழுமையாக நம்பாதீர்கள்.'],
  10:['தொழில் மற்றும் பொது மதிப்பு','தொழில் வளர்ச்சி மற்றும் புதிய பொறுப்புகளை திட்டமிட்டு ஏற்கலாம்.','புகழை விட தரமான செயலையும் நம்பகத்தன்மையையும் முன்னிலைப்படுத்தவும்.'],
  11:['லாபம், வலையமைப்பு மற்றும் நீண்ட இலக்கு','சரியான குழுக்கள் மற்றும் தொடர்புகள் மூலம் வாய்ப்புகள் பெருகலாம்.','பெரிய வாக்குறுதி மற்றும் சமூக ஒப்பீட்டில் எச்சரிக்கை.'],
  12:['ஓய்வு, செலவு மற்றும் விடுவித்தல்','ஆராய்ச்சி, வெளிநாட்டு தொடர்பு மற்றும் ஆன்மிகப் பயிற்சிக்கு ஆழம் கிடைக்கும்.','தூக்கம், தனிமை மற்றும் மறைமுகச் செலவுகளை கவனிக்கவும்.']
};
const TA_MONTHS=['ஜனவரி','பிப்ரவரி','மார்ச்','ஏப்ரல்','மே','ஜூன்','ஜூலை','ஆகஸ்ட்','செப்டம்பர்','அக்டோபர்','நவம்பர்','டிசம்பர்'];
function taDate(value){const d=new Date(`${String(value).slice(0,10)}T00:00:00Z`);return Number.isNaN(d.getTime())?clean(value):`${d.getUTCDate()} ${TA_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;}
function taSign(value){return TA_SIGNS[value]||clean(value);}
function taStar(value){return TA_NAKSHATRAS[value]||clean(value);}
function taPlanet(value){return TA_PLANETS[value]||clean(value);}
function taHouse(value){return TA_HOUSES[value]||['பாவ விளக்கம் கிடைக்கவில்லை','பிறந்த விவரங்களை சரிபார்க்கவும்.','முழுமையற்ற தரவின் அடிப்படையில் முடிவு எடுக்க வேண்டாம்.'];}
function taContentPage(doc){
  doc.addPage().rect(0,0,595.28,841.89).fill(C.white);
  doc.fillColor(C.gold).font('TamilBold').fontSize(8.5).text('ASTROVAISH · ராகு கேது பெயர்ச்சி அறிக்கை',46,36,{characterSpacing:.35});
  doc.moveTo(46,59).lineTo(549,59).strokeColor(C.line).stroke();
  doc.y=78;doc._taContentStarted=true;
}
function taPage(doc,title,intro=''){
  if(!doc._taContentStarted)taContentPage(doc);else doc.y+=14;
  let y=doc.y;
  doc.font('TamilBold').fontSize(20);const titleHeight=doc.heightOfString(title,{width:503,lineGap:4});
  doc.font('Tamil').fontSize(9.5);const introHeight=intro?doc.heightOfString(intro,{width:503,lineGap:5}):0;
  if(y+titleHeight+introHeight+165>735){taContentPage(doc);y=doc.y;}
  doc.fillColor(C.ink).font('TamilBold').fontSize(20).text(title,46,y,{width:503,lineGap:4});
  doc.y=y+titleHeight+7;doc.moveTo(46,doc.y).lineTo(549,doc.y).strokeColor(C.gold).stroke();doc.y+=10;
  if(intro){doc.fillColor(C.muted).font('Tamil').fontSize(9.5).text(intro,46,doc.y,{width:503,lineGap:5});doc.y+=introHeight+6;}
}
function taCard(doc,title,text,tone=C.pale,link=null){
  doc.font('Tamil').fontSize(9.5);const h=doc.heightOfString(text,{width:465,lineGap:4})+49;
  if(doc.y+h>735)taContentPage(doc);const y=doc.y;
  doc.roundedRect(46,y,503,h,8).fillAndStroke(tone,C.line);
  doc.fillColor(C.teal).font('TamilBold').fontSize(11).text(title,62,y+11,{width:470,link,underline:Boolean(link)});
  doc.fillColor(C.ink).font('Tamil').fontSize(9.5).text(text,62,y+32,{width:465,lineGap:4});doc.y=y+h+8;
}
function taFact(doc,label,value){if(doc.y+31>735)taContentPage(doc);const y=doc.y;doc.fillColor(C.muted).font('TamilBold').fontSize(8.5).text(label,54,y,{width:175});doc.fillColor(C.ink).font('Tamil').fontSize(9.5).text(clean(value),230,y,{width:310});doc.moveTo(52,y+21).lineTo(540,y+21).strokeColor(C.line).stroke();doc.y=y+31;}

async function buildTamilRahuKetuPdf({name,birth,analysis}){
  const doc=new PDFDocument({size:'A4',margin:46,bufferPages:true,autoFirstPage:false,info:{Title:`${name} - ராகு கேது பெயர்ச்சி அறிக்கை`,Author:'Astrovaish'}});
  doc.registerFont('Tamil',TAMIL_REGULAR);doc.registerFont('TamilBold',TAMIL_BOLD);
  const chunks=[];doc.on('data',c=>chunks.push(c));const done=new Promise((resolve,reject)=>{doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);});
  const rh=taHouse(analysis.rahu.house),kh=taHouse(analysis.ketu.house),period=analysis.cycle?.selected;
  doc.addPage().rect(0,0,595.28,841.89).fill(C.white);doc.roundedRect(25,25,545,792,14).strokeColor(C.gold).stroke();
  doc.fillColor(C.gold).font('TamilBold').fontSize(12).text('ASTROVAISH',46,52,{characterSpacing:3});
  doc.fillColor(C.ink).font('TamilBold').fontSize(34).text('ராகு - கேது',46,142);doc.fillColor(C.gold).font('TamilBold').fontSize(23).text('தனிப்பட்ட பெயர்ச்சி வழிகாட்டி',46,194,{width:290});
  doc.image(GANESHA,318,82,{fit:[210,330]});doc.fillColor(C.ink).font('TamilBold').fontSize(16).text(name,46,315,{width:250});
  doc.fillColor(C.muted).font('Tamil').fontSize(9).text(`${birth.day}/${birth.month}/${birth.year} · ${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')} · ${clean(birth.place)}`,46,348,{width:260,lineGap:5});
  doc.roundedRect(46,666,503,76,8).fill(C.mint);doc.fillColor(C.teal).font('TamilBold').fontSize(10).text(period?`${taDate(period.start)} முதல் ${taDate(period.end)} வரை`:`கணிக்கப்பட்ட நாள்: ${analysis.asOf}`,62,683,{width:465});doc.fillColor(C.ink).font('Tamil').fontSize(8.5).text('சரிபார்க்கப்பட்ட வேத ஜோதிடக் கணக்குகள் · Astrovaish உருவாக்கிய எளிய விளக்கம்',62,714,{width:465});
  doc.fillColor(C.muted).font('Tamil').fontSize(7.5).text('ஜோதிடம் வழிகாட்டும் பார்வை மட்டுமே. மருத்துவ, சட்ட அல்லது நிதி ஆலோசனைக்கு மாற்றாக பயன்படுத்த வேண்டாம்.',46,768,{width:500});

  taPage(doc,'ஒரு நிமிடத்தில் உங்கள் அறிக்கை','இந்த அறிக்கை பதிவிறக்கிய நாளை மட்டும் பார்க்காமல் முழு ராகு - கேது ராசிப் பெயர்ச்சி காலத்தையும் விளக்குகிறது. சந்திர ராசி முதன்மையாகவும் லக்னம் நடைமுறை பின்னணியாகவும் பயன்படுத்தப்படுகிறது.');
  if(analysis.cycle?.useUpcoming)taCard(doc,'ஏன் அடுத்த பெயர்ச்சி முக்கியம்',`தற்போதைய பெயர்ச்சி ${taDate(analysis.cycle.current.end)} அன்று முடிகிறது. மாற்றம் மிக அருகில் இருப்பதால் ${taDate(period.start)} முதல் ${taDate(period.end)} வரையிலான அடுத்த முழு காலமே இந்த அறிக்கையின் மையம்.`,C.mint);
  taCard(doc,`ராகு · சந்திரனிலிருந்து ${analysis.rahu.house}ஆம் பாவம்`,`${rh[1]} ${rh[2]}`,C.pale);
  taCard(doc,`கேது · சந்திரனிலிருந்து ${analysis.ketu.house}ஆம் பாவம்`,`${kh[0]} சார்ந்த விஷயங்களில் எளிமையும் தெளிவும் தேவை. ${kh[2]}`,C.rose);
  taCard(doc,'எப்படி பயன்படுத்துவது','முதலில் முழு காலத்தின் முக்கிய கருத்தைப் படியுங்கள். பின்னர் நட்சத்திர கட்டங்களின் தேதிகளைப் பார்த்து கவனம் எப்போது மாறுகிறது என்பதை புரிந்துகொள்ளுங்கள். இது சாத்தியங்களை காட்டுகிறது; நிகழ்வை உறுதி செய்யாது.');

  taPage(doc,'பிறந்த விவரங்கள்','இந்த விவரங்களே அனைத்து கணக்குகளுக்கும் அடிப்படை.');
  taFact(doc,'பெயர்',name);taFact(doc,'பிறந்த தேதி',`${birth.day}/${birth.month}/${birth.year}`);taFact(doc,'பிறந்த நேரம்',`${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')}`);taFact(doc,'பிறந்த இடம்',birth.place);taFact(doc,'லக்னம்',taSign(analysis.ascendantSign));taFact(doc,'சந்திர ராசி',taSign(analysis.moonSign));taFact(doc,'ஜென்ம நட்சத்திரம்',`${taStar(analysis.birthNakshatra)}${analysis.birthPada?` · பாதம் ${analysis.birthPada}`:''}`);taFact(doc,'அயனாம்சம்','லஹிரி / சித்ர பக்ஷம்');

  taPage(doc,'முழு பெயர்ச்சி காலம்','இந்த காலத்திற்கான ராசி, சந்திர பாவம் மற்றும் லக்ன பாவம் கீழே கொடுக்கப்பட்டுள்ளன.');
  taFact(doc,'தொடக்க நாள்',taDate(period?.start));taFact(doc,'முடிவு நாள்',taDate(period?.end));taFact(doc,'ராகு ராசி',taSign(analysis.rahu.sign));taFact(doc,'கேது ராசி',taSign(analysis.ketu.sign));taFact(doc,'சந்திரனிலிருந்து',`ராகு ${analysis.rahu.moonHouse}ஆம் பாவம் · கேது ${analysis.ketu.moonHouse}ஆம் பாவம்`);taFact(doc,'லக்னத்திலிருந்து',`ராகு ${analysis.rahu.ascendantHouse}ஆம் பாவம் · கேது ${analysis.ketu.ascendantHouse}ஆம் பாவம்`);
  taCard(doc,'மாற்றத்தின் பொருள்',`இந்த அச்சு ${rh[0]} மற்றும் ${kh[0]} ஆகிய இரு வாழ்க்கைப் பகுதிகளுக்கிடையே சமநிலையை கேட்கிறது. ராகுவின் வளர்ச்சி ஆசையும் கேதுவின் விலகல் மனப்பான்மையும் ஒன்றாக புரிந்துகொள்ளப்பட வேண்டும்.`,C.mint);

  taPage(doc,'ஜென்ம ராகு - கேது','ஜென்ம நிலை நீண்டகால பழக்கம் மற்றும் வளர்ச்சி பாதையை காட்டுகிறது.');
  taCard(doc,'ஜென்ம ராகு',`ராகு ${taSign(analysis.natalRahu.sign)} ராசியில், ${taStar(analysis.natalRahu.nakshatra)} நட்சத்திரத்தில் உள்ளது. சந்திரனிலிருந்து ${analysis.natalRahu.moonHouse}ஆம் பாவம்; லக்னத்திலிருந்து ${analysis.natalRahu.ascendantHouse}ஆம் பாவம்.`,C.pale);
  taCard(doc,'ஜென்ம கேது',`கேது ${taSign(analysis.natalKetu.sign)} ராசியில், ${taStar(analysis.natalKetu.nakshatra)} நட்சத்திரத்தில் உள்ளது. சந்திரனிலிருந்து ${analysis.natalKetu.moonHouse}ஆம் பாவம்; லக்னத்திலிருந்து ${analysis.natalKetu.ascendantHouse}ஆம் பாவம்.`,C.rose);
  taCard(doc,'நீண்டகால பாடம்','ராகு புதிய அனுபவத்தை பெரிதாக்கும் இடத்தையும் கேது இயல்பாக வந்தாலும் சில நேரங்களில் விலகலாக மாறும் இடத்தையும் காட்டுகிறது. இரண்டையும் நல்லது அல்லது கெட்டது என்று மட்டும் பார்க்க வேண்டாம்.');

  taPage(doc,'ராகுவின் விளைவு',`சந்திரனிலிருந்து ${analysis.rahu.house}ஆம் பாவமும், லக்னத்திலிருந்து ${analysis.rahu.ascendantHouse}ஆம் பாவமும் செயல்படுகின்றன.`);
  taCard(doc,rh[0],rh[1],C.mint);taCard(doc,'கவனிக்க வேண்டியது',rh[2],C.rose);taCard(doc,'நடைமுறை அணுகுமுறை','ஒரு அளவிடக்கூடிய இலக்கைத் தேர்ந்தெடுத்து, காலக்கெடு மற்றும் ஆதாரத்துடன் முன்னேறுங்கள். அவசர உணர்வு மட்டுமே முடிவை நிர்ணயிக்க விடாதீர்கள்.',C.pale);

  taPage(doc,'கேதுவின் விளைவு',`சந்திரனிலிருந்து ${analysis.ketu.house}ஆம் பாவமும், லக்னத்திலிருந்து ${analysis.ketu.ascendantHouse}ஆம் பாவமும் செயல்படுகின்றன.`);
  taCard(doc,kh[0],`${kh[0]} தொடர்பான பழைய முறைகள் திருப்தியளிக்காமல் போகலாம். தேவையற்றதை எளிமைப்படுத்த இது நல்ல நேரம்.`,C.mint);taCard(doc,'கவனிக்க வேண்டியது',kh[2],C.rose);taCard(doc,'நடைமுறை அணுகுமுறை','விலகுவது மற்றும் பொறுப்பை தவிர்ப்பது இரண்டுக்கும் வேறுபாடு உண்டு. அமைதியாக மதிப்பாய்வு செய்து முடிக்க வேண்டியதை முடிக்கவும்.',C.pale);

  taPage(doc,'நட்சத்திர காலவரிசை','ஒரே ராசிப் பெயர்ச்சிக்குள் நட்சத்திரம் மாறும் போது அதன் வெளிப்பாட்டு முறை மாறும்.');
  for(const stage of period?.stages||[])taCard(doc,`${taDate(stage.start)} - ${taDate(stage.end)}`,`ராகு: ${taStar(stage.rahu.nakshatra)} (${taSign(stage.rahu.sign)}). கேது: ${taStar(stage.ketu.nakshatra)} (${taSign(stage.ketu.sign)}). இந்த கட்டத்தில் ${rh[0]} தொடர்பான முயற்சிக்கு ஆதாரமும் வரம்பும் வைத்துக் கொள்ளுங்கள்; ${kh[0]} தொடர்பான விஷயங்களை பொறுப்புடன் எளிமைப்படுத்துங்கள்.`,C.pale);

  taPage(doc,'தசா இணைப்பு','பெயர்ச்சி பொதுவான காலநிலையை காட்டுகிறது; தசா தனிப்பட்ட நேரத்தை வலுப்படுத்துகிறது.');
  if(analysis.dasha?.length)analysis.dasha.forEach((item,index)=>taCard(doc,['மகாதசை','அந்தர்தசை','பிரத்யந்தர்தசை'][index]||`தசை நிலை ${index+1}`,`${taPlanet(item.name)} · ${taDate(item.start)} முதல் ${taDate(item.end)} வரை`,index===0?C.mint:C.pale));
  else taCard(doc,'தசா விவரம் இல்லை','தேர்ந்தெடுக்கப்பட்ட நாளுக்கான செயலில் உள்ள தசா கிடைக்கவில்லை. இல்லாத தகவலை இந்த அறிக்கை உருவாக்காது.',C.rose);
  taCard(doc,'இரண்டையும் இணைப்பது எப்படி','தசாவும் ராகு - கேது பாவ அச்சும் ஒரே வாழ்க்கைப் பகுதியை மீண்டும் சுட்டினால் அதற்கு அதிக முக்கியத்துவம் கொடுங்கள். வேறு பகுதிகளை சுட்டினால் பெயர்ச்சியை பின்னணி அழுத்தமாக மட்டும் எடுத்துக் கொள்ளுங்கள்.');

  taPage(doc,'தொழில், வணிகம் மற்றும் பணம்','உண்மையான முடிவுகளுக்கு கணக்குகள், ஒப்பந்தங்கள் மற்றும் நடைமுறை ஆதாரம் அவசியம்.');
  taCard(doc,'தொழில் மற்றும் வணிகம்',`${rh[0]} பகுதியில் வளர்ச்சி தேடும்போது ${kh[0]} பகுதியை புறக்கணிக்க வேண்டாம். புதிய திட்டத்தில் பங்கு, செலவு, காலக்கெடு, பொறுப்பு மற்றும் வெளியேறும் விதியை தெளிவாக எழுதுங்கள்.`,C.mint);taCard(doc,'பணம்','வருமானம், கட்டாய செலவு, கடன் மற்றும் விருப்ப செலவை தனித்தனியாக மூன்று மாதங்கள் கண்காணிக்கவும். ஜோதிடம் கவனப் பகுதியைக் காட்டும்; உண்மையான எண்களே நிதி நிலையை காட்டும்.');taCard(doc,'முடிவு விதி','எதிர்பார்க்கும் பலன், அதிகபட்ச இழப்பு, ஆதாரம், மாற்று வழி மற்றும் மறுபரிசீலனை தேதியை எழுதுங்கள். தேவையான இடத்தில் தகுதியான நிபுணரிடம் ஆலோசனை பெறுங்கள்.',C.pale);

  taPage(doc,'காதல், திருமணம் மற்றும் குடும்பம்','உறவுகளின் முடிவு ஒரு பெயர்ச்சியால் மட்டும் தீர்மானிக்கப்படாது.');
  taCard(doc,'திருமணம் மற்றும் கூட்டாண்மை',`ராகுவின் ${rh[0]} மீதான தீவிரமும் கேதுவின் ${kh[0]} மீதான விலகலும் உறவில் எப்படி வெளிப்படுகிறது என்பதை கவனியுங்கள். தேவையை நேராகச் சொல்லி, மற்றவர் அனுபவத்தையும் கேளுங்கள்.`,C.mint);taCard(doc,'குடும்பம்','ஜோதிடத்தை வைத்து மற்றவரை குற்றம் சாட்டாதீர்கள். ஒரு நடைமுறை பொறுப்பு, ஒரு எல்லை மற்றும் மீண்டும் பேச வேண்டிய தேதியை ஒப்புக்கொள்ளுங்கள்.');taCard(doc,'முக்கிய நினைவூட்டல்','தீவிர ஈர்ப்பு மட்டும் பொருத்தம் அல்ல. தொடர்ச்சி, மரியாதை, உணர்ச்சி கிடைப்புத் தன்மை மற்றும் பகிர்ந்த மதிப்புகளை நேரம் எடுத்துப் பாருங்கள்.',C.pale);

  taPage(doc,'உடல்நலம் மற்றும் மன அமைதி','ஜோதிடம் நோயை கண்டறியவோ சிகிச்சையளிக்கவோ முடியாது. தொடரும் அறிகுறிகளுக்கு தகுதியான மருத்துவ உதவி தேவை.');
  taCard(doc,'உடல் ஒழுங்கு','தூக்கம், உணவு, உடற்பயிற்சி மற்றும் மருந்தை ஒழுங்காக வைத்துக் கொள்ளுங்கள். ஒவ்வொரு மாற்றத்தையும் ராகு அல்லது கேதுவுடன் மட்டும் இணைக்காதீர்கள்.');taCard(doc,'மன அழுத்தம்','கவலை, மனச்சோர்வு, கட்டாய பழக்கம் அல்லது தனிமை அன்றாட வாழ்க்கையை பாதித்தால் தகுதியான மனநல நிபுணரிடம் பேசுங்கள்.',C.rose);taCard(doc,'ஆன்மிகப் பயிற்சி','பிரார்த்தனை, சுவாச கவனம், தினசரி குறிப்பேடு, அமைதியான நடை அல்லது சேவை போன்ற நிலையான சிறிய பயிற்சியைத் தேர்ந்தெடுக்கவும்.',C.mint);

  taPage(doc,'பயமில்லாத பாரம்பரிய பரிகாரங்கள்','இவை கவனம், பணிவு மற்றும் சேவைக்கான விருப்பப் பயிற்சிகள் மட்டுமே; உறுதியான பலன் தரும் வாக்குறுதி அல்ல.');
  const visit = weeklyTempleVisit(analysis.dasha?.[0]?.name, 'ta');
  taCard(doc, visit.title, `${visit.reason} நீங்கள் வசிக்கும் பகுதிக்கு அருகில் ஒரு கோயிலைத் தேர்ந்தெடுங்கள். தலைப்பைத் தொட்டால் வரைபடத்தில் தேடலாம். திறந்திருக்கும் நேரத்தைச் சரிபார்த்து எளிய தரிசனம் செய்யுங்கள்.`, C.mint, visit.mapUrl);
  taCard(doc, 'விருப்பத் தலப் பயணம்', 'ராகு தலம்: திருநாகேஸ்வரம் நாகநாதசுவாமி கோயில். கேது தலம்: கீழப்பெரும்பள்ளம் நாகநாதசுவாமி கோயில். வசதிப்பட்டால் ஒரு முறை தரிசிக்கலாம்.');
  taCard(doc,'ராகுவுக்கான நடைமுறை','வாக்குறுதியை காப்பாற்றுங்கள், தகவலை பகிர்வதற்கு முன் சரிபாருங்கள், கட்டாய பழக்கத்தை குறையுங்கள், பெரிய முடிவுக்கு முன் இடைவெளி எடுத்துக் கொள்ளுங்கள்.',C.pale);taCard(doc,'கேதுவுக்கான நடைமுறை','தேவையற்ற பொருட்களை அகற்றுங்கள், புறக்கணிக்கப்பட்ட கடமையை முடிக்கவும், அமைதியான தியானம் அல்லது பிரார்த்தனையை தொடருங்கள்.',C.rose);taCard(doc,'தானம்','உங்கள் வசதிக்குள் மட்டுமே தானம் செய்யுங்கள். கடன் உருவாக்கும் பரிகாரம் வேண்டாம்.');

  taPage(doc,'30 நாள் செயல் திட்டம்','இந்த அறிக்கையை சிறிய நடைமுறை முயற்சியாக மாற்றி உண்மையான விளைவுகளை மதிப்பாய்வு செய்யுங்கள்.');
  taCard(doc,'ஒரு ராகு இலக்கு',`${rh[0]} தொடர்பான ஒரு அளவிடக்கூடிய செயலைத் தேர்ந்தெடுத்து முடிவு, காலக்கெடு மற்றும் நிறைவு ஆதாரத்தை எழுதுங்கள்.`,C.mint);taCard(doc,'ஒரு கேது நிலைத்தன்மை',`${kh[0]} தொடர்பாக எளிமைப்படுத்துதல், முடித்தல், ஓய்வு, உரையாடல் அல்லது உதவி பெறுதல் ஆகியவற்றில் ஒன்றை தினசரி நடைமுறையாக்குங்கள்.`);taCard(doc,'ஒரு உறவு நடவடிக்கை','நிலைமை, உங்கள் உணர்வு, உங்கள் தேவை மற்றும் ஒரு குறிப்பிட்ட கோரிக்கையை அமைதியாகப் பகிருங்கள்.');taCard(doc,'ஒரு பண நடவடிக்கை','கடந்த 30 நாள் பரிவர்த்தனைகளை பார்த்து அடுத்த 30 நாளுக்கான ஒரு நடைமுறை விதியை அமைக்கவும்.');

  taPage(doc,'முறை மற்றும் வரம்புகள்','தெளிவான கணக்குமுறை ஒரு தரமான அறிக்கையின் பகுதியாகும்.');
  taCard(doc,'கணக்குமுறை','சமர்ப்பிக்கப்பட்ட பிறந்த விவரங்கள், லஹிரி அயனாம்சம், சந்திர ராசி மற்றும் லக்னத்திலிருந்து முழு ராசி பாவ கணக்கீடு பயன்படுத்தப்பட்டுள்ளது. விளக்கம் Astrovaish மூலம் உருவாக்கப்பட்டது.');taCard(doc,'தரச் சரிபார்ப்பு',`ராகு மற்றும் கேது எதிரெதிராக இருக்க வேண்டும். சந்திரனிலிருந்து பாவங்கள் ${analysis.rahu.moonHouse} மற்றும் ${analysis.ketu.moonHouse}; லக்னத்திலிருந்து ${analysis.rahu.ascendantHouse} மற்றும் ${analysis.ketu.ascendantHouse}.`);taCard(doc,'வரம்புகள்','இந்த அறிக்கை நிகழ்வை உறுதி செய்யாது; செல்வத்தை கணக்கிடாது; நோயை கண்டறியாது; மருத்துவ, சட்ட அல்லது நிதி நிபுணர் ஆலோசனையை மாற்றாது.',C.rose);

  const range=doc.bufferedPageRange();for(let p=range.start;p<range.start+range.count;p++){doc.switchToPage(p);if(p===0)continue;doc.moveTo(46,760).lineTo(549,760).strokeColor(C.line).stroke();doc.fillColor(C.muted).font('Tamil').fontSize(7.5).text('ASTROVAISH · தனிப்பட்ட ராகு கேது வழிகாட்டி',46,771);doc.text(`${p+1} / ${range.count}`,490,771,{width:50,align:'right'});}
  doc.end();return done;
}

export async function buildRahuKetuPdf({name,birth,analysis,language='en'}){
  if(language==='ta')return buildTamilRahuKetuPdf({name,birth,analysis});
  const doc=new PDFDocument({size:'A4',margin:46,bufferPages:true,autoFirstPage:false,info:{Title:`${name} - Rahu Ketu Transit Report`,Author:'Astrovaish'}});
  const chunks=[];doc.on('data',c=>chunks.push(c));const done=new Promise((resolve,reject)=>{doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);});
  const rh=houseText(analysis.rahu.house),kh=houseText(analysis.ketu.house),axis=axisText(analysis.rahu.house,analysis.ketu.house);

  doc.addPage().rect(0,0,595.28,841.89).fill(C.white);doc.roundedRect(25,25,545,792,14).strokeColor(C.gold).stroke();
  doc.fillColor(C.gold).font('Helvetica-Bold').fontSize(12).text('ASTROVAISH',46,52,{characterSpacing:3});
  doc.fillColor(C.ink).font('Times-Bold').fontSize(39).text('Rahu–Ketu',46,142);doc.fillColor(C.gold).font('Times-Italic').fontSize(28).text('Personal Transit Guide',46,194);
  doc.image(GANESHA,304,82,{fit:[225,350]});doc.fillColor(C.ink).font('Helvetica-Bold').fontSize(18).text(name,46,312,{width:245});
  doc.fillColor(C.muted).font('Helvetica').fontSize(10).text(`${birth.day}/${birth.month}/${birth.year} · ${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')} · ${clean(birth.place)}`,46,345,{width:245,lineGap:4});
  doc.roundedRect(46,662,503,78,8).fill(C.mint);doc.fillColor(C.teal).font('Helvetica-Bold').fontSize(11).text(analysis.cycle?.selected?`${reportDate(analysis.cycle.selected.start).toUpperCase()} – ${reportDate(analysis.cycle.selected.end).toUpperCase()}`:`CALCULATED FOR ${analysis.asOf}`,62,680,{width:465});doc.fillColor(C.ink).font('Helvetica').fontSize(9).text('Verified Vedic calculations · original plain-language interpretation by Astrovaish',62,710,{width:465});
  doc.fillColor(C.muted).font('Helvetica').fontSize(8).text('Astrology is interpretive. Use this guide for reflection, never as medical, legal or financial advice.',46,766,{width:500});

  page(doc,'Start here: your report in one minute','This report follows the complete Rahu–Ketu sign cycle, not only the position on the day you downloaded it. The birth Moon is the primary Vedic reference; the Ascendant adds practical context.');
  card(doc,analysis.cycle?.useUpcoming?'Why this report looks ahead':'The cycle covered',analysis.cycle?.useUpcoming?`The current cycle ends on ${reportDate(analysis.cycle.current.end)}. Because that transition is close, the main reading covers the next full cycle from ${reportDate(analysis.cycle.selected.start)} to ${reportDate(analysis.cycle.selected.end)}.`:`This full cycle runs from ${reportDate(analysis.cycle?.selected?.start)} to ${reportDate(analysis.cycle?.selected?.end)}.`,C.mint);
  card(doc,'The headline',`Your Rahu–Ketu axis for this cycle is about ${axis}`,C.mint);
  card(doc,`Rahu · House ${clean(analysis.rahu.house)} from Moon`,`${rh.gain} Risk: ${rh.risk} Best response: ${rh.action}`,C.pale);
  card(doc,`Ketu · House ${clean(analysis.ketu.house)} from Moon`,`${kh.name} is the area to simplify and observe without avoidance. Best response: ${kh.action}`,C.rose);
  card(doc,'How to use this report','Begin with the cycle headline, then use the stage dates to see when the emphasis changes. Read opportunity and caution together; a transit suggests themes and timing, not a guaranteed event.');

  if(analysis.cycle?.selected){
    page(doc,'The complete transit period','Cycle boundaries are calculated from verified sidereal position anchors. This is the period the interpretation covers.');
    factRow(doc,'Cycle begins',reportDate(analysis.cycle.selected.start));factRow(doc,'Cycle ends',reportDate(analysis.cycle.selected.end));factRow(doc,'Rahu sign',analysis.rahu.sign);factRow(doc,'Ketu sign',analysis.ketu.sign);factRow(doc,'From birth Moon',`Rahu House ${analysis.rahu.moonHouse} · Ketu House ${analysis.ketu.moonHouse}`);factRow(doc,'From Ascendant',`Rahu House ${analysis.rahu.ascendantHouse} · Ketu House ${analysis.ketu.ascendantHouse}`);factRow(doc,'Calculation method','Verified sidereal anchors with locally calculated boundaries');
    card(doc,'What changes at the boundary',`Until ${reportDate(analysis.cycle.current.end)}, Rahu remains in ${analysis.cycle.current.rahu.sign} and Ketu in ${analysis.cycle.current.ketu.sign}. From the boundary onward, the ${analysis.rahu.sign}–${analysis.ketu.sign} axis becomes the main background influence.`,C.pale);

    page(doc,'Your Nakshatra timeline','The sign cycle contains distinct stages. Each stage changes the style of the same house-axis story.');
    for(const stage of analysis.cycle.selected.stages||[]){const rf=nakshatraFocus(stage.rahu.nakshatra),kf=nakshatraFocus(stage.ketu.nakshatra);card(doc,`${reportDate(stage.start)} – ${reportDate(stage.end)}`,`Rahu in ${stage.rahu.nakshatra} intensifies ${rf[0]} within ${rh.name.toLowerCase()}; watch for ${rf[1]}. Ketu in ${stage.ketu.nakshatra} asks you to simplify ${kf[0]} within ${kh.name.toLowerCase()}; do not let detachment become ${kf[1]}.`,C.pale);}

    page(doc,'Dasha overlay','Transit describes the weather; Dasha shows which natal themes have the stronger personal timing. The overlap below is calculated for the start of this cycle.');
    if(analysis.dasha?.length)analysis.dasha.forEach((period,index)=>card(doc,['Mahadasha','Antardasha','Pratyantardasha'][index]||`Level ${index+1}`,`${period.name} · ${reportDate(period.start)} to ${reportDate(period.end)}`,index===0?C.mint:C.pale));
    else card(doc,'Dasha unavailable','The calculation service did not return an active Dasha period for the selected cycle date. The report does not invent one.',C.rose);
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
  const visit = weeklyTempleVisit(analysis.dasha?.[0]?.name);
  card(doc, visit.title, `${visit.reason} Choose one temple near where you live. Select the heading to search Maps, check the temple's opening hours, and plan a simple darshan.`, C.mint, visit.mapUrl);
  card(doc, 'Optional pilgrimage in Tamil Nadu', 'For Rahu, visit Naganathaswamy Temple in Thirunageswaram. For Ketu, visit Naganathaswamy Temple in Keezhaperumpallam. A one-time visit is an option if travel suits you.');
  card(doc,'For Rahu','Keep promises, verify information before sharing, reduce compulsive habits, serve excluded people and pause before high-stakes decisions.',C.pale);card(doc,'For Ketu','Simplify clutter, care for animals responsibly, practise quiet prayer or meditation, complete neglected duties and release resentment without abandoning boundaries.',C.rose);card(doc,'Giving','Donate only within your means and preferably to transparent organisations or people you can help directly. A remedy should never create debt.');

  page(doc,'Your 30-day action plan','Turn the report into a small experiment and review actual results after thirty days.');
  card(doc,'One Rahu goal',`Choose one measurable step connected with ${rh.name.toLowerCase()}. Define the result, deadline and evidence of completion.`,C.mint);card(doc,'One Ketu stabiliser',`Choose one repeatable practice connected with ${kh.name.toLowerCase()}: simplify, complete, rest, communicate or seek appropriate help.`);card(doc,'One relationship action','Have one calm conversation: describe the situation, your feeling, your need and one specific request.');card(doc,'One money action','Review thirty days of transactions and choose one realistic rule for the next thirty.');card(doc,'Review','Write what improved, what repeated, what evidence contradicted the report and what you will change next.');

  page(doc,'Method, limits and quality checks','Transparency is part of a premium report. This page explains what was calculated and what was not claimed.');
  card(doc,'Source and method',`Positions use the submitted birth data and Lahiri ayanamsa. Astrovaish counted whole-sign houses from both the birth Moon and Ascendant and generated this original explanation from those facts.`);card(doc,'Consistency check',`Rahu and Ketu must be opposite. Their Moon houses here are ${clean(analysis.rahu.moonHouse)} and ${clean(analysis.ketu.moonHouse)}; their Ascendant houses are ${clean(analysis.rahu.ascendantHouse)} and ${clean(analysis.ketu.ascendantHouse)}. The report refuses to invent a missing placement.`);card(doc,'Nakshatra and pada','The zodiac is divided into 27 Nakshatras and each into four padas. Astrovaish derives these deterministically from verified sidereal longitude.');card(doc,'Limits','This report does not guarantee events, calculate personal wealth, diagnose health, replace professional advice or claim one transit overrides the complete horoscope.');

  const range=doc.bufferedPageRange();
  for(const [index,header] of (doc._astroHeaders||[]).entries()){doc.switchToPage(index+1);chartHeader(doc,header.title,header.intro);}
  for(let p=range.start;p<range.start+range.count;p++){doc.switchToPage(p);if(p===0)continue;doc.moveTo(46,760).lineTo(549,760).strokeColor(C.line).stroke();doc.fillColor(C.muted).font('Helvetica').fontSize(8).text('ASTROVAISH · PERSONAL RAHU–KETU GUIDE',46,771);doc.text(`${p+1} / ${range.count}`,490,771,{width:50,align:'right'});}
  doc.end();return done;
}
