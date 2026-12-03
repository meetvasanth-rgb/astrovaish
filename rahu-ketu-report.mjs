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
const SIGN_LORDS = ['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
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
    businessLord:birthHouseLord(natalPlanets,ascendantSign,10), incomeLord:birthHouseLord(natalPlanets,ascendantSign,2),
    spouseLord:birthHouseLord(natalPlanets,ascendantSign,7), childrenLord:birthHouseLord(natalPlanets,ascendantSign,5),
    templeAssessment:assessTempleChart(natalPlanets)
  };
}

function birthHouseLord(natalPlanets, ascendantSign, house) {
  const ascendant = SIGNS.findIndex(sign => sign.toLowerCase() === ascendantSign?.toLowerCase());
  if (ascendant < 0) return null;
  const planet = SIGN_LORDS[(ascendant + house - 1) % 12];
  const placement = findPlanet(natalPlanets,planet);
  const lordHouse = houseFromSigns(placement?.sign,ascendantSign);
  return lordHouse ? { planet, house:lordHouse } : null;
}

// Order the direct houses first. The two nodes have distinct readings for each topic.
const BUSINESS_GUIDANCE = {
  10:[
    ['More visibility or responsibility can help you test a new offer. Start with one paid project and check what it takes to deliver.', 'புதிய பொறுப்போ அறிமுகமோ கிடைத்தால், ஒரு சேவையைச் சிறிய அளவில் சோதிக்கலாம். முதலில் ஒரு கட்டணத் திட்டத்தை முடித்து, அதை வழங்க எவ்வளவு நேரமும் செலவும் ஆகிறது என்று பாருங்கள்.'],
    ['A role or offer that once mattered may feel less worthwhile. Review which services clients use before changing direction.', 'முன்பு முக்கியமாகத் தோன்றிய வேலையோ சேவையோ இப்போது அதே ஈர்ப்பைத் தராமல் போகலாம். திசையை மாற்றும் முன் எந்தச் சேவையை வாடிக்கையாளர்கள் பயன்படுத்துகிறார்கள் என்று பாருங்கள்.']
  ],
  7:[
    ['Client and partnership opportunities deserve attention. Test one written agreement with a clear scope and payment date.', 'வாடிக்கையாளர்கள் அல்லது கூட்டாளிகள் மூலம் வாய்ப்புகள் வரலாம். பணியும் கட்டணத் தேதியும் தெளிவாக உள்ள ஒரு ஒப்பந்தத்திலிருந்து தொடங்குங்கள்.'],
    ['Some partnerships may no longer fit. Review roles and delivery records before renewing or ending an agreement.', 'சில கூட்டாண்மைகள் இனி பொருத்தமாக இல்லாமல் போகலாம். ஒப்பந்தத்தைப் புதுப்பிக்கும் முன் பொறுப்புகளையும் செய்த வேலைகளையும் பாருங்கள்.']
  ],
  3:[
    ['Give sales conversations and new skills more attention. Test one outreach channel and track how many enquiries turn into paid work.', 'விற்பனை உரையாடல்களுக்கும் புதிய திறன்களுக்கும் நேரம் கொடுங்கள். ஒரே தொடர்பு முறையைச் சோதித்து, எத்தனை விசாரணைகள் கட்டண வேலையாகின்றன என்று பாருங்கள்.'],
    ['Reduce outreach that takes time without bringing useful enquiries. Keep the channel where people actually respond.', 'பயனுள்ள விசாரணை வராமல் நேரம் எடுக்கும் தொடர்பு முறையைக் குறையுங்கள். மக்கள் பதிலளிக்கும் முறையைத் தொடருங்கள்.']
  ],
  6:[
    ['Demand may reward better service and organisation. Track which jobs take longer than expected before accepting more work.', 'சேவையையும் வேலை ஒழுங்கையும் மேம்படுத்த வாய்ப்பு இருக்கலாம். மேலும் வேலை ஏற்கும் முன் எந்தப் பணி எதிர்பார்த்ததைவிட நீள்கிறது என்று பாருங்கள்.'],
    ['Simplify a recurring task that drains time. Check delivery quality after the change before cutting further.', 'அடிக்கடி நேரத்தை எடுத்துக்கொள்ளும் ஒரு வேலையை எளிமைப்படுத்துங்கள். மேலும் மாற்றம் செய்யும் முன் சேவையின் தரத்தைப் பாருங்கள்.']
  ],
  5:[
    ['This reading favours experimenting with an idea. Ask a few people to try a small version and see if anyone is willing to pay for it.', 'புதிய யோசனையைச் சோதித்துப் பார்க்கலாம். சிலருக்கு ஒரு சிறிய வடிவத்தைக் காட்டி, அதற்குப் பணம் கொடுக்கத் தயாராக இருக்கிறார்களா என்று பாருங்கள்.'],
    ['An idea or product may lose its appeal. Keep the pieces that people still use and stop spending time on the rest.', 'ஒரு யோசனையோ தயாரிப்போ முன்பிருந்த ஈர்ப்பை இழக்கலாம். மக்கள் தொடர்ந்து பயன்படுத்தும் பகுதிகளில் மட்டும் நேரத்தைச் செலவிடுங்கள்.']
  ],
  11:[
    ['Referrals and networks may bring leads. Track which introductions become paying customers before paying for a larger campaign.', 'தெரிந்தவர்கள் மூலம் புதிய வாடிக்கையாளர்கள் கிடைக்கலாம். பெரிய விளம்பரச் செலவுக்கு முன் எந்த அறிமுகம் கட்டண வேலையாகிறது என்று பாருங்கள்.'],
    ['Review which referral sources and group projects produce real work. Pause commitments whose benefit you cannot see.', 'எந்த அறிமுகங்களும் கூட்டுத் திட்டங்களும் உண்மையில் வேலை தருகின்றன என்று பாருங்கள். பயன் தெரியாத பொறுப்புகளை மீண்டும் ஏற்கும் முன் சிந்தியுங்கள்.']
  ]
};
const FINANCE_GUIDANCE = {
  2:[
    ['Income and spending deserve more attention. Compare money actually received with regular bills and set a spending limit you can track.', 'வருமானத்தையும் செலவையும் கவனியுங்கள். கைக்கு வந்த பணத்தையும் வழக்கமான செலவுகளையும் ஒப்பிட்டு, கண்காணிக்கக்கூடிய செலவு வரம்பை வைத்துக்கொள்ளுங்கள்.'],
    ['Review what leaves your own account each month. Start by cutting or renegotiating one recurring expense that adds little value.', 'ஒவ்வொரு மாதமும் உங்கள் கணக்கிலிருந்து எவ்வளவு செல்கிறது என்று பாருங்கள். பயன் குறைந்த ஒரு தொடர் செலவை முதலில் குறைக்க முயலுங்கள்.']
  ],
  8:[
    ['Shared money and obligations need clarity. List who owes what and check payment dates before agreeing to a new joint expense.', 'கூட்டுப் பணத்திலும் கடமைகளிலும் தெளிவு தேவை. புதிய கூட்டுச் செலவை ஏற்கும் முன் யார் எவ்வளவு கொடுக்க வேண்டும், எப்போது கொடுக்க வேண்டும் என்று எழுதுங்கள்.'],
    ['Revisit any shared arrangement you no longer understand or use. Verify balances and get agreement before changing how bills are paid.', 'புரியாமலோ பயன்படாமலோ இருக்கும் கூட்டுப் பண ஏற்பாட்டைப் பாருங்கள். செலுத்தும் முறையை மாற்றும் முன் நிலுவையையும் மற்றவரின் ஒப்புதலையும் உறுதிசெய்யுங்கள்.']
  ],
  11:[
    ['More leads or orders can look like more income. Keep a separate record of invoices, overdue payments and money collected.', 'விசாரணைகளோ ஆர்டர்களோ அதிகரித்தாலும், பணம் கைக்கு வந்ததா என்று பாருங்கள். அனுப்பிய பில்கள், நிலுவை, வசூலான தொகை ஆகியவற்றைத் தனித்தனியாக எழுதுங்கள்.'],
    ['Recheck which customers or projects actually bring in money. Follow up on unpaid invoices before counting them as available cash.', 'எந்த வாடிக்கையாளர்கள் அல்லது திட்டங்களிலிருந்து உண்மையில் பணம் வருகிறது என்று மீண்டும் பாருங்கள். நிலுவைப் பில்கள் வசூலாகும் வரை அந்தப் பணத்தைச் செலவுக்குக் கணக்கில் கொள்ளாதீர்கள்.']
  ],
  12:[
    ['Expenses or overhead may take more attention. Review recurring charges and leave room in your plan for irregular bills.', 'மறைமுகச் செலவுகளுக்கும் வழக்கமான கட்டணங்களுக்கும் கவனம் தேவை. தொடர் செலவுகளைப் பார்த்து, அவ்வப்போது வரும் செலவுக்கும் இடம் வைத்துக்கொள்ளுங்கள்.'],
    ['Simplify quiet drains on your budget. Review subscriptions, unused services and small charges that repeat.', 'கணக்கில் தெரியாமல் சேரும் செலவுகளைக் குறையுங்கள். சந்தாக்கள், பயன்படுத்தாத சேவைகள், திரும்பத் திரும்ப வரும் சிறிய கட்டணங்களைப் பாருங்கள்.']
  ]
};

