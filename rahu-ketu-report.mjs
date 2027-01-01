import {registerReportBodyFonts} from './report-body-fonts.mjs';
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
    birthPlanets: ['Ascendant','Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'].flatMap(name => {
      const sign = findPlanet(natalPlanets,name)?.sign;
      return SIGNS.includes(sign) ? [{name,sign}] : [];
    }),
    natalRahu:nodePlacement(findPlanet(natalPlanets,'Rahu'),ascendantSign,moonSign),
    natalKetu:nodePlacement(findPlanet(natalPlanets,'Ketu'),ascendantSign,moonSign),
    rahu,ketu,cycle,dasha:activeDasha(dasha,cycle?.selected?.start||new Date().toISOString()),
    businessLord:birthHouseLord(natalPlanets,ascendantSign,10), incomeLord:birthHouseLord(natalPlanets,ascendantSign,2),
    propertyLord:birthHouseLord(natalPlanets,ascendantSign,4),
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

const CAREER_GUIDANCE = {
  10:[
    ['Growth during this transit may come through visible work and greater responsibility. Choose work whose results you can show and whose commitments you can keep.', 'இந்தக் காலத்தில் உங்கள் வேலையை அதிகமானவர்கள் கவனிப்பதாலும் புதிய பொறுப்புகள் கிடைப்பதாலும் வளர்ச்சி வரலாம். செய்து முடிக்கக்கூடிய, முடிவைத் தெளிவாகக் காட்டக்கூடிய வேலையைத் தேர்ந்தெடுங்கள்.'],
    ['Some responsibilities or measures of success may matter less to you during this cycle. Review which work still makes good use of your skills before changing direction.', 'சில பொறுப்புகளோ வெற்றியை அளக்கும் பழைய முறைகளோ முன்பிருந்த அளவுக்கு முக்கியமாகத் தோன்றாமல் போகலாம். திசையை மாற்றும் முன் உங்கள் திறன்கள் எந்த வேலையில் நன்றாகப் பயன்படுகின்றன என்று பாருங்கள்.']
  ],
  7:[
    ['Working closely with clients or colleagues could open doors. Clarify what each person will deliver before taking on more.', 'வாடிக்கையாளர்கள் அல்லது சக ஊழியர்களுடன் சேர்ந்து செய்வதால் வாய்ப்புகள் வரலாம். புதிய பொறுப்பை ஏற்கும் முன் யார் என்ன செய்வார் என்று பேசுங்கள்.'],
    ['Review working arrangements that no longer serve you well. Clearer responsibilities may help before you decide to end an arrangement.', 'பயன் குறைந்த வேலை ஏற்பாடுகளைப் பாருங்கள். ஒன்றை முடித்துக்கொள்வதற்கு முன் பொறுப்புகளைத் தெளிவாகப் பிரித்துப் பாருங்கள்.']
  ],
  3:[
    ['One skill you can demonstrate or one conversation that makes your work visible may do more for you than taking on several new commitments at once.', 'ஒரே நேரத்தில் பல பொறுப்புகளை ஏற்காமல், உங்கள் திறனைக் காட்டும் ஒரு வேலையையோ அந்த வேலையைப் பற்றிய ஒரு உரையாடலையோ முன்னிலைப்படுத்துங்கள்.'],
    ['Simplify time-consuming communication. Keep up with the people and tasks where your follow-through makes a difference.', 'அதிக நேரம் எடுக்கும் பேச்சையும் செய்திப் பரிமாற்றத்தையும் எளிமைப்படுத்துங்கள். நீங்கள் தொடர்ந்து கவனிப்பதால் பயன் தரும் பணிகளுக்கும் தொடர்புகளுக்கும் நேரம் கொடுங்கள்.']
  ],
  6:[
    ['This cycle gives weight to solving practical problems consistently. Improving a recurring part of the work can make room for greater responsibility.', 'அன்றாடச் சிக்கல்களைத் தொடர்ந்து சரிசெய்யும் திறனுக்கு இந்தக் காலத்தில் முக்கியத்துவம் இருக்கலாம். அடிக்கடி தடையாக வரும் ஒரு சிக்கலைச் சரிசெய்தால் புதிய பொறுப்புக்கு இடம் கிடைக்கலாம்.'],
    ['Simplify work that consumes more time than it should and check whether the change preserves quality.', 'தேவைக்கு அதிகமாக நேரத்தை எடுத்துக்கொள்ளும் வேலையை எளிமைப்படுத்துங்கள். மாற்றத்துக்குப் பிறகும் தரம் குறையாமல் இருக்கிறதா என்று பாருங்கள்.']
  ],
  5:[
    ['The reading gives room for experimentation. Try one improvement or idea with a small, observable result before relying on it.', 'புதிய யோசனைகளைச் சோதிப்பதற்கு இந்தக் காலத்தில் இடம் இருக்கலாம். ஒரு சிறிய மாற்றத்தை முயன்று அதன் முடிவைப் பார்த்த பிறகு அதைத் தொடருங்கள்.'],
    ['Review a work idea that has lost momentum. Keep what people still use and give yourself room to let go of the rest.', 'முன்பிருந்த வேகத்தை இழந்த ஒரு வேலை யோசனையைப் பாருங்கள். மக்கள் தொடர்ந்து பயன்படுத்தும் பகுதிகளை வைத்துக்கொண்டு மற்றவற்றை விடலாம்.']
  ],
  11:[
    ['Teams and professional contacts may bring opportunities. Watch which introductions lead to real work and sustained support.', 'குழுவிலோ தொழில் தொடர்புகள் மூலமோ வாய்ப்புகள் வரலாம். எந்த அறிமுகம் உண்மையான வேலைக்கும் தொடர்ந்து கிடைக்கும் ஆதரவுக்கும் வழிவகுக்கிறது என்று பாருங்கள்.'],
    ['Review which projects and professional circles produce results. Keep the commitments that earn their place in your week.', 'எந்தத் திட்டங்களும் தொழில் தொடர்புகளும் உண்மையில் பயன் தருகின்றன என்று பாருங்கள். உங்கள் நேரத்துக்கு மதிப்பளிக்கும் பொறுப்புகளைத் தொடருங்கள்.']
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
    ['Expected gains can look like available income. Keep a separate record of money people have promised and money you have actually received.', 'எதிர்பார்க்கும் பணம் கிடைத்துவிட்டதாகக் கணக்கிடுவது எளிது. வருவதாகச் சொன்ன தொகையையும் உண்மையில் கைக்கு வந்த தொகையையும் தனித்தனியாகப் பதிவு செய்யுங்கள்.'],
    ['Check which sources actually bring in money. Expect delays where someone else controls the payment date, and keep unpaid amounts out of your spending plans.', 'எந்த வழியில் உண்மையில் பணம் வருகிறது என்று பாருங்கள். பணம் வரும் நாள் மற்றவர்களின் கையில் இருந்தால் தாமதத்துக்கும் இடம் வையுங்கள். கைக்கு வராத தொகையைச் செலவுக்குக் கணக்கில் கொள்ளாதீர்கள்.']
  ],
  12:[
    ['Expenses or overhead may take more attention. Review recurring charges and leave room in your plan for irregular bills.', 'மறைமுகச் செலவுகளுக்கும் வழக்கமான கட்டணங்களுக்கும் கவனம் தேவை. தொடர் செலவுகளைப் பார்த்து, அவ்வப்போது வரும் செலவுக்கும் இடம் வைத்துக்கொள்ளுங்கள்.'],
    ['Simplify quiet drains on your budget. Review subscriptions, unused services and small charges that repeat.', 'கணக்கில் தெரியாமல் சேரும் செலவுகளைக் குறையுங்கள். சந்தாக்கள், பயன்படுத்தாத சேவைகள், திரும்பத் திரும்ப வரும் சிறிய கட்டணங்களைப் பாருங்கள்.']
  ]
};

