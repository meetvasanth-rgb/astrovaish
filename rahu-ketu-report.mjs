import PDFDocument from 'pdfkit/js/pdfkit.standalone.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { assessTempleChart, weeklyTempleVisit } from './temple-guidance.mjs';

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
    rahu,ketu,cycle,dasha:activeDasha(dasha,cycle?.selected?.start||new Date().toISOString()),
    templeAssessment:assessTempleChart(natalPlanets)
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
  5:['புதிய யோசனைகள், படிப்பு, குழந்தைகள்','நீண்ட நாட்களாக மனதில் வைத்திருந்த ஒரு யோசனையைச் செய்து பார்க்கவோ, விருப்பமான ஒன்றைப் புதிதாகக் கற்றுக்கொள்ளவோ ஆர்வம் கூடலாம்.','குழந்தைகளின் படிப்பு அல்லது பொழுதுபோக்கு பற்றி உங்களுக்கும் அவர்களுக்கும் வேறு விருப்பங்கள் இருக்கலாம். அவர்கள் என்ன விரும்புகிறார்கள் என்று முதலில் கேளுங்கள்.'],
  6:['வேலை, உடல்நலம் மற்றும் சவால்கள்','போட்டி, சேவை மற்றும் கடினப் பிரச்சினைகளை ஒழுங்காக சமாளிக்கலாம்.','அதிக வேலை, மோதல் மற்றும் உடல் சோர்வை தவிர்க்கவும்.'],
  7:['திருமணம் மற்றும் கூட்டாண்மை','தெளிவான ஒப்பந்தங்களுடன் புதிய கூட்டாண்மை வளரலாம்.','பங்கு, பணம் மற்றும் எதிர்பார்ப்புகளை எழுதிப் பதிவு செய்யவும்.'],
  8:['மாற்றம் மற்றும் கூட்டு வளங்கள்','கடன், வரி, கூட்டு பணம் மற்றும் நம்பிக்கையை நேர்மையாக சீரமைக்கவும்.','ரகசியம் அல்லது பயம் முடிவை வழிநடத்தாதபடி கவனிக்கவும்.'],
  9:['நம்பிக்கை, உயர்கல்வி மற்றும் பயணம்','கல்வி, வழிகாட்டுதல் மற்றும் நீண்ட பயணம் பார்வையை விரிவாக்கும்.','ஆதாரம் இல்லாமல் ஒருவரை அல்லது ஒரு கருத்தை முழுமையாக நம்பாதீர்கள்.'],
  10:['தொழில் மற்றும் பொது மதிப்பு','தொழில் வளர்ச்சி மற்றும் புதிய பொறுப்புகளை திட்டமிட்டு ஏற்கலாம்.','புகழை விட தரமான செயலையும் நம்பகத்தன்மையையும் முன்னிலைப்படுத்தவும்.'],
  11:['நண்பர்கள், கூட்டுத் திட்டங்கள், லாபம்','நண்பர்கள் அல்லது முன்பு சேர்ந்து வேலை செய்தவர்கள் மூலம் புதிய வாய்ப்புகள் தெரியலாம். யார் என்ன செய்ய முடியும் என்று ஆரம்பத்திலேயே பேசுங்கள்.','பழக்கத்துக்காக மட்டும் ஒரு குழுவில் தொடர வேண்டிய உணர்வு குறையலாம். ஒரு கூட்டுத் திட்டத்தைத் தொடரும் முன், ஒவ்வொருவரின் பொறுப்பும் செலவும் தெளிவாக உள்ளதா என்று பாருங்கள்.'],
  12:['ஓய்வு, செலவு மற்றும் விடுவித்தல்','ஆராய்ச்சி, வெளிநாட்டு தொடர்பு மற்றும் ஆன்மிகப் பயிற்சிக்கு ஆழம் கிடைக்கும்.','தூக்கம், தனிமை மற்றும் மறைமுகச் செலவுகளை கவனிக்கவும்.']
};
const TA_MONTHS=['ஜனவரி','பிப்ரவரி','மார்ச்','ஏப்ரல்','மே','ஜூன்','ஜூலை','ஆகஸ்ட்','செப்டம்பர்','அக்டோபர்','நவம்பர்','டிசம்பர்'];
const TA_LIFE_EXAMPLES = {
  1: ['தனியாக ஒரு வேலை தொடங்க விரும்பினால், உங்களால் முடிக்கக்கூடிய பகுதியை முதலில் எடுத்துக்கொள்ளுங்கள். மற்றவர் உதவி தேவைப்படும் இடத்தில் பொறுப்பை முன்கூட்டியே பேசுங்கள்.', 'நீங்கள் தனியாக நேரம் செலவிட விரும்பினால், அதைத் துணையிடம் நேராகச் சொல்லுங்கள். இருவரும் சேர்ந்து செய்ய விரும்பும் ஒன்றுக்கும் நேரம் ஒதுக்குங்கள்.'],
  2: ['வீட்டுச் செலவுக்கான பணமும் கூட்டாகச் செலவிடும் பணமும் எவ்வளவு என்று தனித்தனியாக எழுதுங்கள். இரண்டுக்கும் ஒரே கணக்கைப் பயன்படுத்தினால், யார் எதைச் செலுத்துவது என்று பேசுங்கள்.', 'பணம் அல்லது குடும்பப் பொறுப்பு பற்றிய பேச்சு சங்கடமாக இருந்தால், ஒரு குறிப்பிட்ட செலவிலிருந்து தொடங்குங்கள். அதை யார் ஏற்க முடியும் என்று இருவரும் பேசலாம்.'],
  3: ['புதிய படிப்பு அல்லது பயிற்சியைத் தேர்ந்தெடுக்கும்போது, அடுத்த மாதமே வேலையில் பயன்படுத்தக்கூடிய ஒரு திறனுக்கு முன்னுரிமை கொடுங்கள்.', 'பயணம், படிப்பு அல்லது குடும்பப் பொறுப்பு காரணமாக நேரம் மாறினால், அடுத்த வாரத் திட்டத்தைத் துணையுடன் முன்கூட்டியே பேசுங்கள்.'],
  4: ['புதிய வேலைப் பொறுப்பு வந்தால், அது வீட்டுக்குக் கொடுக்கும் நேரத்தை எவ்வளவு மாற்றும் என்று முன்பே கணக்கிடுங்கள். தினமும் செய்ய முடியாத வேலையை ஆரம்பத்திலேயே ஒப்புக்கொள்ளாதீர்கள்.', 'வீட்டில் யார் என்ன செய்கிறார்கள் என்ற பேச்சு மீண்டும் மீண்டும் வந்தால், இந்த வாரம் மாற்றக்கூடிய ஒரு பொறுப்பை மட்டும் தேர்ந்தெடுத்துப் பகிருங்கள்.'],
  5: ['புதிய தயாரிப்பு அல்லது கூட்டுத் திட்டம் மனதில் இருந்தால், முதலில் சிலரிடம் காட்டிப் பாருங்கள். அவர்கள் உண்மையில் பயன்படுத்துகிறார்களா என்று தெரிந்த பிறகு நேரத்தையும் செலவையும் அதிகரிப்பதைப் பற்றி முடிவு செய்யுங்கள்.', 'சேர்ந்து ஏதாவது திட்டமிடுவது உரையாடலுக்கு ஒரு நல்ல தொடக்கமாக இருக்கலாம். உதாரணமாக, ஒரு வெளியூர் பயணம் அல்லது குழந்தைகளுடன் செய்யும் ஒரு செயலைத் தேர்ந்தெடுத்து, வேலையையும் செலவையும் இருவரும் பகிர்ந்து கொள்ளுங்கள்.'],
  6: ['அவசர வேலைகள் அன்றாடப் பணியைத் தள்ளிப்போட்டால், ஒரு வாரத்துக்கு எந்த வேலைகள் மீண்டும் மீண்டும் இடையூறு செய்கின்றன என்று குறித்துக் கொள்ளுங்கள். அவற்றில் ஒன்றை முதலில் சரி செய்யுங்கள்.', 'வேலைச் சோர்வு வீட்டுப் பேச்சையும் பாதித்தால், சற்று ஓய்வெடுத்த பிறகு பேசுவதற்கு ஒரு நேரம் வையுங்கள். உதவி தேவைப்படும் வேலையைத் தெளிவாகச் சொல்லுங்கள்.']
};
const TA_STAGE_TIPS = {
  Sun: 'இந்த நேரத்தில் ஒரு முக்கிய பொறுப்பை ஏற்றால், அதை முடிக்க வேண்டிய தேதியைத் தெளிவுபடுத்துங்கள்.',
  Moon: 'வீட்டுப் பொறுப்புகளுக்கும் ஓய்வுக்கும் நேரம் வைத்த பிறகு புதிய திட்டங்களைச் சேருங்கள்.',
  Mars: 'ஒரு யோசனையில் உடனே இறங்கத் தோன்றலாம். ஒரு வாரத்தில் செய்து பார்க்கக்கூடிய சிறிய முயற்சியிலிருந்து தொடங்குங்கள்.',
  Mercury: 'பேச்சுவார்த்தைக்குப் பிறகு யார் என்ன செய்ய வேண்டும் என்று ஒரு குறுஞ்செய்தியில் உறுதிசெய்யுங்கள்.',
  Jupiter: 'முக்கிய முடிவுக்கு முன் அந்த வேலையில் அனுபவமுள்ள ஒருவரிடம் ஒரு குறிப்பிட்ட கேள்வியைக் கேளுங்கள்.',
  Venus: 'குடும்பம் அல்லது நண்பர்களுடன் திட்டமிடும்போது, இருவருக்கும் வசதியான செலவை முன்கூட்டியே பேசுங்கள்.',
  Saturn: 'ஏற்கெனவே தொடங்கிய வேலையில் தொடர்ந்து இடையூறு செய்யும் ஒரு சிக்கலை முதலில் முடித்து வையுங்கள்.',
  Rahu: 'புதிதாக வரும் வாய்ப்பை ஏற்கும் முன், அதைப் பற்றிச் சொல்வது உண்மையா என்று தனியாகச் சரிபாருங்கள்.',
  Ketu: 'நேரம் செலவாகியும் பயன் தராத பழக்கத்தைக் கண்டறியுங்கள். மற்றவர்களுக்குக் கொடுத்த வாக்குறுதிகளைப் பேசி முடித்த பிறகு அதிலிருந்து விலகுங்கள்.'
};
export function tamilTransitStageNotes(stages = []){
  let previousLords = [];
  return stages.flatMap(stage => {
    const lords = [stage.rahu, stage.ketu].map(node => nakshatraLord(node?.nakshatra));
    const tips = new Set(lords.flatMap((lord, index) => {
      const tip = TA_STAGE_TIPS[lord];
      return tip && lord !== previousLords[index] ? [tip] : [];
    }));
    previousLords = lords;
    return tips.size ? [{ start:stage.start, end:stage.end, text:[...tips].join(' ') }] : [];
  });
}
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

  const pair = analysis.rahu.house && analysis.ketu.house
    ? TA_LIFE_EXAMPLES[Math.min(analysis.rahu.house, analysis.ketu.house)]
    : null;
  taPage(doc,'இந்தக் காலத்தில் நீங்கள் கவனிக்க வேண்டியது',period
    ? `${taDate(period.start)} முதல் ${taDate(period.end)} வரை. இவை ஜோதிடத்தின் அடிப்படையில் சொல்லப்படும் சாத்தியங்கள்.`
    : 'இவை ஜோதிடத்தின் அடிப்படையில் சொல்லப்படும் சாத்தியங்கள்.');
  taCard(doc,`ராகு: ${rh[0]}`,`${rh[1]} ${rh[2]}`,C.mint);
  taCard(doc,`கேது: ${kh[0]}`,analysis.ketu.house === 11
    ? kh[2]
    : `இந்தப் பகுதியில் பழைய ஏற்பாடுகளை மாற்ற வேண்டும் என்று தோன்றலாம். ${kh[2]}`,C.rose);
  if(pair){
    taPage(doc,'வேலை, பணம் மற்றும் உறவுகள்');
    taCard(doc,'வேலை அல்லது தொழிலில்',pair[0],C.mint);
    taCard(doc,'வீட்டிலும் உறவுகளிலும்',pair[1]);
  }

  const stageNotes = tamilTransitStageNotes(period?.stages);
  if(stageNotes.length){
    taPage(doc,'எந்தக் காலத்தில் எதில் கவனம்?');
    for(const { start, end, text } of stageNotes) taCard(doc, `${taDate(start)} - ${taDate(end)}`, text);
  }

  function writeChartDetails(){

  taPage(doc,'பிறந்த விவரங்கள்','முக்கிய விளக்கம் சந்திர ராசியிலிருந்து கணக்கிட்ட பாவங்களைப் பயன்படுத்துகிறது. லக்னக் கணக்கும் கீழே உள்ளது.');
  taFact(doc,'பெயர்',name);taFact(doc,'பிறந்த தேதி',`${birth.day}/${birth.month}/${birth.year}`);taFact(doc,'பிறந்த நேரம்',`${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')}`);taFact(doc,'பிறந்த இடம்',birth.place);taFact(doc,'லக்னம்',taSign(analysis.ascendantSign));taFact(doc,'சந்திர ராசி',taSign(analysis.moonSign));taFact(doc,'ஜென்ம நட்சத்திரம்',`${taStar(analysis.birthNakshatra)}${analysis.birthPada?` · பாதம் ${analysis.birthPada}`:''}`);taFact(doc,'அயனாம்சம்','லஹிரி / சித்ர பக்ஷம்');

  taPage(doc,'பெயர்ச்சிக் கணக்கு','இந்தப் பகுதியில் ஜோதிடக் கணக்குகளின் விவரங்கள் உள்ளன.');
  taFact(doc,'தொடக்க நாள்',taDate(period?.start));taFact(doc,'முடிவு நாள்',taDate(period?.end));taFact(doc,'ராகு ராசி',taSign(analysis.rahu.sign));taFact(doc,'கேது ராசி',taSign(analysis.ketu.sign));taFact(doc,'சந்திரனிலிருந்து',`ராகு ${analysis.rahu.moonHouse}ஆம் பாவம் · கேது ${analysis.ketu.moonHouse}ஆம் பாவம்`);taFact(doc,'லக்னத்திலிருந்து',`ராகு ${analysis.rahu.ascendantHouse}ஆம் பாவம் · கேது ${analysis.ketu.ascendantHouse}ஆம் பாவம்`);

  taPage(doc,'ஜென்ம ராகு - கேது','ஜென்ம நிலை நீண்டகால பழக்கம் மற்றும் வளர்ச்சி பாதையை காட்டுகிறது.');
  taCard(doc,'ஜென்ம ராகு',`ராகு ${taSign(analysis.natalRahu.sign)} ராசியில், ${taStar(analysis.natalRahu.nakshatra)} நட்சத்திரத்தில் உள்ளது. சந்திரனிலிருந்து ${analysis.natalRahu.moonHouse}ஆம் பாவம்; லக்னத்திலிருந்து ${analysis.natalRahu.ascendantHouse}ஆம் பாவம்.`,C.pale);
  taCard(doc,'ஜென்ம கேது',`கேது ${taSign(analysis.natalKetu.sign)} ராசியில், ${taStar(analysis.natalKetu.nakshatra)} நட்சத்திரத்தில் உள்ளது. சந்திரனிலிருந்து ${analysis.natalKetu.moonHouse}ஆம் பாவம்; லக்னத்திலிருந்து ${analysis.natalKetu.ascendantHouse}ஆம் பாவம்.`,C.rose);
  taCard(doc,'நீண்டகால பாடம்','ராகு புதிய அனுபவத்தை பெரிதாக்கும் இடத்தையும் கேது இயல்பாக வந்தாலும் சில நேரங்களில் விலகலாக மாறும் இடத்தையும் காட்டுகிறது. இரண்டையும் நல்லது அல்லது கெட்டது என்று மட்டும் பார்க்க வேண்டாம்.');

  if(period?.stages?.length)taPage(doc,'நட்சத்திரக் கணக்கு');
  for(const stage of period?.stages||[])taCard(doc,`${taDate(stage.start)} - ${taDate(stage.end)}`,`ராகு: ${taStar(stage.rahu.nakshatra)}. கேது: ${taStar(stage.ketu.nakshatra)}.`);

  taPage(doc,'தசா இணைப்பு','பெயர்ச்சி பொதுவான காலநிலையை காட்டுகிறது; தசா தனிப்பட்ட நேரத்தை வலுப்படுத்துகிறது.');
  if(analysis.dasha?.length)analysis.dasha.forEach((item,index)=>taCard(doc,['மகாதசை','அந்தர்தசை','பிரத்யந்தர்தசை'][index]||`தசை நிலை ${index+1}`,`${taPlanet(item.name)} · ${taDate(item.start)} முதல் ${taDate(item.end)} வரை`,index===0?C.mint:C.pale));
  else taCard(doc,'தசா விவரம் இல்லை','தேர்ந்தெடுக்கப்பட்ட நாளுக்கான செயலில் உள்ள தசா கிடைக்கவில்லை. இல்லாத தகவலை இந்த அறிக்கை உருவாக்காது.',C.rose);
  }

  taPage(doc,'உடல்நலம் மற்றும் மன அமைதி','ஜோதிடம் நோயை கண்டறியவோ சிகிச்சையளிக்கவோ முடியாது. தொடரும் அறிகுறிகளுக்கு தகுதியான மருத்துவ உதவி தேவை.');
  taCard(doc,'உடல் ஒழுங்கு','தூக்கம், உணவு, உடற்பயிற்சி மற்றும் மருந்தை ஒழுங்காக வைத்துக் கொள்ளுங்கள். ஒவ்வொரு மாற்றத்தையும் ராகு அல்லது கேதுவுடன் மட்டும் இணைக்காதீர்கள்.');taCard(doc,'மன அழுத்தம்','கவலை, மனச்சோர்வு, கட்டாய பழக்கம் அல்லது தனிமை அன்றாட வாழ்க்கையை பாதித்தால் தகுதியான மனநல நிபுணரிடம் பேசுங்கள்.',C.rose);taCard(doc,'ஆன்மிகப் பயிற்சி','பிரார்த்தனை, சுவாச கவனம், தினசரி குறிப்பேடு, அமைதியான நடை அல்லது சேவை போன்ற நிலையான சிறிய பயிற்சியைத் தேர்ந்தெடுக்கவும்.',C.mint);

  taPage(doc,'பயமில்லாத பாரம்பரிய பரிகாரங்கள்','இவை கவனம், பணிவு மற்றும் சேவைக்கான விருப்பப் பயிற்சிகள் மட்டுமே; உறுதியான பலன் தரும் வாக்குறுதி அல்ல.');
  const visit = weeklyTempleVisit(analysis.templeAssessment, 'ta');
  const visitTip = visit.mapUrl ? ' தலைப்பைத் தொட்டால் அருகிலுள்ள கோயில்களை வரைபடத்தில் தேடலாம்.' : '';
  taCard(doc, visit.title, visit.reason + visitTip, C.mint, visit.mapUrl);
  taCard(doc, 'விருப்பத் தலப் பயணம்', 'ராகு தலம்: திருநாகேஸ்வரம் நாகநாதசுவாமி கோயில். கேது தலம்: கீழப்பெரும்பள்ளம் நாகநாதசுவாமி கோயில். வசதிப்பட்டால் ஒரு முறை தரிசிக்கலாம்.');
  taCard(doc,'ராகுவுக்கான நடைமுறை','வாக்குறுதியை காப்பாற்றுங்கள், தகவலை பகிர்வதற்கு முன் சரிபாருங்கள், கட்டாய பழக்கத்தை குறையுங்கள், பெரிய முடிவுக்கு முன் இடைவெளி எடுத்துக் கொள்ளுங்கள்.',C.pale);taCard(doc,'கேதுவுக்கான நடைமுறை','தேவையற்ற பொருட்களை அகற்றுங்கள், புறக்கணிக்கப்பட்ட கடமையை முடிக்கவும், அமைதியான தியானம் அல்லது பிரார்த்தனையை தொடருங்கள்.',C.rose);taCard(doc,'தானம்','உங்கள் வசதிக்குள் மட்டுமே தானம் செய்யுங்கள். கடன் உருவாக்கும் பரிகாரம் வேண்டாம்.');

  writeChartDetails();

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
  const visit = weeklyTempleVisit(analysis.templeAssessment);
  const visitTip = visit.mapUrl ? ' Select the heading to find a temple nearby and check its opening hours.' : '';
  card(doc, visit.title, visit.reason + visitTip, C.mint, visit.mapUrl);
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