const SPOUSE_GUIDANCE = {
  7: [
    ['If you are in a relationship, give unresolved expectations a proper conversation. Ask what each of you wants to change before making a joint commitment.', 'துணை இருந்தால், பேசாமல் விட்ட எதிர்பார்ப்புகளைப் பற்றி நேரம் ஒதுக்கிப் பேசுங்கள். சேர்ந்து முடிவு எடுக்கும் முன், இருவரும் என்ன மாற்றத்தை விரும்புகிறீர்கள் என்று கேளுங்கள்.'],
    ['If conversations have grown shorter, choose one unresolved topic and ask how your partner sees it. Agree on when you will return to it.', 'துணையுடன் பேச்சு குறைந்திருந்தால், முடிவுக்கு வராத ஒரு விஷயத்தைத் தேர்ந்தெடுத்து அவருடைய பார்வையைக் கேளுங்கள். மீண்டும் எப்போது பேசலாம் என்று முடிவு செய்யுங்கள்.']
  ],
  4: [
    ['If changes at home start taking over the relationship, pick one shared responsibility and agree on how to handle it together.', 'வீட்டில் நடக்கும் மாற்றங்களே துணையுடனான பேச்சை ஆக்கிரமித்தால், இருவருக்கும் பொதுவான ஒரு பொறுப்பைத் தேர்ந்தெடுத்து அதை எப்படிப் பகிர்வது என்று பேசுங்கள்.'],
    ['If work crowds out time together, protect one evening or meal each week. If chores are a source of friction, agree on one task to share differently.', 'வேலையால் துணையுடன் செலவிடும் நேரம் குறைந்தால், வாரத்தில் ஓர் இரவையோ ஒரு வேளை உணவையோ சேர்ந்து கழியுங்கள். வீட்டு வேலை உரசலை ஏற்படுத்தினால், ஒரு பொறுப்பை வேறு விதமாகப் பகிர்ந்து பாருங்கள்.']
  ],
  8: [
    ['If shared money or obligations are causing tension, review one bill or commitment together and agree on what each person can take on.', 'கூட்டுச் செலவோ பொறுப்போ மனக்கசப்பை ஏற்படுத்தினால், ஒரு பில்லையோ வாக்குறுதியையோ சேர்ந்து பார்த்து யார் எதை ஏற்க முடியும் என்று பேசுங்கள்.'],
    ['If either of you has been avoiding a conversation about trust or shared expenses, set aside time to hear both views and settle one practical point.', 'நம்பிக்கை அல்லது கூட்டுச் செலவு பற்றிய பேச்சைத் தள்ளிப் போட்டிருந்தால், இருவரின் கருத்தையும் கேட்டு ஒரு நடைமுறை விஷயத்தில் முடிவெடுக்க நேரம் வையுங்கள்.']
  ]
};
const CHILDREN_GUIDANCE = {
  5: [
    ['If you have children, follow their curiosity about a subject or hobby. Let them try one activity they choose and ask what they enjoyed before planning the next step.', 'குழந்தைகள் இருந்தால், அவர்களுக்கு எந்தப் படிப்பிலோ பொழுதுபோக்கிலோ ஆர்வம் இருக்கிறது என்று கேளுங்கள். அவர்கள் விரும்பும் ஒன்றை முயன்று பார்க்க விடுங்கள். அடுத்த முடிவுக்கு முன் என்ன பிடித்தது என்று கேளுங்கள்.'],
    ['If a class or hobby has lost its appeal, ask whether the child wants to change the pace, change the activity, or take a break.', 'ஒரு வகுப்பிலோ பொழுதுபோக்கிலோ ஆர்வம் குறைந்திருந்தால், வேகத்தைக் குறைக்கலாமா, வேறு ஒன்றை முயலலாமா, சிறிது ஓய்வு வேண்டுமா என்று குழந்தையிடமே கேளுங்கள்.']
  ],
  4: [
    ['If a new school or home routine affects your children, explain the change ahead of time and let them choose one routine they can keep.', 'பள்ளியிலோ வீட்டிலோ வரும் மாற்றம் குழந்தைகளைப் பாதித்தால், முன்கூட்டியே விளக்குங்கள். வழக்கம்போல் தொடர விரும்பும் ஒன்றை அவர்களே தேர்ந்தெடுக்கட்டும்.'],
    ['If household routines feel unsettled, keep one predictable time for homework help, conversation, or a meal together.', 'வீட்டு ஒழுங்கு மாறியிருந்தால், பாட உதவி, உரையாடல் அல்லது சேர்ந்து சாப்பிடுவதற்கு ஒரு நிலையான நேரம் வையுங்கள்.']
  ]
};

function topicSignal(analysis, guidance, directHouse) {
  const signals = [
    {node:0,axis:0,house:analysis.rahu.ascendantHouse}, {node:1,axis:0,house:analysis.ketu.ascendantHouse},
    {node:0,axis:1,house:analysis.rahu.moonHouse}, {node:1,axis:1,house:analysis.ketu.moonHouse}
  ];
  const supportsTopic = ({house}) => Object.hasOwn(guidance,house);
  return signals.find(row => row.house === directHouse && supportsTopic(row)) || signals.find(supportsTopic);
}