const PROPERTY_GUIDANCE = {
  4: [
    ['Your chart brings home, land and transport decisions into focus. A real change in space or travel needs could make buying or replacing something worth exploring. Compare that need with what an upgrade would cost to maintain.',
     'வீடு, நிலம், வாகனம் பற்றிய முடிவுகள் இந்தப் பெயர்ச்சியில் கவனம் பெறலாம். வீட்டில் இடம் போதாமலோ பயணத் தேவை மாறியிருந்தாலோ வாங்குவது அல்லது மாற்றுவது பற்றிப் பார்க்கலாம். அந்தத் தேவையையும் வாங்கிய பிறகு தொடர்ந்து ஆகும் செலவையும் ஒப்பிடுங்கள்.'],
    ['Your chart brings home and transport arrangements into review. A purchase may become a consideration if the current home, land arrangement or vehicle no longer meets a lasting need. Clarifying what you want to keep or change may make the choice easier.',
     'வீடு மற்றும் பயணத்துக்கான இப்போதைய ஏற்பாடுகளை மறுபரிசீலனை செய்யும் காலமாக இருக்கலாம். இருக்கும் வீடோ நில ஏற்பாடோ வாகனமோ உங்கள் நீண்டகாலத் தேவைக்குப் பொருந்தவில்லை என்றால் புதிதாக வாங்கும் எண்ணம் வரலாம். எதைத் தொடர வேண்டும், எதை மாற்ற வேண்டும் என்று தெளிவுபடுத்துவது முடிவை எளிதாக்கலாம்.']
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

function topicSignal(analysis, guidance, directHouses) {
  const signals = [
    {node:0,axis:0,house:analysis.rahu.ascendantHouse}, {node:1,axis:0,house:analysis.ketu.ascendantHouse},
    {node:0,axis:1,house:analysis.rahu.moonHouse}, {node:1,axis:1,house:analysis.ketu.moonHouse}
  ];
  const supportsTopic = ({house}) => Object.hasOwn(guidance,house);
  return signals.find(row => directHouses.includes(row.house) && supportsTopic(row)) || signals.find(supportsTopic);
}

function topicReading(analysis, language) {
  const tamil = language === 'ta';
  const pick = pair => pair[tamil ? 1 : 0];
  const formatHouse = house => tamil ? `${house}-ஆம் பாவம்` : `house ${house}`;
  return (guidance, lord, lordLabel, fallback, primary) => {
    const directHouses = Array.isArray(primary) ? primary : [primary];
    const signal = topicSignal(analysis,guidance,directHouses);
    const message = signal ? pick(guidance[signal.house][signal.node]) : pick(fallback);
    const why = [];
    if (signal) {
      const node = pick(signal.node === 0 ? ['Rahu','ராகு'] : ['Ketu','கேது']);
      const axis = pick(signal.axis === 0 ? ['Ascendant','லக்னத்திலிருந்து'] : ['birth Moon','சந்திர ராசியிலிருந்து']);
      why.push(tamil ? `பெயர்ச்சியில் ${node}, ${axis} ${formatHouse(signal.house)}.` : `Transit ${node} is in ${formatHouse(signal.house)} from your ${axis}.`);
    }
    if (lord) why.push(tamil ? `பிறப்பு ஜாதகத்தில் ${pick(lordLabel)} ${taPlanet(lord.planet)} ${formatHouse(lord.house)}.`
      : `In your birth chart, ${pick(lordLabel)} ${lord.planet} is in ${formatHouse(lord.house)}.`);
    const signalStrength=!signal?'limited':directHouses.includes(signal.house)?'direct':'related';
    return {message,basis:why.join(' '),signalStrength};
  };
}

// These are interpretations of a topic lord's natal house, not generic goals for the topic.
const TOPIC_LENSES = {
  career:{
    6:['The career placement puts weight on keeping work running reliably and fixing problems the team faces repeatedly.',
       'தொழில் பலனில், வேலை தடையின்றி நடைபெறச் செய்வதும் குழு அடிக்கடி சந்திக்கும் சிக்கலைத் தீர்ப்பதும் முக்கியம்.'],
    8:['The career placement puts weight on investigating difficult problems, handling a handover or doing work where important progress is made behind the scenes.',
       'தொழில் பலனில், சிக்கலின் காரணத்தைக் கண்டுபிடிப்பது, ஒருவர் விட்டுச் சென்ற பொறுப்பை ஏற்றுச் சீரமைப்பது அல்லது பின்னணியில் முக்கிய வேலை செய்வது முன்னிலைக்கு வருகிறது.']
  },
  finance:{
    3:['The resources placement highlights income tied to communication or individual effort. Focus on what a conversation, referral or written follow-up actually brings in.',
       'பண விஷயத்தில், பேச்சு, தொடர்பு, சொந்த முயற்சி மூலம் கிடைக்கும் வரவுக்கு முக்கியத்துவம் உள்ளது. ஒரு அறிமுகமோ தொடர்ந்து நினைவூட்டுவதோ உண்மையில் வரவு தருகிறதா என்று பாருங்கள்.'],
    6:['The resources placement points to ordinary work income, regular commitments and outgoings. The main distinction is between steady earnings and the bills or obligations that repeatedly absorb them.',
       'பண விஷயத்தில், வழக்கமான வேலை வருமானமும் அடிக்கடி வரும் செலவுகளும் முக்கியம். தொடர்ந்து கைக்கு வரும் தொகைக்கும் அதிலிருந்து மாதந்தோறும் செலுத்த வேண்டிய தொகைக்கும் என்ன இடைவெளி என்று பாருங்கள்.']
  },
  property:{
    1:['The home and vehicle placement makes how a place or vehicle fits your own daily needs a useful test. This natal factor alone sets no purchase timing.',
       'வீடு அல்லது வாகனம் உங்கள் அன்றாடத் தேவைக்கு எவ்வளவு பொருந்துகிறது என்பது இந்த ஜாதகத்தில் முக்கியம். பிறப்பு ஜாதகத்தின் இந்த ஒரு அம்சத்தை வைத்து வாங்கும் காலத்தைச் சொல்ல முடியாது.'],
    6:['The home and vehicle placement makes recurring upkeep, repairs and travel to work more relevant to a possible purchase.',
       'வீடு அல்லது வாகனம் வாங்கும் எண்ணம் இருந்தால், தொடர்ந்து வரும் பராமரிப்பு, பழுது மற்றும் வேலைக்குச் செல்லும் பயணம் ஆகியவை இந்த ஜாதகத்தில் முக்கியமானவை.']
  },
  spouse:{
    3:['The partnership placement highlights everyday conversations and coordination. A specific request about time or responsibilities is more relevant here than a broad judgment of the relationship.',
       'துணையுடனான உறவில் அன்றாடப் பேச்சுக்கும் ஒருங்கிணைப்புக்கும் முக்கியத்துவம் உள்ளது. உறவைப் பற்றிப் பொதுவாக முடிவு செய்வதைவிட, நேரம் அல்லது பொறுப்பைப் பற்றி ஒரு குறிப்பிட்ட வேண்டுகோளைச் சொல்வது இங்கு பொருத்தம்.'],
    8:['The partnership placement brings shared obligations, privacy and trust into the reading. If a sensitive subject arises, mutual agreement on what to share and when matters.',
       'துணையுடனான உறவில் கூட்டுப் பொறுப்பு, தனியுரிமை, நம்பிக்கை ஆகியவை முக்கியம். பேசத் தயக்கம் உள்ள விஷயம் வந்தால், எதை எப்போது பகிர்வது என்று இருவரும் ஒப்புக்கொள்ளலாம்.']
  },
  children:{
    2:['The children and learning placement emphasizes how family members talk about effort, choices and spending on activities.',
       'குழந்தைகளின் முயற்சி, விருப்பம், வகுப்புக்கான செலவு ஆகியவற்றைப் பற்றி வீட்டில் எப்படிப் பேசுகிறீர்கள் என்பது இந்த ஜாதகத்தில் முக்கியம்.'],
    6:['The children and learning placement points to regular support with routines and manageable practice. Treat this as a natal theme when the transit has no direct children indication.',
       'குழந்தைகளின் அன்றாட ஒழுங்குக்கும் சமாளிக்கக்கூடிய பயிற்சிக்கும் தொடர்ந்து உதவுவது இந்த ஜாதகத்தில் முக்கியம். பெயர்ச்சியில் நேரடிக் குறிப்பு இல்லாவிட்டால், இதைப் பிறப்பு ஜாதகத்தின் ஒரு வழிகாட்டலாக மட்டும் எடுத்துக்கொள்ளலாம்.']
  }
};

const CAREER_PATHS = [
  {
    title:['If you work for a company','நிறுவனத்தில் பணிபுரிபவர்களுக்கு'],
    text:[
      'Look for growth in the work you already do. If you are offered a bigger responsibility, ask what success would look like, what authority comes with it, and when your manager will review the result. Keep examples of work that saved time, improved quality, or helped your team. If you are considering a job change, compare the actual role, pay and workload with what you have now. Use that comparison to decide whether to move.',
      'இப்போது செய்யும் வேலையிலேயே வளர்ச்சிக்கான வாய்ப்பைப் பாருங்கள். பெரிய பொறுப்பு கிடைத்தால், என்ன முடிவை எதிர்பார்க்கிறார்கள், எந்த முடிவுகளை நீங்களே எடுக்கலாம், உங்கள் வேலையை எப்போது மதிப்பிடுவார்கள் என்று கேளுங்கள். நீங்கள் நேரத்தை மிச்சப்படுத்திய, தரத்தை மேம்படுத்திய அல்லது குழுவுக்கு உதவிய வேலைகளைக் குறித்துவையுங்கள். வேலை மாற நினைத்தால், புதிய பதவி, ஊதியம், பணிச்சுமை ஆகியவற்றை இப்போதைய வேலையுடன் ஒப்பிட்டுப் பாருங்கள்.'
    ]
  },
  {
    title:['If you already run a business','ஏற்கெனவே தொழில் நடத்துபவர்களுக்கு'],
    text:[
      'Start by looking at the business you have. Separate repeat orders from one-off work, and check which services still earn a margin after staff time, materials and follow-up. If feedback is good but work regularly arrives late, fix the delivery bottleneck before adding customers or staff. Expansion is worth considering when demand keeps coming back and collections can cover the extra cost.',
      'நடந்துகொண்டிருக்கும் தொழிலின் கணக்கிலிருந்து தொடங்குங்கள். தொடர்ந்து வரும் ஆர்டர்களையும் ஒருமுறை மட்டும் கிடைக்கும் வேலைகளையும் பிரித்துப் பாருங்கள். ஊழியர் நேரம், பொருட்கள், வாடிக்கையாளருக்குப் பிறகு அளிக்கும் உதவி ஆகிய செலவுகளுக்குப் பிறகும் எந்தச் சேவையில் லாபம் மிச்சமாகிறது என்று பாருங்கள். தேவை இருந்தும் வேலை அடிக்கடி தாமதமானால், மேலும் ஆட்களைச் சேர்ப்பதற்கோ புதிய ஆர்டர்களை ஏற்பதற்கோ முன் அந்தத் தடையைச் சரிசெய்யுங்கள். மீண்டும் ஆர்டர்கள் வருவதோடு கூடுதல் செலவுக்கு வசூல் போதுமானதாக இருந்தால் விரிவாக்கத்தைப் பரிசீலிக்கலாம்.'
    ]
  },
  {
    title:['If you are thinking of starting a business','புதிதாகத் தொழில் தொடங்க நினைப்பவர்களுக்கு'],
    text:[
      'Choose one problem and one offer you can deliver to a paying customer. Set the scope, price and spending limit before committing. If you have a job or another steady source of income, keep it while you test demand and check any rules that apply to outside work. Consider a larger commitment when people pay, delivery costs are clear, and customers come back or refer others.',
      'ஒரு குறிப்பிட்ட பிரச்சினையைத் தீர்க்கும் சிறிய சேவையைத் தேர்ந்தெடுங்கள். முதல் கட்டண வேலையை ஏற்கும் முன் என்ன செய்து தருவீர்கள், கட்டணம் என்ன, அதிகபட்சமாக எவ்வளவு செலவிடலாம் என்று முடிவு செய்யுங்கள். நிலையான வருமானம் இருந்தால், தேவையைச் சோதிக்கும் வரை அதைத் தொடருங்கள். நிறுவனத்தில் பணிபுரிந்தால், வெளியே வேலை செய்வதற்கான விதிகளைப் பாருங்கள். வாடிக்கையாளர்கள் பணம் கொடுக்கிறார்கள், செலவு தெளிவாக இருக்கிறது, மீண்டும் வேலை தருகிறார்கள் அல்லது பிறரை அறிமுகப்படுத்துகிறார்கள் என்று தெரிந்த பிறகு பெரிய முதலீட்டைப் பற்றிச் சிந்தியுங்கள்.'
    ]
  }
];

const CAREER_ROLE_LENSES = {
  6:[
    ['Choose an operational problem you can measure, such as repeat errors or slow handovers. Show your manager what changed after you fixed it. For a job change, ask which recurring problem the new role lets you own and how its results will be measured.',
     'அடிக்கடி நடக்கும் தவறுகள் அல்லது பணி ஒப்படைப்பில் வரும் தாமதம் போன்ற, அளவிடக்கூடிய ஒரு சிக்கலைத் தேர்ந்தெடுங்கள். சரிசெய்த பிறகு என்ன மாறியது என்று மேலாளரிடம் காட்டுங்கள். வேலை மாற நினைத்தால், புதிய பதவியில் தொடர்ந்து வரும் எந்தச் சிக்கலை நீங்கள் கவனிப்பீர்கள், அதன் முடிவை எப்படி அளவிடுவார்கள் என்று கேளுங்கள்.'],
    ['Check whether the same delivery problem returns on busy weeks. Improve one process that already supports paying customers before widening the offer.',
     'வேலை அதிகமான வாரங்களில் ஒரே விநியோகச் சிக்கல் திரும்ப வருகிறதா என்று பாருங்கள். புதிய சேவைகளைச் சேர்க்கும் முன் இப்போதைய வாடிக்கையாளர்களுக்குப் பயன்படும் ஒரு நடைமுறையை மேம்படுத்துங்கள்.'],
    ['Test a service people need repeatedly. A trial that they pay for and request again gives clearer evidence than one unusual job that goes well.',
     'மக்களுக்கு அடிக்கடி தேவைப்படும் ஒரு சேவையைச் சோதியுங்கள். ஒரே ஒரு வேலை நன்றாக முடிவதைவிட, அதற்குப் பணம் கொடுத்தவர்கள் மீண்டும் அதே சேவையைக் கேட்பது பயனுள்ள ஆதாரம்.']
  ],
  8:[
    ['Choose a difficult handover or an issue whose cause is still unclear. Document what you uncovered and the risk you reduced. If you are considering an internal move, ask whether the role gives you enough access and authority to solve difficult issues fully.',
     'கடினமான பணி ஒப்படைப்பையோ காரணம் தெரியாத ஒரு சிக்கலையோ எடுத்துக்கொள்ளுங்கள். என்ன கண்டுபிடித்தீர்கள், எந்த ஆபத்தைக் குறைத்தீர்கள் என்று எழுதிவையுங்கள். நிறுவனத்துக்குள் வேறு பதவியைப் பார்க்கிறீர்கள் என்றால், சிக்கலை முழுமையாகத் தீர்க்கப் போதிய தகவலும் அதிகாரமும் கிடைக்குமா என்று கேளுங்கள்.'],
    ['Identify where the business depends on one person, supplier or client. Fix one such dependency before taking on a larger commitment.',
     'தொழில் ஒரே நபர், விநியோகஸ்தர் அல்லது வாடிக்கையாளரை எங்கே அதிகம் சார்ந்திருக்கிறது என்று கண்டறியுங்கள். பெரிய பொறுப்பை ஏற்கும் முன் அந்தச் சார்புகளில் ஒன்றைக் குறையுங்கள்.'],
    ['Test a narrow offer that diagnoses or fixes a problem others have left unresolved. Agree what you will investigate and what you can deliver before promising the full solution.',
     'மற்றவர்கள் தீர்க்காமல் விட்ட ஒரு சிக்கலின் காரணத்தைக் கண்டுபிடிக்கவோ சரிசெய்யவோ உதவும் சிறிய சேவையைச் சோதியுங்கள். முழுத் தீர்வை உறுதியளிக்கும் முன் எதை ஆய்வு செய்வீர்கள், என்ன செய்து தருவீர்கள் என்று பேசுங்கள்.']
  ]
};

const DECISION_PRIORITIES = {
  career:{
    6:['Show that a recurring work problem stays fixed before asking for greater responsibility.',
       'அடிக்கடி வரும் வேலைச் சிக்கலைச் சரிசெய்து, அது மீண்டும் வராமல் இருப்பதைக் காட்டுங்கள். அந்த முடிவைப் பெரிய பொறுப்புக்கான ஆதாரமாகப் பயன்படுத்தலாம்.'],
    8:['Make the result of a difficult investigation or handover visible before asking for a bigger role.',
       'ஒரு கடினமான சிக்கலை ஆராய்ந்ததன் முடிவையோ, குளறுபடியான பணி ஒப்படைப்பைச் சீர்செய்ததையோ தெளிவாகக் காட்டிய பிறகு பெரிய பொறுப்பைப் பற்றிப் பேசுங்கள்.']
  },
  finance:{
    3:['Track the gap between an agreement and the money arriving. If employed, confirm when an unconfirmed payment reaches you. If self-employed, follow up in writing on overdue invoices.',
       'ஒப்புக்கொண்ட பணம் எப்போது கைக்கு வருகிறது என்பதைக் கவனியுங்கள். நிறுவனத்தில் இருந்தால், உறுதியாகாத தொகை எப்போது வரவு வைக்கப்படும் என்று கேளுங்கள். தொழில் நடத்தினால், நிலுவைக் கட்டணத்தை எழுத்தில் நினைவூட்டுங்கள்.'],
    6:['Start with the month you already have. If you earn a salary, identify the regular bill that absorbs the most take-home pay. If you run a business, see how staff time and recurring costs reduce what you keep.',
       'இப்போதைய மாதக் கணக்கிலிருந்து தொடங்குங்கள். சம்பளம் வாங்கினால், கைக்கு வரும் தொகையில் எந்தச் செலவு அதிகமாகப் பிடிக்கிறது என்று பாருங்கள். தொழில் நடத்தினால், ஊழியர் நேரமும் தொடர் செலவுகளும் மிச்சத்தை எவ்வளவு குறைக்கின்றன என்று பாருங்கள்.']
  },
  property:{
    1:['Identify which daily need a purchase solves. For a home or land, test the location against your routine. For a car, check whether your current transport already covers most of your trips.',
       'வீடோ நிலமோ என்றால், அந்த இடம் உங்கள் அன்றாட வழக்கத்திற்குப் பொருந்துகிறதா என்று சோதியுங்கள். கார் என்றால், இப்போதைய போக்குவரத்தில் பூர்த்தியாகாத பயணத் தேவை என்ன என்பதை முதலில் பாருங்கள்.'],
    6:['For a house or land, look at the upkeep or commute problem you want to solve. For a car, compare recurring repair bills and missed trips with what a replacement would improve.',
       'வீடு அல்லது நிலம் என்றால், தொடரும் பராமரிப்புச் சிக்கலையோ சிரமமான பயணத்தையோ முதலில் பாருங்கள். கார் என்றால், அடிக்கடி வரும் பழுதுச் செலவும் தடைப்படும் பயணங்களும் வாகனத்தை மாற்றுவதால் குறையுமா என்று ஒப்பிடுங்கள்.']
  },
  spouse:{
    3:['If you have a partner and work eats into time together, ask for one specific change to your shared schedule.',
       'துணை இருந்தால், வேலை காரணமாகச் சேர்ந்து செலவிடும் நேரம் குறையும் போது, இருவரின் வார அட்டவணையிலும் செய்யக்கூடிய ஒரு குறிப்பிட்ட மாற்றத்தைப் பற்றிப் பேசுங்கள்.'],
    8:['If you have a partner and a shared obligation is unclear, agree privately who will handle it and what you both want kept private.',
       'துணை இருந்தால், ஒரு கூட்டுச் செலவோ பொறுப்போ தெளிவில்லாமல் இருக்கும் போது, யார் எதை ஏற்க வேண்டும், எதை இருவருக்குள் வைத்திருக்க வேண்டும் என்று தனியாக அமர்ந்து பேசுங்கள்.']
  },
  children:{
    2:['If you have children, let them explain what they liked about a new activity before you comment on results or decide how much to spend on it.',
       'குழந்தைகள் இருந்தால், ஒரு புதிய செயலில் அவர்களுக்கு என்ன பிடித்தது என்று முதலில் கேளுங்கள். அதன் பிறகு முயற்சியைப் பற்றிய கருத்தையோ அந்தச் செயலுக்கான செலவையோ பற்றிப் பேசுங்கள்.'],
    6:['If you have children, remove one obstacle from a routine that already causes friction, such as starting homework, before adding another commitment.',
       'குழந்தைகள் இருந்தால், வீட்டுப்பாடம் தொடங்குவது போன்ற அன்றாடச் சிக்கல் ஒன்றில் ஒரு தடையை முதலில் சரிசெய்யுங்கள். அதன் பிறகு புதிய வகுப்போ பொறுப்போ சேர்ப்பதைப் பற்றிச் சிந்திக்கலாம்.']
  }
};
const SIGNAL_LABELS = {
  direct:['Direct transit focus','பெயர்ச்சியில் நேரடியாகக் கவனம் பெறுவது'],
  related:['Related transit theme','பெயர்ச்சியுடன் மறைமுகத் தொடர்பு'],
  limited:['Limited transit indication','பெயர்ச்சியில் நேரடிக் குறிப்பு குறைவு']
};

export function decisionReadings(analysis, language='en', claude=null) {
  const locale = language === 'ta' ? 1 : 0;
  const reading = topicReading(analysis, language);
  const career = reading(CAREER_GUIDANCE,analysis.businessLord,['your career lord','தொழில் பாவத்தின் அதிபதி'],[
    'This transit gives a limited direct career signal. Use the option that fits your current work situation and judge it against what you can observe.',
    'இந்தப் பெயர்ச்சியில் தொழில் வளர்ச்சி பற்றிய நேரடிக் குறிப்பு குறைவு. உங்கள் தற்போதைய வேலைச் சூழலுக்குப் பொருந்தும் வழியை எடுத்துக்கொண்டு, அங்கு உண்மையில் என்ன நடக்கிறது என்பதைப் பாருங்கள்.'
  ],10);
  const finance = reading(FINANCE_GUIDANCE,analysis.incomeLord,['your personal-resources lord','பணப் பாவத்தின் அதிபதி'],[
    'This transit gives a limited direct money signal. Start by comparing the money you receive with regular expenses and reserves.',
    'இந்தப் பெயர்ச்சியில் பணம் பற்றிய நேரடிக் குறிப்பு குறைவு. கைக்கு வரும் பணத்தையும் வழக்கமான செலவுகளையும் சேமிப்பையும் ஒப்பிட்டுத் தொடங்குங்கள்.'
  ],[2,11]);
  const property = reading(PROPERTY_GUIDANCE,analysis.propertyLord,['your home and vehicle lord','வீடு, வாகனத்துக்கான பாவத்தின் அதிபதி'],[
    'The transit gives limited direct indications for a purchase. If you are considering one, start with what a property or vehicle would solve in everyday life.',
    'இந்தப் பெயர்ச்சியில் சொத்து அல்லது வாகனம் வாங்குவதற்கான நேரடிக் குறிப்பு குறைவு. வாங்க நினைத்தால், அது அன்றாட வாழ்வில் எந்தத் தேவையைத் தீர்க்கும் என்று முதலில் பாருங்கள்.'
  ],4);
  const spouse = reading(SPOUSE_GUIDANCE,analysis.spouseLord,['your partnership lord','திருமண பாவத்தின் அதிபதி'],[
    'If you are in a relationship, start with one concrete concern you can work on together. The nodes give limited direct partnership evidence for this cycle.',
    'துணை இருந்தால், இருவரும் சேர்ந்து கவனிக்கக்கூடிய ஒரு விஷயத்திலிருந்து தொடங்குங்கள். இந்தப் பெயர்ச்சியில் திருமணம் பற்றிய நேரடிக் குறிப்பு குறைவு.'
  ],7);
  const children = reading(CHILDREN_GUIDANCE,analysis.childrenLord,['your children and learning lord','குழந்தைகள் மற்றும் கற்றலுக்கான பாவத்தின் அதிபதி'],[
    'If you have children, give them time to explain what they want from school or activities before proposing a change. The nodes give limited direct evidence about children this cycle.',
    'குழந்தைகள் இருந்தால், படிப்பிலோ மற்ற செயல்களிலோ என்ன விரும்புகிறார்கள் என்று சொல்ல நேரம் கொடுங்கள். இந்தப் பெயர்ச்சியில் குழந்தைகள் பற்றிய நேரடிக் குறிப்பு குறைவு.'
  ],5);

  const sections = [
    {
      key:'career', title:['Career and Business Outlook','வேலை மற்றும் தொழில் பலன்கள்'],
      reading:career, lord:analysis.businessLord
    },
    {
      key:'finance', title:['Financial Outlook','நிதிநிலை பலன்கள்'],
      reading:finance, lord:analysis.incomeLord,
      example:[
        'If you earn a salary, build your regular budget around the take-home amount you actually receive. Count a bonus or reimbursement once it reaches you. If you run a business, distinguish sales, money collected, and what remains after costs. In either case, before taking on a new recurring bill, check whether you could cover it in a slower month.',
        'சம்பளம் வாங்கினால், கழிவுகள் போகக் கைக்கு வரும் தொகையை வைத்து மாதச் செலவைத் திட்டமிடுங்கள். போனஸ் அல்லது திரும்பக் கிடைக்க வேண்டிய செலவுத் தொகை கைக்கு வந்த பிறகு கணக்கில் சேருங்கள். தொழில் நடத்தினால், விற்பனை, வசூலான தொகை, செலவுக்குப் பின் மிச்சம் ஆகியவற்றைத் தனித்தனியாகப் பாருங்கள். புதிய மாதச் செலவை ஏற்கும் முன் வரவு குறையும் மாதத்திலும் அதைச் செலுத்த முடியுமா என்று பாருங்கள்.'
      ]
    },
    {
      key:'property', title:['Property and Vehicle Outlook','சொத்து மற்றும் வாகன பலன்கள்'],
      reading:property, lord:analysis.propertyLord,
      example:[
        'For land or a home, think about how you would use it and what you can comfortably carry after recurring costs. For a car, compare what a replacement would solve with the total cost of keeping your current vehicle or using another form of transport. A clear need and a manageable total cost give you a stronger basis for deciding.',
        'நிலமோ வீடோ வாங்க நினைத்தால், அதை எப்படிப் பயன்படுத்துவீர்கள், வாங்கிய பிறகு வரும் தொடர் செலவுகளைச் சமாளிக்க முடியுமா என்று பாருங்கள். கார் வாங்க நினைத்தால், இப்போதைய வாகனத்தை வைத்திருப்பதோ வேறு பயண முறையைப் பயன்படுத்துவதோ எவ்வளவு செலவாகும் என்று ஒப்பிடுங்கள். தெளிவான தேவையும் சமாளிக்கக்கூடிய மொத்தச் செலவும் முடிவெடுக்க உதவும்.'
      ]
    },
    {
      key:'spouse', title:['Marriage and Partnership Outlook','துணையுடனான உறவு பலன்கள்'],
      reading:spouse, lord:analysis.spouseLord,
      example:[
        'If a shared concern keeps returning, try one conversation about a recent example. You could say, “This week felt rushed. Which one thing could we plan differently together?” If you agree on a change, try it for a couple of weeks and then ask whether it helped both of you. If this already works for you, protect that routine when other commitments increase.',
        'ஒரே விஷயம் மீண்டும் மீண்டும் பேசப்படுகிறதென்றால், சமீபத்தில் நடந்த ஒரு சம்பவத்தைப் பற்றிப் பேசுங்கள். “இந்த வாரம் கொஞ்சம் அவசரமாக இருந்தது. நாம் சேர்ந்து எதை வேறு விதமாகத் திட்டமிடலாம்?” என்று கேட்கலாம். ஒரு மாற்றத்தை ஒப்புக்கொண்டால், இரண்டு வாரங்கள் முயன்று அது இருவருக்கும் உதவியதா என்று பேசுங்கள். ஏற்கெனவே நல்ல பழக்கம் இருந்தால், மற்ற பொறுப்புகள் அதிகரிக்கும்போதும் அதற்கான நேரத்தை வைத்துக்கொள்ளுங்கள்.'
      ]
    },
    {
      key:'children', title:['Children and Family Outlook','குழந்தைகள் மற்றும் குடும்ப பலன்கள்'],
      reading:children, lord:analysis.childrenLord,
      example:[
        'If a child is excited about a new class or activity, start with a short trial they helped choose. Ask what they enjoyed, whether they want to continue, and how it fits with their rest and schoolwork. If the issue is a recurring struggle with a subject, ask which part feels hard and try one small change before adding a new commitment.',
        'ஒரு புதிய வகுப்பிலோ செயலிலோ குழந்தைக்கு ஆர்வம் இருந்தால், அவர்கள் தேர்வுசெய்ய உதவிய ஒரு சிறிய முயற்சியிலிருந்து தொடங்குங்கள். எது பிடித்தது, தொடர விருப்பமா, ஓய்வுக்கும் பள்ளிப் படிப்புக்கும் நேரம் இருக்கிறதா என்று கேளுங்கள். ஒரு பாடம் தொடர்ந்து சிரமமாக இருந்தால், எந்தப் பகுதி கடினமாக இருக்கிறது என்று கேட்டு, மேலும் ஒரு வகுப்பைச் சேர்க்கும் முன் ஒரு சிறிய மாற்றத்தை முயன்று பாருங்கள்.'
      ]
    }
  ];
  return sections.map(({key, title, reading: result, example,lord}) => {
    const natalLens = TOPIC_LENSES[key]?.[lord?.house]?.[locale];
    const priority=DECISION_PRIORITIES[key]?.[lord?.house]?.[locale];
    const decision=`${SIGNAL_LABELS[result.signalStrength][locale]} · ${priority??result.message}`;
    const prose=claude?claude[key]:[decision,priority?result.message:example?.[locale]];
    return {
      title:title[locale],
      answer:[...prose,result.basis].filter(Boolean).join('\n\n'),
      chartFocus:{key,facts:result.basis,signalStrength:result.signalStrength,direction:result.message,natalLens,priority},
      ...(claude && {prose,basis:[decision,result.basis].filter(Boolean).join('\n\n')}),
      ...(key === 'career' && {paths:CAREER_PATHS.map(({title,text},pathIndex)=>(
        claude ? {title:title[locale],prose:claude[['employee','owner','starter'][pathIndex]]}
          : {title:title[locale],text:CAREER_ROLE_LENSES[analysis.businessLord?.house]?.[pathIndex]?.[locale]??text[locale]}
      ))})
    };
  });
}

function englishContentPage(doc){
  doc.addPage().rect(0,0,595.28,841.89).fill(C.white);
  doc.fillColor(C.gold).font('ReportLatinBold').fontSize(9).text('ASTROVAISH · RAHU–KETU TRANSIT',46,40,{characterSpacing:1.1});
  doc.moveTo(46,59).lineTo(549,59).strokeColor(C.line).stroke();
  doc.y=78;doc._englishContentStarted=true;
}
const CHART_SIZE = 240;

function page(doc,title,intro='',sectionBodyHeight=126){
  if(!doc._englishContentStarted)englishContentPage(doc);else doc.y+=14;
  doc.font('ReportLatinBold').fontSize(23);
  const titleHeight=doc.heightOfString(title,{width:503});
  doc.font('ReportLatin').fontSize(10);
  const introHeight=intro?doc.heightOfString(intro,{width:503,lineGap:4}):0;
  if(doc.y+titleHeight+introHeight+sectionBodyHeight+30>735)englishContentPage(doc);
  doc.fillColor(C.ink).font('ReportLatinBold').fontSize(23).text(title,46,doc.y,{width:503});
  doc.moveTo(46,doc.y+4).lineTo(549,doc.y+4).strokeColor(C.gold).stroke();
  doc.y+=14;
  if(intro){doc.fillColor(C.muted).font('ReportLatin').fontSize(10).text(intro,46,doc.y,{width:503,lineGap:4});doc.y+=9;}
}
function measureCard(doc,title,text,language){
  const tamil=language==='ta';
  const bodyFont=tamil?'Tamil':'ReportLatin';
  const titleFont=tamil?'TamilBold':'ReportLatinBold';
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
  doc.font('ReportLatin').fontSize(10);
  const height=Math.max(32,doc.heightOfString(clean(value),{width:310})+12);
  if(doc.y+height>735)englishContentPage(doc);
  const y=doc.y;
  doc.fillColor(C.muted).font('ReportLatinBold').fontSize(9).text(label.toUpperCase(),54,y,{width:175});
  doc.fillColor(C.ink).font('ReportLatin').fontSize(10).text(clean(value),230,y,{width:310});
  doc.moveTo(52,y+height-8).lineTo(540,y+height-8).strokeColor(C.line).stroke();doc.y=y+height;
}
function writeDecisionReadings(doc,analysis,language='en',claude=null){
  const tamil=language==='ta';
  const writePage=tamil?taPage:page;
  const sections=decisionReadings(analysis,language,claude);
  const first=sections[0];
  const firstCard=measureCard(doc,`1. ${first.title}`,claude?[first.basis,first.prose[0]].filter(Boolean).join('\n\n'):first.answer,language);
  writePage(doc,tamil?'உங்கள் கேள்விகளுக்கு நேரடி பதில்கள்':'Your questions, answered',
    tamil?'இந்த வாசிப்பு முழுப் பெயர்ச்சிக் காலத்துக்கும் பொருந்தும். வேலை மற்றும் தொழில் பகுதியில் உங்கள் தற்போதைய சூழலுக்குப் பொருந்தும் பகுதியைப் படியுங்கள்.'
      :'Each answer covers the full transit. In the work section, read the guidance that fits your current situation.',firstCard.height);
  for(const [index,{title,answer,paths=[],prose,basis}] of sections.entries()){
    const caption=`${index+1}. ${title}`;
    const tone=index%2?C.pale:C.mint;
    if(claude){
      writeClaudeAnswer(doc,caption,prose,basis,tone,language);
      for(const path of paths)writeClaudeAnswer(doc,path.title,path.prose,null,C.white,language);
    }else{
      card(doc,caption,answer,tone,null,language);
      for(const path of paths)card(doc,path.title,path.text,C.white,null,language);
    }
  }
}

function writeClaudeAnswer(doc,title,[outlook,opportunity,practical],basis,tone,language){
  const tamil=language==='ta';
  const bold=tamil?'TamilBold':'ReportLatinBold';
  const body=tamil?'Tamil':'ReportLatin';
  const newPage=tamil?taContentPage:englishContentPage;
  const bodyOptions={width:465,lineGap:4};
  card(doc,title,[basis,outlook].filter(Boolean).join('\n\n'),tone,null,language);
  const paragraphs=[
    [tamil?'எதில் வாய்ப்பு இருக்கலாம்?':'Where opportunity may appear',opportunity],
    [tamil?'எதைக் கவனிக்கலாம்?':'What to watch and how to decide',practical]
  ];
  for(const [label,text] of paragraphs){
    if(!text)continue;
    doc.font(bold).fontSize(10);
    const labelHeight=doc.heightOfString(label,{width:465});
    doc.font(body).fontSize(10);
    const height=labelHeight+doc.heightOfString(text,bodyOptions)+16;
    if(doc.y+height>735){
      newPage(doc);
      doc.fillColor(C.gold).font(bold).fontSize(9).text(title,62,doc.y,{width:465});
      doc.y+=9;
    }
    doc.fillColor(C.teal).font(bold).fontSize(10).text(label,62,doc.y,{width:465});
    doc.y+=4;
    doc.fillColor(C.ink).font(body).fontSize(10).text(text,62,doc.y,bodyOptions);
    doc.y+=11;
  }
  doc.y+=4;
}
function chart(doc,placements,subtitle,x,y,language='en'){
  const tamil=language==='ta';
  const bold=tamil?'TamilBold':'ReportLatinBold';
  const size=CHART_SIZE/4;
  const cells=[['Pisces',0,0],['Aries',1,0],['Taurus',2,0],['Gemini',3,0],['Aquarius',0,1],['Cancer',3,1],['Capricorn',0,2],['Leo',3,2],['Sagittarius',0,3],['Scorpio',1,3],['Libra',2,3],['Virgo',3,3]];
  const occupants=new Map();
  for(const item of placements){if(!item.sign)continue;const list=occupants.get(item.sign)||[];list.push(item.label);occupants.set(item.sign,list);}
  for(const [sign,col,row] of cells){
    const cx=x+col*size,cy=y+row*size;
    doc.rect(cx,cy,size,size).fillAndStroke(C.white,C.gold);
    doc.fillColor(C.muted).font(bold).fontSize(7).text(tamil?taSign(sign):sign.toUpperCase(),cx+4,cy+6,{width:size-8});
    doc.fillColor(C.teal).font(bold).fontSize(8).text((occupants.get(sign)||[]).join(' · '),cx+4,cy+21,{width:size-8,align:'center',lineGap:2});
  }
  doc.rect(x+size,y+size,size*2,size*2).fillAndStroke(C.pale,C.gold);
  doc.fillColor(C.ink).font(tamil?'TamilBold':'ReportLatinBold').fontSize(tamil?11:15).text(subtitle,x+size+5,y+size+48,{width:size*2-10,align:'center'});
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
export function taStar(value){return TA_NAKSHATRAS[value]||clean(value);}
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
function taFact(doc,label,value){
  const text=clean(value);
  doc.font('TamilBold').fontSize(8.5);
  const labelHeight=doc.heightOfString(label,{width:161});
  doc.font('Tamil').fontSize(9.5);
  const height=Math.max(labelHeight,doc.heightOfString(text,{width:310}))+9;
  if(doc.y+height>735)taContentPage(doc);
  const y=doc.y;
  doc.fillColor(C.muted).font('TamilBold').fontSize(8.5).text(label,54,y,{width:161});
  doc.fillColor(C.ink).font('Tamil').fontSize(9.5).text(text,230,y,{width:310});
  doc.moveTo(52,y+height-4).lineTo(540,y+height-4).strokeColor(C.line).stroke();
  doc.y=y+height;
}

function writeChartOpening(doc, name, birth, analysis, language){
  const tamil=language==='ta';
  const heading=tamil?taPage:page;
  const nextPage=tamil?taContentPage:englishContentPage;
  const fact=tamil?taFact:factRow;
  const date=tamil?taDate:reportDate;
  const sign=tamil?taSign:clean;
  const star=tamil?taStar:clean;
  const planet=tamil?taPlanet:clean;
  const word=(en,ta)=>tamil?ta:en;
  const labels={
    Ascendant:word('Asc','லக்'), Sun:word('Su','சூரி'), Moon:word('Mo','சந்'),
    Mars:word('Ma','செவ்'), Mercury:word('Me','புத'), Jupiter:word('Ju','குரு'),
    Venus:word('Ve','சுக்'), Saturn:word('Sa','சனி'), Rahu:word('Ra','ராகு'), Ketu:word('Ke','கேது')
  };
  const markers=rows=>rows.map(({name,sign})=>({sign,label:labels[name]}));
  const birthPlanets=analysis.birthPlanets;
  const period=analysis.cycle?.selected;
  const birthStar=star(analysis.birthNakshatra);
  const birthTime=`${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')}`;

  heading(doc,word('Birth details and natal chart','பிறந்த விவரங்களும் ஜென்ம ஜாதகமும்'),
    word('Rahu–Ketu report · Claude interpretation','ராகு கேது பெயர்ச்சி அறிக்கை · கிளாட் விளக்கம்'));
  fact(doc,word('Name','பெயர்'),name);
  fact(doc,word('Birth date and time','பிறந்த தேதி மற்றும் நேரம்'),`${birth.day}/${birth.month}/${birth.year} · ${birthTime}`);
  fact(doc,word('Birth place','பிறந்த இடம்'),birth.place);
  fact(doc,word('Ascendant','லக்னம்'),sign(analysis.ascendantSign));
  fact(doc,word('Moon sign','சந்திர ராசி'),sign(analysis.moonSign));
  fact(doc,word('Birth star','ஜென்ம நட்சத்திரம்'),analysis.birthPada?`${birthStar} · ${word('Pada','பாதம்')} ${analysis.birthPada}`:birthStar);
  fact(doc,word('Ayanamsa','அயனாம்சம்'),word('Lahiri / Chitra Paksha','லஹிரி / சித்ர பக்ஷம்'));
  const birthY=doc.y+12;
  chart(doc,markers(birthPlanets),word('Natal chart','ஜென்ம ஜாதகம்'),46,birthY,language);
  doc.fillColor(C.teal).font(tamil?'TamilBold':'ReportLatinBold').fontSize(11)
    .text(word('Birth placements','பிறப்பின் கிரக நிலைகள்'),309,birthY+2,{width:235});
  const chartList=birthPlanets.map(({name,sign:placement})=>`${labels[name]} · ${name==='Ascendant'?word('Ascendant','லக்னம்'):planet(name)} – ${sign(placement)}`);
  doc.fillColor(C.ink).font(tamil?'Tamil':'ReportLatin').fontSize(9)
    .text(chartList.join('\n'),309,doc.y+8,{width:235,lineGap:5});
  doc.image(GANESHA,462,doc.y+12,{fit:[72,72],align:'center'});

  nextPage(doc);
  heading(doc,word('Rahu–Ketu transit and Dasha','ராகு கேது பெயர்ச்சியும் தசைகளும்'),
    period?word(`${date(period.start)} to ${date(period.end)}`,`${date(period.start)} முதல் ${date(period.end)} வரை`):analysis.asOf);
  const transitY=doc.y;
  const transitPlanets=[
    {name:'Ascendant',sign:analysis.ascendantSign},{name:'Moon',sign:analysis.moonSign},
    {name:'Rahu',sign:analysis.rahu.sign},{name:'Ketu',sign:analysis.ketu.sign}
  ];
  chart(doc,markers(transitPlanets),word('Transit chart','பெயர்ச்சி ஜாதகம்'),46,transitY,language);
  const nodeLine=(name,node)=>word(
    `${name} in ${sign(node.sign)} · house ${clean(node.moonHouse)} from Moon, ${clean(node.ascendantHouse)} from Ascendant`,
    `${planet(name)}: ${sign(node.sign)} · சந்திர ராசியிலிருந்து ${clean(node.moonHouse)}ஆம் பாவம், லக்னத்திலிருந்து ${clean(node.ascendantHouse)}ஆம் பாவம்`);
  const dasha=(analysis.dasha??[]).map((item,i)=>`${word(['Mahadasha','Antardasha','Pratyantardasha'][i],['மகாதசை','அந்தர்தசை','பிரத்யந்தர்தசை'][i])} · ${planet(item.name)}\n${date(item.start)} – ${date(item.end)}`);
  const x=309, textWidth=235;
  doc.fillColor(C.teal).font(tamil?'TamilBold':'ReportLatinBold').fontSize(11)
    .text(word('Transit placements','பெயர்ச்சி நிலைகள்'),x,transitY+2,{width:textWidth});
  doc.fillColor(C.ink).font(tamil?'Tamil':'ReportLatin').fontSize(9)
    .text([nodeLine('Rahu',analysis.rahu),nodeLine('Ketu',analysis.ketu)].join('\n\n'),x,doc.y+6,{width:textWidth,lineGap:3});
  doc.fillColor(C.teal).font(tamil?'TamilBold':'ReportLatinBold').fontSize(11)
    .text(word('Dasha at the start of the cycle','பெயர்ச்சி தொடக்கத் தசைகள்'),x,doc.y+10,{width:textWidth});
  doc.fillColor(C.ink).font(tamil?'Tamil':'ReportLatin').fontSize(9)
    .text(dasha.join('\n\n')||word('Details unavailable','விவரம் கிடைக்கவில்லை'),x,doc.y+6,{width:textWidth,lineGap:3});
  doc.y=Math.max(doc.y,transitY+CHART_SIZE)+12;
  if(period?.stages?.length){
    heading(doc,word('Nakshatra calculation','நட்சத்திரக் கணக்கு'),'',34);
    for(const stage of period.stages){
      fact(doc,date(stage.start),word(
        `Rahu: ${star(stage.rahu?.nakshatra)} · Ketu: ${star(stage.ketu?.nakshatra)}`,
        `ராகு: ${star(stage.rahu?.nakshatra)} · கேது: ${star(stage.ketu?.nakshatra)}`));
    }
  }
  nextPage(doc);
}

async function buildTamilRahuKetuPdf({name,birth,analysis,claude}){
  const doc=new PDFDocument({size:'A4',margin:46,bufferPages:true,autoFirstPage:false,info:{Title:`${name} - ராகு கேது பெயர்ச்சி அறிக்கை`,Author:'Astrovaish'}});
  registerReportBodyFonts(doc);
  doc.registerFont('Tamil',TAMIL_REGULAR);doc.registerFont('TamilBold',TAMIL_BOLD);
  const chunks=[];doc.on('data',c=>chunks.push(c));const done=new Promise((resolve,reject)=>{doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);});
  const rh=taHouse(analysis.rahu.house),kh=taHouse(analysis.ketu.house),period=analysis.cycle?.selected;
  if(claude)writeChartOpening(doc,name,birth,analysis,'ta');
  else {
    doc.addPage().rect(0,0,595.28,841.89).fill(C.white);doc.roundedRect(25,25,545,792,14).strokeColor(C.gold).stroke();
    doc.fillColor(C.gold).font('TamilBold').fontSize(12).text('ASTROVAISH',46,52,{characterSpacing:3});
    doc.fillColor(C.ink).font('TamilBold').fontSize(34).text('ராகு - கேது',46,142);doc.fillColor(C.gold).font('TamilBold').fontSize(23).text('தனிப்பட்ட பெயர்ச்சி வழிகாட்டி',46,194,{width:290});
    doc.image(GANESHA,318,82,{fit:[210,330]});doc.fillColor(C.ink).font('TamilBold').fontSize(16).text(name,46,315,{width:250});
    doc.fillColor(C.muted).font('Tamil').fontSize(9).text(`${birth.day}/${birth.month}/${birth.year} · ${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')} · ${clean(birth.place)}`,46,348,{width:260,lineGap:5});
    doc.roundedRect(46,666,503,76,8).fill(C.mint);doc.fillColor(C.teal).font('TamilBold').fontSize(10).text(period?`${taDate(period.start)} முதல் ${taDate(period.end)} வரை`:`கணிக்கப்பட்ட நாள்: ${analysis.asOf}`,62,683,{width:465});doc.fillColor(C.ink).font('Tamil').fontSize(8.5).text('சரிபார்க்கப்பட்ட வேத ஜோதிடக் கணக்குகள் · Astrovaish உருவாக்கிய எளிய விளக்கம்',62,714,{width:465});
    doc.fillColor(C.muted).font('Tamil').fontSize(7.5).text('ஜோதிடம் வழிகாட்டும் பார்வை மட்டுமே. மருத்துவ, சட்ட அல்லது நிதி ஆலோசனைக்கு மாற்றாக பயன்படுத்த வேண்டாம்.',46,768,{width:500});
  }

  writeDecisionReadings(doc,analysis,'ta',claude);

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

  taPage(doc,'ஜென்ம ராகு - கேது','',55);
  taFact(doc,'ஜென்ம ராகு',`ராகு ${taSign(analysis.natalRahu.sign)} ராசியில், ${taStar(analysis.natalRahu.nakshatra)} நட்சத்திரத்தில் உள்ளது. சந்திரனிலிருந்து ${analysis.natalRahu.moonHouse}ஆம் பாவம்; லக்னத்திலிருந்து ${analysis.natalRahu.ascendantHouse}ஆம் பாவம்.`);
  taFact(doc,'ஜென்ம கேது',`கேது ${taSign(analysis.natalKetu.sign)} ராசியில், ${taStar(analysis.natalKetu.nakshatra)} நட்சத்திரத்தில் உள்ளது. சந்திரனிலிருந்து ${analysis.natalKetu.moonHouse}ஆம் பாவம்; லக்னத்திலிருந்து ${analysis.natalKetu.ascendantHouse}ஆம் பாவம்.`);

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
  if(claude){
    taCard(doc,'எளிய வழிபாடும் தானமும்','வாக்குறுதிகளைக் காப்பாற்றுங்கள். நிலுவையில் உள்ள ஒரு கடமையை முடிக்கலாம். அமைதியான பிரார்த்தனை அல்லது தியானத்தைத் தொடரலாம். தானம் செய்தால், உங்கள் வசதிக்குள் செய்யுங்கள்.',C.pale);
  }else{
    taCard(doc,'ராகுவுக்கான நடைமுறை','வாக்குறுதியை காப்பாற்றுங்கள், தகவலை பகிர்வதற்கு முன் சரிபாருங்கள், கட்டாய பழக்கத்தை குறையுங்கள், பெரிய முடிவுக்கு முன் இடைவெளி எடுத்துக் கொள்ளுங்கள்.',C.pale);
    taCard(doc,'கேதுவுக்கான நடைமுறை','தேவையற்ற பொருட்களை அகற்றுங்கள், புறக்கணிக்கப்பட்ட கடமையை முடிக்கவும், அமைதியான தியானம் அல்லது பிரார்த்தனையை தொடருங்கள்.',C.rose);
    taCard(doc,'தானம்','உங்கள் வசதிக்குள் மட்டுமே தானம் செய்யுங்கள். கடன் உருவாக்கும் பரிகாரம் வேண்டாம்.');
  }

  if(!claude)writeChartDetails();

  const range=doc.bufferedPageRange();for(let p=range.start;p<range.start+range.count;p++){doc.switchToPage(p);if(p===0&&!claude)continue;doc.moveTo(46,760).lineTo(549,760).strokeColor(C.line).stroke();doc.fillColor(C.muted).font('Tamil').fontSize(7.5).text('ASTROVAISH · தனிப்பட்ட ராகு கேது வழிகாட்டி',46,771);doc.text(`${p+1} / ${range.count}`,490,771,{width:50,align:'right'});}
  doc.end();return done;
}

export async function buildRahuKetuPdf({name,birth,analysis,language='en',claude=null}){
  if(language==='ta')return buildTamilRahuKetuPdf({name,birth,analysis,claude});
  const doc=new PDFDocument({size:'A4',margin:46,bufferPages:true,autoFirstPage:false,info:{Title:`${name} - Rahu Ketu Transit Report`,Author:'Astrovaish'}});
  registerReportBodyFonts(doc);
  const chunks=[];doc.on('data',c=>chunks.push(c));const done=new Promise((resolve,reject)=>{doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);});
  const rh=houseText(analysis.rahu.house),kh=houseText(analysis.ketu.house),axis=axisText(analysis.rahu.house,analysis.ketu.house);

  if(claude)writeChartOpening(doc,name,birth,analysis,'en');
  else {
    doc.addPage().rect(0,0,595.28,841.89).fill(C.white);doc.roundedRect(25,25,545,792,14).strokeColor(C.gold).stroke();
    doc.fillColor(C.gold).font('ReportLatinBold').fontSize(12).text('ASTROVAISH',46,52,{characterSpacing:3});
    doc.fillColor(C.ink).font('ReportLatinBold').fontSize(39).text('Rahu–Ketu',46,142);doc.fillColor(C.gold).font('ReportLatinItalic').fontSize(28).text('Personal Transit Guide',46,194);
    doc.image(GANESHA,304,82,{fit:[225,350]});doc.fillColor(C.ink).font('ReportLatinBold').fontSize(18).text(name,46,312,{width:245});
    doc.fillColor(C.muted).font('ReportLatin').fontSize(10).text(`${birth.day}/${birth.month}/${birth.year} · ${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')} · ${clean(birth.place)}`,46,345,{width:245,lineGap:4});
    doc.roundedRect(46,662,503,78,8).fill(C.mint);doc.fillColor(C.teal).font('ReportLatinBold').fontSize(11).text(analysis.cycle?.selected?`${reportDate(analysis.cycle.selected.start).toUpperCase()} – ${reportDate(analysis.cycle.selected.end).toUpperCase()}`:`CALCULATED FOR ${analysis.asOf}`,62,680,{width:465});doc.fillColor(C.ink).font('ReportLatin').fontSize(9).text('Verified Vedic calculations · original plain-language interpretation by Astrovaish',62,710,{width:465});
    doc.fillColor(C.muted).font('ReportLatin').fontSize(8).text('Astrology is interpretive. Use this guide for reflection, never as medical, legal or financial advice.',46,766,{width:500});
  }

  writeDecisionReadings(doc,analysis,'en',claude);

  page(doc,'The main themes of this transit','This report follows the complete Rahu–Ketu sign cycle, not only the position on the day you downloaded it. The birth Moon is the primary Vedic reference; the Ascendant adds practical context.');
  card(doc,analysis.cycle?.useUpcoming?'Why this report looks ahead':'The cycle covered',analysis.cycle?.useUpcoming?`The current cycle ends on ${reportDate(analysis.cycle.current.end)}. Because that transition is close, the main reading covers the next full cycle from ${reportDate(analysis.cycle.selected.start)} to ${reportDate(analysis.cycle.selected.end)}.`:`This full cycle runs from ${reportDate(analysis.cycle?.selected?.start)} to ${reportDate(analysis.cycle?.selected?.end)}.`,C.mint);
  card(doc,'The headline',`Your Rahu–Ketu axis for this cycle is about ${axis}`,C.mint);
  card(doc,`Rahu · House ${clean(analysis.rahu.house)} from Moon`,`${rh.gain} Risk: ${rh.risk} Best response: ${rh.action}`,C.pale);
  card(doc,`Ketu · House ${clean(analysis.ketu.house)} from Moon`,`${kh.name} is the area to simplify and observe without avoidance. Best response: ${kh.action}`,C.rose);


  if(!claude){
    if(analysis.cycle?.selected){
      page(doc,'The complete transit period','The dates below cover the sidereal Rahu–Ketu cycle used in this reading.');
      factRow(doc,'Cycle begins',reportDate(analysis.cycle.selected.start));factRow(doc,'Cycle ends',reportDate(analysis.cycle.selected.end));factRow(doc,'Rahu sign',analysis.rahu.sign);factRow(doc,'Ketu sign',analysis.ketu.sign);factRow(doc,'From birth Moon',`Rahu House ${analysis.rahu.moonHouse} · Ketu House ${analysis.ketu.moonHouse}`);factRow(doc,'From Ascendant',`Rahu House ${analysis.rahu.ascendantHouse} · Ketu House ${analysis.ketu.ascendantHouse}`);factRow(doc,'Calculation method',analysis.cycle.method??'Verified sidereal anchors with locally calculated boundaries');
      if(analysis.cycle.useUpcoming)card(doc,'What changes at the boundary',`Until ${reportDate(analysis.cycle.current.end)}, Rahu remains in ${analysis.cycle.current.rahu.sign} and Ketu in ${analysis.cycle.current.ketu.sign}. From the boundary onward, the ${analysis.rahu.sign}–${analysis.ketu.sign} axis becomes the main background influence.`,C.pale);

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
  }

  page(doc,'Wellbeing and inner growth','Astrology cannot diagnose or treat illness. Persistent physical or emotional symptoms require qualified care.');
  card(doc,'Body and routine','Keep sleep, meals, movement and medication consistent. Record symptoms and triggers rather than attributing every change to Rahu or Ketu.');card(doc,'Mental load','Rahu can intensify focus and Ketu can reduce engagement. If worry, low mood, compulsion or isolation affects daily life, speak with a qualified professional.');card(doc,'Spiritual practice','Choose a modest practice you can sustain: prayer, breath awareness, journaling, scripture, quiet walking or service. Its value is steadiness, not fear.');card(doc,'Grounding question','What is within my control today, what needs expert help, and what can be released without neglecting responsibility?',C.mint);

  page(doc,'Traditional remedies without fear','These are optional disciplines for attention, humility and service—not guaranteed cures.');
  const visit = weeklyTempleVisit(analysis.templeAssessment);
  const visitTip = visit.mapUrl ? ' Select the heading to find a temple nearby and check its opening hours.' : '';
  card(doc, visit.title, visit.reason + visitTip, C.mint, visit.mapUrl);
  card(doc, 'Optional pilgrimage in Tamil Nadu', 'For Rahu, visit Naganathaswamy Temple in Thirunageswaram. For Ketu, visit Naganathaswamy Temple in Keezhaperumpallam. A one-time visit is an option if travel suits you.');
  card(doc,'For Rahu','Keep promises, verify information before sharing, reduce compulsive habits, serve excluded people and pause before high-stakes decisions.',C.pale);card(doc,'For Ketu','Simplify clutter, care for animals responsibly, practise quiet prayer or meditation, complete neglected duties and release resentment without abandoning boundaries.',C.rose);card(doc,'Giving','Donate only within your means and preferably to transparent organisations or people you can help directly. A remedy should never create debt.');

  page(doc,'Method, limits and quality checks','Transparency is part of a premium report. This page explains what was calculated and what was not claimed.');
  card(doc,'Source and method',`Positions use the submitted birth data and Lahiri ayanamsa. Astrovaish counted whole-sign houses from the birth Moon and Ascendant. ${claude?'Claude wrote the question-by-question interpretations from those facts.':'Astrovaish wrote the interpretation from those facts.'}`);card(doc,'Consistency check',`Rahu and Ketu must be opposite. Their Moon houses here are ${clean(analysis.rahu.moonHouse)} and ${clean(analysis.ketu.moonHouse)}; their Ascendant houses are ${clean(analysis.rahu.ascendantHouse)} and ${clean(analysis.ketu.ascendantHouse)}. The report refuses to invent a missing placement.`);card(doc,'Nakshatra and pada','The zodiac is divided into 27 Nakshatras and each into four padas. Astrovaish derives these deterministically from verified sidereal longitude.');card(doc,'Limits','This report does not guarantee events, calculate personal wealth, diagnose health, replace professional advice or claim one transit overrides the complete horoscope.');

  const range=doc.bufferedPageRange();
  for(let p=range.start;p<range.start+range.count;p++){doc.switchToPage(p);if(p===0&&!claude)continue;doc.moveTo(46,760).lineTo(549,760).strokeColor(C.line).stroke();doc.fillColor(C.muted).font('ReportLatin').fontSize(8).text('ASTROVAISH · PERSONAL RAHU–KETU GUIDE',46,771);doc.text(`${p+1} / ${range.count}`,490,771,{width:50,align:'right'});}
  doc.end();return done;
}