function topicReading(analysis, language) {
  const tamil = language === 'ta';
  const pick = pair => pair[tamil ? 1 : 0];
  const formatHouse = house => tamil ? `${house}-ஆம் பாவம்` : `house ${house}`;
  return (guidance, lord, lordLabel, fallback, directHouse) => {
    const signal = topicSignal(analysis,guidance,directHouse);
    const message = signal ? pick(guidance[signal.house][signal.node]) : pick(fallback);
    const why = [];
    if (signal) {
      const node = pick(signal.node === 0 ? ['Rahu','ராகு'] : ['Ketu','கேது']);
      const axis = pick(signal.axis === 0 ? ['Ascendant','லக்னத்திலிருந்து'] : ['birth Moon','சந்திர ராசியிலிருந்து']);
      why.push(tamil ? `பெயர்ச்சியில் ${node}, ${axis} ${formatHouse(signal.house)}.` : `Transit ${node} is in ${formatHouse(signal.house)} from your ${axis}.`);
    }
    if (lord) why.push(tamil ? `பிறப்பு ஜாதகத்தில் ${pick(lordLabel)} ${taPlanet(lord.planet)} ${formatHouse(lord.house)}.`
      : `In your birth chart, ${pick(lordLabel)} ${lord.planet} is in ${formatHouse(lord.house)}.`);
    return { message, basis:why.join(' ') };
  };
}

export function businessFinanceReading(analysis, language='en') {
  const tamil = language === 'ta';
  const pick = pair => pair[tamil ? 1 : 0];
  const reading = topicReading(analysis, language);
  const format = ({ message, basis }) => [message, basis].filter(Boolean).join('\n\n');
  const business = format(reading(BUSINESS_GUIDANCE,analysis.businessLord,['your career lord','தொழில் பாவத்தின் அதிபதி'],[
    'This transit gives a limited direct business signal. Compare actual enquiries and delivery costs before expanding.',
    'இந்தப் பெயர்ச்சியில் தொழிலுக்கான நேரடிக் குறிப்பு குறைவு. விரிவாக்கம் செய்யும் முன் வாடிக்கையாளர் விசாரணைகளையும் வேலைச் செலவையும் ஒப்பிடுங்கள்.'
  ]));
  const finance = format(reading(FINANCE_GUIDANCE,analysis.incomeLord,['your personal-resources lord','பணப் பாவத்தின் அதிபதி'],[
    'This transit gives a limited direct money signal. Compare receipts, regular bills and reserves before taking on a new expense.',
    'இந்தப் பெயர்ச்சியில் பணத்துக்கான நேரடிக் குறிப்பு குறைவு. புதிய செலவை ஏற்கும் முன் கைக்கு வரும் பணம், மாதச் செலவு, சேமிப்பு ஆகியவற்றை ஒப்பிடுங்கள்.'
  ]));
  const cycle = analysis.cycle?.selected;
  const minor = analysis.dasha?.[1];
  // Compare calendar dates so a midnight boundary in India stays on the correct date.
  const boundary = String(minor?.end ?? '').slice(0,10);
  const date = tamil ? taDate(boundary) : reportDate(boundary);
  const timing = cycle?.start && cycle?.end && /^\d{4}-\d{2}-\d{2}$/.test(boundary) && cycle.start < boundary && boundary < cycle.end
    ? tamil ? `${taPlanet(minor.name)} அந்தர்தசை ${date} அன்று முடிகிறது. அந்த நாளை ஒரு கணக்குப் பார்வைக்குப் பயன்படுத்தலாம். எத்தனை வாடிக்கையாளர்கள் பணம் கொடுத்தார்கள், எவ்வளவு வசூலானது, செலவு என்ன என்று ஒப்பிடுங்கள்.`
      : `${minor.name} Antardasha ends on ${date}. Use this as a review point for paying customers, collections and delivery costs.`
    : pick(['Choose a review date and compare paying customers, collections and costs.','கணக்கைப் பார்க்க ஒரு நாளைத் தேர்ந்தெடுங்கள். பணம் கொடுத்த வாடிக்கையாளர்கள், வசூல், செலவு ஆகியவற்றை ஒப்பிடுங்கள்.']);
  return { business, finance, timing };
}

// Each stage action is a practical application of the changed star lord's theme.
// Each row covers business, finances, spouse and children in that order.
const DECISION_STAGE_ACTIONS = {
  Mars: [
    ['Give a small paid trial a deadline and estimate the work before taking on more.', 'ஒரு சிறிய கட்டண முயற்சிக்கு முடிவு தேதி வையுங்கள். மேலும் வேலை ஏற்கும் முன் அதற்கு எவ்வளவு நேரம் தேவை என்று பாருங்கள்.'],
    ['Decide in advance how much you can spend testing a new idea. Record what you actually spend.', 'புதிய யோசனையைச் சோதிக்க எவ்வளவு செலவிடலாம் என்று முன்பே முடிவு செய்யுங்கள். உண்மையில் செலவானதைப் பதிவு செய்யுங்கள்.'],
    ['If a disagreement heats up, give yourselves time to cool down and agree when to resume the conversation.', 'கருத்து வேறுபாடு சூடானால், சற்று இடைவெளி எடுத்துக்கொண்டு எப்போது மீண்டும் பேசலாம் என்று முடிவு செய்யுங்கள்.'],
    ['Let your child try a hands-on activity they choose. Ask what they want to try next after the first session.', 'குழந்தை விரும்பும் ஒரு செயலைத் தானே செய்து பார்க்க விடுங்கள். முதல் முயற்சிக்குப் பிறகு அடுத்து என்ன செய்ய விருப்பம் என்று கேளுங்கள்.']
  ],
  Mercury: [
    ['Put the work, price and delivery date in writing before a trial with a customer or partner.', 'வாடிக்கையாளர் அல்லது கூட்டாளியுடன் சோதனை முயற்சி தொடங்கும் முன், வேலை, கட்டணம், முடிவு தேதி ஆகியவற்றை எழுதி உறுதிசெய்யுங்கள்.'],
    ['Confirm who owes what and when. Follow up on one overdue payment with the agreed terms in writing.', 'யார் எவ்வளவு பணம் எப்போது தர வேண்டும் என்று உறுதிசெய்யுங்கள். நிலுவையில் உள்ள ஒரு தொகைக்கான ஒப்பந்தத்தை எழுத்தில் நினைவுபடுத்துங்கள்.'],
    ['Talk through one shared plan and check that you both understood the same thing about time, money or chores.', 'ஒரு கூட்டுத் திட்டத்தைப் பற்றிப் பேசுங்கள். நேரம், செலவு அல்லது வீட்டு வேலை பற்றி இருவருக்கும் ஒரே புரிதல் இருக்கிறதா என்று கேளுங்கள்.'],
    ['Ask your child to explain something they learned in their own words. Help with the part they find difficult.', 'கற்றதைத் தங்கள் சொற்களில் சொல்லும்படி குழந்தையிடம் கேளுங்கள். அவர்களுக்குக் கடினமாக இருக்கும் பகுதியில் உதவுங்கள்.']
  ],
  Moon: [
    ['Ask existing customers what confused them before adding features or promising a bigger launch.', 'புதிய வசதிகளைச் சேர்ப்பதற்கோ பெரிய அறிமுகத் தேதியை அறிவிப்பதற்கோ முன், இப்போதைய வாடிக்கையாளர்களுக்கு எது குழப்பமாக இருந்தது என்று கேளுங்கள்.'],
    ['Review household expenses alongside business costs. Keep essential bills visible before agreeing to new spending.', 'தொழில் செலவுடன் வீட்டுச் செலவையும் பாருங்கள். புதிய செலவுக்கு ஒப்புக்கொள்ளும் முன் தவிர்க்க முடியாத செலவுகளைப் பட்டியலிடுங்கள்.'],
    ['Ask which household responsibility is most tiring at present and agree how to share it this week.', 'தற்போது வீட்டில் எந்தப் பொறுப்பு அதிகச் சோர்வைத் தருகிறது என்று கேளுங்கள். இந்த வாரம் அதை எப்படிப் பகிரலாம் என்று பேசுங்கள்.'],
    ['Ask what part of the school week feels rushed. Try changing one slot for homework, rest or travel.', 'பள்ளி நாட்களில் எந்த நேரம் அவசரமாக இருக்கிறது என்று கேளுங்கள். வீட்டுப்பாடம், ஓய்வு அல்லது பயண நேரத்தில் ஒரு மாற்றத்தை முயன்று பாருங்கள்.']
  ],
  Saturn: [
    ['Fix a recurring delivery problem before accepting more work. Check whether the next job takes less time.', 'மேலும் வேலை ஏற்கும் முன், வேலையை முடிக்கத் தொடர்ந்து இடையூறு செய்யும் ஒரு சிக்கலைச் சரிசெய்யுங்கள். அடுத்த வேலை விரைவாக முடிகிறதா என்று பாருங்கள்.'],
    ['List recurring costs and delayed payments. Start by following up the oldest amount or reviewing one regular expense.', 'தொடர்ச்சியான செலவுகளையும் தாமதமான வசூலையும் பட்டியலிடுங்கள். பழைய நிலுவை ஒன்றை நினைவுபடுத்துவதிலோ ஒரு வழக்கமான செலவைப் பார்ப்பதிலோ தொடங்குங்கள்.'],
    ['Choose one recurring source of friction, such as chores or appointments, and try a new division of work for two weeks.', 'வீட்டு வேலை அல்லது சந்திப்புக்குச் செல்வது போன்ற அடிக்கடி உரசல் வரும் ஒரு பொறுப்பைத் தேர்ந்தெடுங்கள். இரண்டு வாரங்களுக்கு அதை வேறு விதமாகப் பகிர்ந்து பாருங்கள்.'],
    ['If your child is struggling with a skill, try a short, regular practice with time for breaks and review their progress together.', 'ஒரு திறனைக் கற்கக் குழந்தை சிரமப்பட்டால், இடைவெளியுடன் சிறிது நேரம் தொடர்ந்து பயிற்சி செய்யுங்கள். முன்னேற்றத்தைச் சேர்ந்து பாருங்கள்.']
  ],
  Sun: [
    ['Name who owns each decision on your next project. Agree on how the result will be reviewed.', 'அடுத்த திட்டத்தில் எந்த முடிவை யார் எடுப்பது என்று தெளிவுபடுத்துங்கள். முடிவை எப்படிச் சரிபார்ப்பது என்றும் ஒப்புக்கொள்ளுங்கள்.'],
    ['Before taking on a contract or expense, write down who approves it, when payment is due, and how you can step back.', 'ஒப்பந்தமோ செலவோ ஏற்கும் முன், யார் ஒப்புதல் தருவது, பணம் எப்போது கொடுக்க வேண்டும், எப்படிப் பின்வாங்கலாம் என்று எழுதி வையுங்கள்.'],
    ['For a decision that affects both of you, give each person time to say what matters most before choosing a plan.', 'இருவரையும் பாதிக்கும் முடிவில், திட்டத்தைத் தேர்வு செய்யும் முன் அவரவருக்கு எது முக்கியம் என்று சொல்ல நேரம் கொடுங்கள்.'],
    ['Give your child one responsibility they agree to take on. Explain what you expect and notice their effort.', 'குழந்தை ஏற்க விரும்பும் ஒரு பொறுப்பைக் கொடுங்கள். என்ன எதிர்பார்க்கிறீர்கள் என்று விளக்கி, அவர்களின் முயற்சியைக் கவனியுங்கள்.']
  ],
  Jupiter: [
    ['Review the trial with someone who understands the work. Use actual demand and costs to decide whether to repeat it.', 'அந்த வேலையை அறிந்த ஒருவருடன் சோதனை முயற்சியைப் பாருங்கள். கிடைத்த வாடிக்கையாளர்களையும் செலவையும் வைத்து அதைத் தொடரலாமா என்று முடிவு செய்யுங்கள்.'],
    ['Look back at actual receipts and expenses. Use the totals to set a realistic target for the next quarter.', 'உண்மையில் வந்த வரவும் ஆன செலவும் எவ்வளவு என்று பாருங்கள். அதை வைத்து அடுத்த மூன்று மாதங்களுக்கு நடைமுறைக்கு ஏற்ற இலக்கை வையுங்கள்.'],
    ['Make time to talk through one longer-term goal together. Pick a first step you can both support.', 'நீண்டகால இலக்கு ஒன்றைப் பற்றிச் சேர்ந்து பேச நேரம் வையுங்கள். இருவரும் ஆதரிக்கும் முதல் படியைத் தேர்ந்தெடுங்கள்.'],
    ['If your child is choosing a course or activity, ask a teacher or mentor what trying it first would involve.', 'ஒரு படிப்பையோ செயலையோ குழந்தை தேர்வு செய்தால், அதை முதலில் முயன்று பார்க்க என்ன செய்ய வேண்டும் என்று ஆசிரியரிடமோ வழிகாட்டியிடமோ கேளுங்கள்.']
  ],
  Venus: [
    ['Ask a repeat customer why they returned. Use their answer to refine one offer.', 'மீண்டும் வந்த வாடிக்கையாளரிடம் ஏன் திரும்பி வந்தார் என்று கேளுங்கள். அந்தப் பதிலைக் கொண்டு ஒரு சேவையை மேம்படுத்துங்கள்.'],
    ['Agree on a limit for optional purchases or celebrations before committing to spend.', 'விருப்பச் செலவு அல்லது கொண்டாட்டத்துக்கு ஒப்புக்கொள்ளும் முன், இருவருக்கும் ஏற்ற செலவு வரம்பைப் பேசுங்கள்.'],
    ['Plan a small activity you both enjoy and agree who will arrange it.', 'இருவருக்கும் பிடித்த எளிய செயல் ஒன்றைத் திட்டமிட்டு, அதற்கான ஏற்பாட்டை யார் செய்வது என்று பேசுங்கள்.'],
    ['Make time for a creative activity your child enjoys and let them set the pace.', 'குழந்தைக்குப் பிடித்த படைப்பாற்றல் செயலுக்கு நேரம் வையுங்கள். அவர்களின் வேகத்திலேயே செய்ய விடுங்கள்.']
  ],
  Rahu: [
    ['Verify new leads and test a small delivery before committing resources to a promising proposal.', 'நல்ல வாய்ப்பாகத் தோன்றும் திட்டத்துக்கு நேரமும் பணமும் ஒதுக்கும் முன், தகவல்களைச் சரிபார்த்து ஒரு சிறிய வேலையைச் செய்து பாருங்கள்.'],
    ['If a tempting offer arrives, check the terms and the total cost before you pay.', 'ஈர்க்கும் சலுகை வந்தால், பணம் கொடுக்கும் முன் அதன் நிபந்தனைகளையும் மொத்தச் செலவையும் பாருங்கள்.'],
    ['If a new commitment takes up evenings or weekends, agree together how much time it will take.', 'புதிய பொறுப்பு மாலை அல்லது வார இறுதி நேரத்தை எடுத்தால், அதற்கு எவ்வளவு நேரம் கொடுக்கலாம் என்று துணையுடன் பேசுங்கள்.'],
    ['If a new interest absorbs your child, ask what excites them and agree on time for rest and other commitments.', 'புதிய ஆர்வத்தில் குழந்தை அதிக நேரம் செலவிட்டால், அதில் என்ன பிடித்திருக்கிறது என்று கேளுங்கள். ஓய்வுக்கும் மற்ற பொறுப்புகளுக்கும் நேரம் வையுங்கள்.']
  ],
  Ketu: [
    ['Review a service that takes more time than it earns. Decide whether to simplify it or stop offering it.', 'வருவாயைக் காட்டிலும் அதிக நேரம் எடுக்கும் சேவையைப் பாருங்கள். அதை எளிமைப்படுத்தலாமா அல்லது நிறுத்தலாமா என்று முடிவு செய்யுங்கள்.'],
    ['Review one unused subscription or ongoing payment and decide whether it still serves a purpose.', 'பயன்படுத்தாத சந்தாவையோ தொடரும் கட்டணத்தையோ பார்த்து, அது இன்னும் தேவையா என்று முடிவு செய்யுங்கள்.'],
    ['If either of you has gone quiet about a shared issue, invite a conversation at a time that suits you both.', 'பொதுவான ஒரு விஷயத்தில் ஒருவர் பேசாமல் இருந்தால், இருவருக்கும் வசதியான நேரத்தில் பேச அழையுங்கள்.'],
    ['Check which obligation your child would like to drop or simplify, and agree what can actually change.', 'எந்தப் பொறுப்பைக் குறைக்கவோ விடவோ குழந்தை விரும்புகிறது என்று கேளுங்கள். உண்மையில் எதை மாற்றலாம் என்று சேர்ந்து முடிவு செய்யுங்கள்.']
  ]
};

export function decisionReadings(analysis, language='en') {
  const locale = language === 'ta' ? 1 : 0;
  const date = locale ? taDate : reportDate;
  const reading = topicReading(analysis, language);
  const work = businessFinanceReading(analysis, language);
  const spouse = reading(SPOUSE_GUIDANCE,analysis.spouseLord,['your partnership lord','திருமண பாவத்தின் அதிபதி'],[
    'If you are in a relationship, start with one concrete concern you can work on together. The nodes give limited direct partnership evidence for this cycle.',
    'துணை இருந்தால், இருவரும் சேர்ந்து கவனிக்கக்கூடிய ஒரு விஷயத்திலிருந்து தொடங்குங்கள். இந்தப் பெயர்ச்சியில் திருமணம் பற்றிய நேரடிக் குறிப்பு குறைவு.'
  ],7);
  const children = reading(CHILDREN_GUIDANCE,analysis.childrenLord,['your children and learning lord','குழந்தைகள் மற்றும் கற்றலுக்கான பாவத்தின் அதிபதி'],[
    'If you have children, give them time to explain what they want from school or activities before proposing a change. The nodes give limited direct evidence about children this cycle.',
    'குழந்தைகள் இருந்தால், படிப்பிலோ மற்ற செயல்களிலோ என்ன விரும்புகிறார்கள் என்று சொல்ல நேரம் கொடுங்கள். இந்தப் பெயர்ச்சியில் குழந்தைகள் பற்றிய நேரடிக் குறிப்பு குறைவு.'
  ],5);
  const sections = [
    { title:['Should I stay in my job or build a business?','வேலையைத் தொடரலாமா, தொழில் தொடங்கலாமா?'],
      answer:[locale
        ? 'வேலையில் இருந்தால், வருமானத்தைத் தக்கவைத்துக்கொண்டே புதிய யோசனையைச் சிறிய அளவில் சோதியுங்கள். ஏற்கெனவே தொழில் செய்தால், தொடர்ந்து பணம் கொடுக்கும் வாடிக்கையாளர்கள் இருப்பது தெரிந்த பிறகு விரிவாக்கத்தைப் பாருங்கள்.'
        : 'If you have a job, keep that income while you test the business on a small scale. If you already run a business, look for repeat paying customers before expanding.',work.business].join('\n\n') },
    { title:['Where could money feel tight?','பண நெருக்கடி எங்கே வரலாம்?'], answer:[work.finance,work.timing].join('\n\n') },
    { title:['What should I pay attention to with my spouse?','துணையுடனான உறவில் எதைக் கவனிக்கலாம்?'], answer:[spouse.message,spouse.basis].filter(Boolean).join('\n\n') },
    { title:['How can I support my children?','குழந்தைகளுக்கு எப்படி ஆதரவாக இருக்கலாம்?'], answer:[children.message,children.basis].filter(Boolean).join('\n\n') }
  ];
  const stages = analysis.cycle?.selected?.stages ?? [];
  const signals = [
    topicSignal(analysis,BUSINESS_GUIDANCE),topicSignal(analysis,FINANCE_GUIDANCE),
    topicSignal(analysis,SPOUSE_GUIDANCE,7),topicSignal(analysis,CHILDREN_GUIDANCE,5)
  ];
  return sections.map(({ title, answer }, topic) => {
    const preferredNode = signals[topic]?.node ?? 0;
    let previous = [];
    const windows = stages.flatMap(({ start, end, rahu, ketu }) => {
      const lords = [rahu, ketu].map(node => nakshatraLord(node?.nakshatra));
      const changed = [preferredNode, 1-preferredNode].find(i => lords[i] && lords[i] !== previous[i]);
      previous = lords;
      if (changed === undefined || !start || !end || start >= end) return [];
      return [{ date:`${date(start)} - ${date(end)}`, action:DECISION_STAGE_ACTIONS[lords[changed]][topic][locale] }];
    });
    return { title:title[locale], answer, windows };
  });
}

function englishContentPage(doc){
  doc.addPage().rect(0,0,595.28,841.89).fill(C.white);
  doc.fillColor(C.gold).font('Helvetica-Bold').fontSize(9).text('ASTROVAISH · RAHU–KETU TRANSIT',46,40,{characterSpacing:1.1});
  doc.moveTo(46,59).lineTo(549,59).strokeColor(C.line).stroke();
  doc.y=78;doc._englishContentStarted=true;
}
const CHART_SIZE = 240;

function page(doc,title,intro='',sectionBodyHeight=126){
  if(!doc._englishContentStarted)englishContentPage(doc);else doc.y+=14;
  doc.font('Times-Bold').fontSize(23);
  const titleHeight=doc.heightOfString(title,{width:503});
  doc.font('Helvetica').fontSize(10);
  const introHeight=intro?doc.heightOfString(intro,{width:503,lineGap:4}):0;
  if(doc.y+titleHeight+introHeight+sectionBodyHeight+30>735)englishContentPage(doc);
  doc.fillColor(C.ink).font('Times-Bold').fontSize(23).text(title,46,doc.y,{width:503});
  doc.moveTo(46,doc.y+4).lineTo(549,doc.y+4).strokeColor(C.gold).stroke();
  doc.y+=14;
  if(intro){doc.fillColor(C.muted).font('Helvetica').fontSize(10).text(intro,46,doc.y,{width:503,lineGap:4});doc.y+=9;}
}
function measureCard(doc,title,text,language){
  const tamil=language==='ta';
  const bodyFont=tamil?'Tamil':'Helvetica';
  const titleFont=tamil?'TamilBold':'Helvetica-Bold';
  const bodySize=tamil?9.5:10;
  const titleSize=tamil?11:12;
  doc.font(titleFont).fontSize(titleSize);
  const titleHeight=doc.heightOfString(title,{width:465});
  doc.font(bodyFont).fontSize(bodySize);
  const height=doc.heightOfString(text,{width:465,lineGap:4})+titleHeight+32;
  return {bodyFont,titleFont,bodySize,titleSize,titleHeight,height};
}
function card(doc,title,text,tone=C.pale,link=null,language='en'){
  const {bodyFont,titleFont,bodySize,titleSize,titleHeight,height:h}=measureCard(doc,title,text,language);
  if(doc.y+h>735)(language==='ta'?taContentPage:englishContentPage)(doc);
  const y=doc.y;
  doc.roundedRect(46,y,503,h,8).fillAndStroke(tone,C.line);
  doc.fillColor(C.teal).font(titleFont).fontSize(titleSize).text(title,62,y+11,{width:465,link,underline:Boolean(link)});
  doc.fillColor(C.ink).font(bodyFont).fontSize(bodySize).text(text,62,y+titleHeight+19,{width:465,lineGap:4});
  doc.y=y+h+8;
}
function factRow(doc,label,value){
  doc.font('Helvetica').fontSize(10);
  const height=Math.max(32,doc.heightOfString(clean(value),{width:310})+12);
  if(doc.y+height>735)englishContentPage(doc);
  const y=doc.y;
  doc.fillColor(C.muted).font('Helvetica-Bold').fontSize(9).text(label.toUpperCase(),54,y,{width:175});
  doc.fillColor(C.ink).font('Helvetica').fontSize(10).text(clean(value),230,y,{width:310});
  doc.moveTo(52,y+height-8).lineTo(540,y+height-8).strokeColor(C.line).stroke();doc.y=y+height;
}
function writeDecisionReadings(doc,analysis,language='en'){
  const tamil=language==='ta';
  const writePage=tamil?taPage:page;
  const newPage=tamil?taContentPage:englishContentPage;
  const bodyFont=tamil?'Tamil':'Helvetica';
  const dateFont=tamil?'TamilBold':'Helvetica-Bold';
  const sections=decisionReadings(analysis,language);
  const first=sections[0];
  const firstCard=measureCard(doc,`1. ${first.title}`,first.answer,language);
  writePage(doc,tamil?'உங்கள் கேள்விகளுக்கு நேரடி பதில்கள்':'Your questions, answered',
    tamil?'கீழே உள்ள தேதிகள் எந்த விஷயத்தைக் கவனிக்கலாம் என்று காட்டுகின்றன. ஒரு நிகழ்வு நடக்கும் என்று அவை உறுதி தருவதில்லை.'
      :'These dates suggest when to pay attention to each issue. Read them as review points for real decisions.',firstCard.height);
  for(const [index,{title,answer,windows}] of sections.entries()){
    card(doc,`${index+1}. ${title}`,answer,index%2?C.pale:C.mint,null,language);
    for(const {date,action} of windows){
      doc.font(dateFont).fontSize(9);
      const dateHeight=doc.heightOfString(date,{width:154});
      doc.font(bodyFont).fontSize(tamil?9.25:9.5);
      const height=Math.max(dateHeight,doc.heightOfString(action,{width:320,lineGap:3}))+12;
      if(doc.y+height>735){
        newPage(doc);
        doc.fillColor(C.teal).font(dateFont).fontSize(10).text(`${index+1}. ${title}`,56,doc.y,{width:480});
        doc.y+=10;
      }
      const y=doc.y;
      doc.fillColor(C.teal).font(dateFont).fontSize(9).text(date,56,y,{width:154});
      doc.fillColor(C.ink).font(bodyFont).fontSize(tamil?9.25:9.5).text(action,224,y,{width:320,lineGap:3});
      doc.moveTo(56,y+height-6).lineTo(544,y+height-6).strokeColor(C.line).stroke();
      doc.y=y+height+3;
    }
    doc.y+=10;
  }
}
function chart(doc,placements,subtitle,x,y){
  const size=CHART_SIZE/4;
  const cells=[['Pisces',0,0],['Aries',1,0],['Taurus',2,0],['Gemini',3,0],['Aquarius',0,1],['Cancer',3,1],['Capricorn',0,2],['Leo',3,2],['Sagittarius',0,3],['Scorpio',1,3],['Libra',2,3],['Virgo',3,3]];
  const occupants=new Map();
  for(const item of placements){if(!item.sign)continue;const list=occupants.get(item.sign)||[];list.push(item.label);occupants.set(item.sign,list);}
  for(const [sign,col,row] of cells){const cx=x+col*size,cy=y+row*size;doc.rect(cx,cy,size,size).fillAndStroke(C.white,C.gold);doc.fillColor(C.muted).font('Helvetica-Bold').fontSize(7).text(sign.toUpperCase(),cx+4,cy+6,{width:size-8});doc.fillColor(C.teal).font('Helvetica-Bold').fontSize(8).text((occupants.get(sign)||[]).join('\n'),cx+4,cy+21,{width:size-8,align:'center',lineGap:2});}
  doc.rect(x+size,y+size,size*2,size*2).fillAndStroke(C.pale,C.gold);
  doc.fillColor(C.ink).font('Times-Bold').fontSize(15).text(subtitle,x+size+5,y+size+48,{width:size*2-10,align:'center'});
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
function taPage(doc,title,intro='',sectionBodyHeight=135){
  if(!doc._taContentStarted)taContentPage(doc);else doc.y+=14;
  let y=doc.y;
  doc.font('TamilBold').fontSize(20);const titleHeight=doc.heightOfString(title,{width:503,lineGap:4});
  doc.font('Tamil').fontSize(9.5);const introHeight=intro?doc.heightOfString(intro,{width:503,lineGap:5}):0;
  if(y+titleHeight+introHeight+sectionBodyHeight+30>735){taContentPage(doc);y=doc.y;}
  doc.fillColor(C.ink).font('TamilBold').fontSize(20).text(title,46,y,{width:503,lineGap:4});
  doc.y=y+titleHeight+7;doc.moveTo(46,doc.y).lineTo(549,doc.y).strokeColor(C.gold).stroke();doc.y+=10;
  if(intro){doc.fillColor(C.muted).font('Tamil').fontSize(9.5).text(intro,46,doc.y,{width:503,lineGap:5});doc.y+=introHeight+6;}
}
function taCard(doc,title,text,tone=C.pale,link=null){
  card(doc,title,text,tone,link,'ta');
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

  writeDecisionReadings(doc,analysis,'ta');

  taPage(doc,'இந்தக் காலத்தில் நீங்கள் கவனிக்க வேண்டியது',period
    ? `${taDate(period.start)} முதல் ${taDate(period.end)} வரை. இவை ஜோதிடத்தின் அடிப்படையில் சொல்லப்படும் சாத்தியங்கள்.`
    : 'இவை ஜோதிடத்தின் அடிப்படையில் சொல்லப்படும் சாத்தியங்கள்.');
  taCard(doc,`ராகு: ${rh[0]}`,`${rh[1]} ${rh[2]}`,C.mint);
  taCard(doc,`கேது: ${kh[0]}`,analysis.ketu.house === 11
    ? kh[2]
    : `இந்தப் பகுதியில் பழைய ஏற்பாடுகளை மாற்ற வேண்டும் என்று தோன்றலாம். ${kh[2]}`,C.rose);

  function writeChartDetails(){

  taPage(doc,'பிறந்த விவரங்கள்','முக்கிய விளக்கம் சந்திர ராசியிலிருந்து கணக்கிட்ட பாவங்களைப் பயன்படுத்துகிறது. லக்னக் கணக்கும் கீழே உள்ளது.');
  taFact(doc,'பெயர்',name);taFact(doc,'பிறந்த தேதி',`${birth.day}/${birth.month}/${birth.year}`);taFact(doc,'பிறந்த நேரம்',`${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')}`);taFact(doc,'பிறந்த இடம்',birth.place);taFact(doc,'லக்னம்',taSign(analysis.ascendantSign));taFact(doc,'சந்திர ராசி',taSign(analysis.moonSign));taFact(doc,'ஜென்ம நட்சத்திரம்',`${taStar(analysis.birthNakshatra)}${analysis.birthPada?` · பாதம் ${analysis.birthPada}`:''}`);taFact(doc,'அயனாம்சம்','லஹிரி / சித்ர பக்ஷம்');

  taPage(doc,'பெயர்ச்சிக் கணக்கு','இந்தப் பகுதியில் ஜோதிடக் கணக்குகளின் விவரங்கள் உள்ளன.');
  taFact(doc,'தொடக்க நாள்',taDate(period?.start));taFact(doc,'முடிவு நாள்',taDate(period?.end));taFact(doc,'ராகு ராசி',taSign(analysis.rahu.sign));taFact(doc,'கேது ராசி',taSign(analysis.ketu.sign));taFact(doc,'சந்திரனிலிருந்து',`ராகு ${analysis.rahu.moonHouse}ஆம் பாவம் · கேது ${analysis.ketu.moonHouse}ஆம் பாவம்`);taFact(doc,'லக்னத்திலிருந்து',`ராகு ${analysis.rahu.ascendantHouse}ஆம் பாவம் · கேது ${analysis.ketu.ascendantHouse}ஆம் பாவம்`);

  taPage(doc,'ஜென்ம ராகு - கேது','ஜென்ம நிலை நீண்டகால பழக்கம் மற்றும் வளர்ச்சி பாதையை காட்டுகிறது.');
  taCard(doc,'ஜென்ம ராகு',`ராகு ${taSign(analysis.natalRahu.sign)} ராசியில், ${taStar(analysis.natalRahu.nakshatra)} நட்சத்திரத்தில் உள்ளது. சந்திரனிலிருந்து ${analysis.natalRahu.moonHouse}ஆம் பாவம்; லக்னத்திலிருந்து ${analysis.natalRahu.ascendantHouse}ஆம் பாவம்.`,C.pale);
  taCard(doc,'ஜென்ம கேது',`கேது ${taSign(analysis.natalKetu.sign)} ராசியில், ${taStar(analysis.natalKetu.nakshatra)} நட்சத்திரத்தில் உள்ளது. சந்திரனிலிருந்து ${analysis.natalKetu.moonHouse}ஆம் பாவம்; லக்னத்திலிருந்து ${analysis.natalKetu.ascendantHouse}ஆம் பாவம்.`,C.rose);
  taCard(doc,'நீண்டகால பாடம்','ராகு புதிய அனுபவத்தை பெரிதாக்கும் இடத்தையும் கேது இயல்பாக வந்தாலும் சில நேரங்களில் விலகலாக மாறும் இடத்தையும் காட்டுகிறது. இரண்டையும் நல்லது அல்லது கெட்டது என்று மட்டும் பார்க்க வேண்டாம்.');

  if(period?.stages?.length)taPage(doc,'நட்சத்திரக் கணக்கு','',35);
  for(const stage of period?.stages||[])taFact(doc,taDate(stage.start),`ராகு: ${taStar(stage.rahu.nakshatra)}. கேது: ${taStar(stage.ketu.nakshatra)}.`);

  taPage(doc,'பெயர்ச்சி தொடங்கும் நாளின் தசைகள்','',35);
  if(analysis.dasha?.length)analysis.dasha.forEach((item,index)=>taFact(doc,['மகாதசை','அந்தர்தசை','பிரத்யந்தர்தசை'][index]||`தசை நிலை ${index+1}`,`${taPlanet(item.name)} · ${taDate(item.start)} முதல் ${taDate(item.end)} வரை`));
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

  writeDecisionReadings(doc,analysis);

  page(doc,'The main themes of this transit','This report follows the complete Rahu–Ketu sign cycle, not only the position on the day you downloaded it. The birth Moon is the primary Vedic reference; the Ascendant adds practical context.');
  card(doc,analysis.cycle?.useUpcoming?'Why this report looks ahead':'The cycle covered',analysis.cycle?.useUpcoming?`The current cycle ends on ${reportDate(analysis.cycle.current.end)}. Because that transition is close, the main reading covers the next full cycle from ${reportDate(analysis.cycle.selected.start)} to ${reportDate(analysis.cycle.selected.end)}.`:`This full cycle runs from ${reportDate(analysis.cycle?.selected?.start)} to ${reportDate(analysis.cycle?.selected?.end)}.`,C.mint);
  card(doc,'The headline',`Your Rahu–Ketu axis for this cycle is about ${axis}`,C.mint);
  card(doc,`Rahu · House ${clean(analysis.rahu.house)} from Moon`,`${rh.gain} Risk: ${rh.risk} Best response: ${rh.action}`,C.pale);
  card(doc,`Ketu · House ${clean(analysis.ketu.house)} from Moon`,`${kh.name} is the area to simplify and observe without avoidance. Best response: ${kh.action}`,C.rose);


  if(analysis.cycle?.selected){
    page(doc,'The complete transit period','Cycle boundaries are calculated from verified sidereal position anchors. This is the period the interpretation covers.');
    factRow(doc,'Cycle begins',reportDate(analysis.cycle.selected.start));factRow(doc,'Cycle ends',reportDate(analysis.cycle.selected.end));factRow(doc,'Rahu sign',analysis.rahu.sign);factRow(doc,'Ketu sign',analysis.ketu.sign);factRow(doc,'From birth Moon',`Rahu House ${analysis.rahu.moonHouse} · Ketu House ${analysis.ketu.moonHouse}`);factRow(doc,'From Ascendant',`Rahu House ${analysis.rahu.ascendantHouse} · Ketu House ${analysis.ketu.ascendantHouse}`);factRow(doc,'Calculation method','Verified sidereal anchors with locally calculated boundaries');
    card(doc,'What changes at the boundary',`Until ${reportDate(analysis.cycle.current.end)}, Rahu remains in ${analysis.cycle.current.rahu.sign} and Ketu in ${analysis.cycle.current.ketu.sign}. From the boundary onward, the ${analysis.rahu.sign}–${analysis.ketu.sign} axis becomes the main background influence.`,C.pale);

    if(analysis.cycle.selected.stages?.length)page(doc,'Transit calculation by stage');
    for(const stage of analysis.cycle.selected.stages||[])factRow(doc,`${reportDate(stage.start)}`,
      `Rahu: ${clean(stage.rahu?.nakshatra)} · Ketu: ${clean(stage.ketu?.nakshatra)}`);

    page(doc,'Dasha at the start of this transit','These are the personal planetary periods active at the start of the cycle.',40);
    if(analysis.dasha?.length)analysis.dasha.forEach((period,index)=>factRow(doc,['Mahadasha','Antardasha','Pratyantardasha'][index]||`Level ${index+1}`,`${period.name} · ${reportDate(period.start)} to ${reportDate(period.end)}`));
    else factRow(doc,'Active periods','Unavailable for the start of this cycle.');
  }

  page(doc,'Birth details and calculation basis','These are the inputs and reference points used for every interpretation that follows.');
  factRow(doc,'Name',name);factRow(doc,'Birth date',`${birth.day}/${birth.month}/${birth.year}`);factRow(doc,'Birth time',`${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')}`);factRow(doc,'Birth place',birth.place);factRow(doc,'Coordinates',`${birth.lat}, ${birth.lon}`);factRow(doc,'Ascendant',analysis.ascendantSign);factRow(doc,'Moon sign',analysis.moonSign);factRow(doc,'Birth star',`${clean(analysis.birthNakshatra)}${analysis.birthPada?` · Pada ${analysis.birthPada}`:''}`);factRow(doc,'Ayanamsa','Lahiri / Chitra Paksha');factRow(doc,'Provider',analysis.source);factRow(doc,'Transit snapshot',analysis.asOf);

  page(doc,'Birth and transit charts','Both charts show the Ascendant and Moon alongside Rahu and Ketu.',CHART_SIZE+12);
  const chartY=doc.y;
  const chartReferences=[{sign:analysis.ascendantSign,label:'ASC'},{sign:analysis.moonSign,label:'MOON'}];
  chart(doc,[...chartReferences,{sign:analysis.natalRahu.sign,label:'RAHU'},{sign:analysis.natalKetu.sign,label:'KETU'}],'Birth chart',46,chartY);
  chart(doc,[...chartReferences,{sign:analysis.rahu.sign,label:'RAHU'},{sign:analysis.ketu.sign,label:'KETU'}],'Transit chart',309,chartY);
  doc.y=chartY+CHART_SIZE+12;
  card(doc,'Natal Rahu',placementLine('Natal Rahu',analysis.natalRahu),C.pale);
  card(doc,'Natal Ketu',placementLine('Natal Ketu',analysis.natalKetu),C.rose);

  page(doc,'Exact transit positions','Moon-based houses drive the main prediction. Ascendant houses show where the same theme may become visible in practical life.');
  card(doc,'Rahu position',placementLine('Transit Rahu',analysis.rahu),C.pale);
  card(doc,'Ketu position',placementLine('Transit Ketu',analysis.ketu),C.rose);
  card(doc,'Nakshatra filter',`Rahu moves through ${clean(analysis.rahu.nakshatra)}, ruled by ${clean(nakshatraLord(analysis.rahu.nakshatra))}; Ketu moves through ${clean(analysis.ketu.nakshatra)}, ruled by ${clean(nakshatraLord(analysis.ketu.nakshatra))}. Nakshatra adds nuance; the house axis remains the clearest starting point.`);
  if(analysis.rahu.isRetro&&Number.isFinite(Number(analysis.rahu.degree))&&Number(analysis.rahu.degree)<3)card(doc,'Transition watch',`Rahu is within ${Number(analysis.rahu.degree).toFixed(2)}° of the beginning of ${analysis.rahu.sign}. Because the nodes move retrograde, a sign transition may be close. Generate a fresh report after the change; this degree is not an exact transition date.`,C.mint);

  page(doc,'Wellbeing and inner growth','Astrology cannot diagnose or treat illness. Persistent physical or emotional symptoms require qualified care.');
  card(doc,'Body and routine','Keep sleep, meals, movement and medication consistent. Record symptoms and triggers rather than attributing every change to Rahu or Ketu.');card(doc,'Mental load','Rahu can intensify focus and Ketu can reduce engagement. If worry, low mood, compulsion or isolation affects daily life, speak with a qualified professional.');card(doc,'Spiritual practice','Choose a modest practice you can sustain: prayer, breath awareness, journaling, scripture, quiet walking or service. Its value is steadiness, not fear.');card(doc,'Grounding question','What is within my control today, what needs expert help, and what can be released without neglecting responsibility?',C.mint);

  page(doc,'Traditional remedies without fear','These are optional disciplines for attention, humility and service—not guaranteed cures.');
  const visit = weeklyTempleVisit(analysis.templeAssessment);
  const visitTip = visit.mapUrl ? ' Select the heading to find a temple nearby and check its opening hours.' : '';
  card(doc, visit.title, visit.reason + visitTip, C.mint, visit.mapUrl);
  card(doc, 'Optional pilgrimage in Tamil Nadu', 'For Rahu, visit Naganathaswamy Temple in Thirunageswaram. For Ketu, visit Naganathaswamy Temple in Keezhaperumpallam. A one-time visit is an option if travel suits you.');
  card(doc,'For Rahu','Keep promises, verify information before sharing, reduce compulsive habits, serve excluded people and pause before high-stakes decisions.',C.pale);card(doc,'For Ketu','Simplify clutter, care for animals responsibly, practise quiet prayer or meditation, complete neglected duties and release resentment without abandoning boundaries.',C.rose);card(doc,'Giving','Donate only within your means and preferably to transparent organisations or people you can help directly. A remedy should never create debt.');

  page(doc,'Method, limits and quality checks','Transparency is part of a premium report. This page explains what was calculated and what was not claimed.');
  card(doc,'Source and method',`Positions use the submitted birth data and Lahiri ayanamsa. Astrovaish counted whole-sign houses from both the birth Moon and Ascendant and generated this original explanation from those facts.`);card(doc,'Consistency check',`Rahu and Ketu must be opposite. Their Moon houses here are ${clean(analysis.rahu.moonHouse)} and ${clean(analysis.ketu.moonHouse)}; their Ascendant houses are ${clean(analysis.rahu.ascendantHouse)} and ${clean(analysis.ketu.ascendantHouse)}. The report refuses to invent a missing placement.`);card(doc,'Nakshatra and pada','The zodiac is divided into 27 Nakshatras and each into four padas. Astrovaish derives these deterministically from verified sidereal longitude.');card(doc,'Limits','This report does not guarantee events, calculate personal wealth, diagnose health, replace professional advice or claim one transit overrides the complete horoscope.');

  const range=doc.bufferedPageRange();
  for(let p=range.start;p<range.start+range.count;p++){doc.switchToPage(p);if(p===0)continue;doc.moveTo(46,760).lineTo(549,760).strokeColor(C.line).stroke();doc.fillColor(C.muted).font('Helvetica').fontSize(8).text('ASTROVAISH · PERSONAL RAHU–KETU GUIDE',46,771);doc.text(`${p+1} / ${range.count}`,490,771,{width:50,align:'right'});}
  doc.end();return done;
}
