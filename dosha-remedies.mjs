import { signNames } from './kundli-timeline.mjs';
import { nakshatraFromLongitude } from './prokerala.mjs';
import { doshaTemplePhotos, doshaTemples } from './dosha-temples.mjs';

export const doshaReportType = 'doshas-remedies';

const findingNames = {
  mangaldosha:'mangal',
  'mangaldosha(manglik)':'mangal',
  kaalsarp:'kaalSarpa',
  kaalsarpdosha:'kaalSarpa',
  kaalsarpadosha:'kaalSarpa',
  pitradosha:'pitru',
  pitrudosha:'pitru',
  sadesati:'sadeSati'
};
export const doshaFindingOrder = ['pitru','mangal','kaalSarpa','sadeSati'];
const chartPlanets = ['Ascendant','Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
const zodiac = Object.keys(signNames);

const copy = {
  en: {
    summary:'Dosha summary',
    finding:'Chart finding',
    remedies:'Traditional remedies',
    temples:'Temples and pilgrimage sites',
    visitNote:'Choose a place that suits your family tradition. Check where and when the observance takes place before travelling.',
    resizedPhoto:'Resized',
    optional:'These practices are optional. Choose what fits your family tradition and circumstances.',
    status:{ present:'Indicated', absent:'Not indicated', active:'Active', inactive:'Inactive', review:'Needs further review', cancelled:'Cancelled' },
    review:'This result is conditional. Review the full chart before choosing a remedy for this dosha.',
    topics:{
      pitru:['Pitru Dosha','This traditional check concerns ancestral remembrance and family observances.'],
      mangal:['Mangal Dosha (Manglik)','This check considers Mars in the birth chart. Interpret the finding alongside the wider chart when considering relationships.'],
      kaalSarpa:['Kaal Sarpa Dosha','This check considers planetary placements in relation to Rahu and Ketu.'],
      sadeSati:['Sade Sati','This check looks at Saturn’s current transit in relation to the birth Moon.']
    }
  },
  ta: {
    summary:'தோஷங்களின் சுருக்கம்',
    finding:'ஜாதக முடிவு',
    remedies:'பாரம்பரியப் பரிகாரம்',
    temples:'கோயில்களும் புனிதத் தலங்களும்',
    visitNote:'குடும்ப மரபுக்கு ஏற்ற தலத்தைத் தேர்ந்தெடுக்கலாம். பயணம் செய்யும் முன் வழிபாடு நடைபெறும் இடத்தையும் நேரத்தையும் கேட்டறியுங்கள்.',
    resizedPhoto:'அளவு மாற்றப்பட்டது',
    optional:'இவை விருப்பத்திற்குரிய வழிபாட்டு முறைகள். உங்கள் குடும்ப மரபுக்கும் சூழலுக்கும் பொருந்துவதைத் தேர்ந்தெடுக்கலாம்.',
    status:{ present:'உள்ளது', absent:'இல்லை', active:'தற்போது நடைபெறுகிறது', inactive:'தற்போது நடைபெறவில்லை', review:'மேலும் ஆய்வு தேவை', cancelled:'ரத்தாகியுள்ளது' },
    review:'இது நிபந்தனைக்குட்பட்ட முடிவு. இந்தத் தோஷத்திற்குப் பரிகாரம் தேர்வு செய்வதற்கு முன் முழு ஜாதகத்தையும் பரிசீலிக்கலாம்.',
    topics:{
      pitru:['பித்ரு தோஷம்','இந்த மரபுவழி ஆய்வு முன்னோர் நினைவு மற்றும் குடும்ப வழிபாட்டு முறைகளைப் பற்றியது.'],
      mangal:['செவ்வாய் தோஷம்','இந்த ஆய்வு பிறப்பு ஜாதகத்தில் செவ்வாயின் அமைப்பைப் பார்க்கிறது. உறவுகள் பற்றிய முடிவுக்கு முழு ஜாதகத்தையும் சேர்த்துப் பார்க்கலாம்.'],
      kaalSarpa:['கால சர்ப்ப தோஷம்','ராகு, கேது ஆகியவற்றுடன் மற்ற கிரகங்கள் எங்குள்ளன என்பதை இந்த ஆய்வு பார்க்கிறது.'],
      sadeSati:['ஏழரைச் சனி','பிறப்புச் சந்திரன் இருக்கும் ராசியுடன் சனியின் தற்போதைய பெயர்ச்சியை ஒப்பிடும் ஆய்வு இது.']
    }
  },
  hi: {
    summary:'दोषों का सार',
    finding:'कुंडली का निष्कर्ष',
    remedies:'पारंपरिक उपाय',
    temples:'मंदिर और तीर्थस्थल',
    visitNote:'अपनी पारिवारिक परंपरा के अनुसार स्थान चुनें। यात्रा से पहले अनुष्ठान का समय और स्थान पता कर लें।',
    resizedPhoto:'आकार बदला गया',
    optional:'ये उपाय वैकल्पिक हैं। अपनी पारिवारिक परंपरा और परिस्थिति के अनुसार इन्हें चुनें।',
    status:{ present:'संकेत मिला', absent:'संकेत नहीं मिला', active:'अभी सक्रिय', inactive:'अभी सक्रिय नहीं', review:'अधिक समीक्षा चाहिए', cancelled:'दोष का निरस्तीकरण' },
    review:'यह सशर्त परिणाम है। इस दोष का उपाय चुनने से पहले पूरी कुंडली की समीक्षा करें।',
    topics:{
      pitru:['पितृ दोष','यह पारंपरिक जाँच पूर्वजों के स्मरण और पारिवारिक अनुष्ठानों से जुड़ी है।'],
      mangal:['मंगल दोष (मांगलिक)','यह जाँच जन्म कुंडली में मंगल की स्थिति देखती है। रिश्तों की व्याख्या में पूरी कुंडली को ध्यान में रखें।'],
      kaalSarpa:['काल सर्प दोष','यह जाँच राहु और केतु के सापेक्ष ग्रहों की स्थिति देखती है।'],
      sadeSati:['साढ़े साती','यह जाँच जन्म के चंद्रमा के सापेक्ष शनि के वर्तमान गोचर को देखती है।']
    }
  }
};

// Localized, optional practices corresponding to recognized recommendations in the response.
// The first practice in each list is also the Astrovaish fallback for an indicated dosha.
const practices = {
  pitru:[
    { match:/tarpan|trapan|shraddh/i, text:{
      en:'If your family observes these rites, remember your ancestors with Tarpanam on Amavasya or Shraddha on the anniversary tithi.',
      ta:'உங்கள் குடும்ப மரபில் இருந்தால், அமாவாசையன்று தர்ப்பணம் அல்லது ஆண்டு திதியில் சிராத்தம் செய்து முன்னோரை நினைவுகூரலாம்.',
      hi:'यदि आपकी पारिवारिक परंपरा में हो, तो अमावस्या पर तर्पण या वार्षिक तिथि पर श्राद्ध करके पूर्वजों का स्मरण कर सकते हैं।'
    }},
    { match:/rudrabhishek/i, text:{
      en:'You can also offer a simple Shiva prayer. If you prefer to observe Rudrabhishekam, ask your local temple about its custom.',
      ta:'வீட்டில் எளிய சிவ வழிபாடு செய்யலாம். ருத்ராபிஷேகம் செய்ய விரும்பினால், அருகிலுள்ள கோயிலின் வழக்கத்தைக் கேட்கலாம்.',
      hi:'सरल शिव प्रार्थना कर सकते हैं। रुद्राभिषेक करना चाहें तो स्थानीय मंदिर की परंपरा पूछ सकते हैं।'
    }}
  ],
  mangal:[
    { match:/hanuman|chalisa/i, text:{
      en:'On Tuesday, you can recite the Hanuman Chalisa or visit a Hanuman temple as a personal devotional practice.',
      ta:'செவ்வாய்க்கிழமையன்று ஆஞ்சநேயர் கோயிலுக்குச் செல்லலாம் அல்லது வீட்டில் அனுமன் சாலிசா பாராயணம் செய்யலாம்.',
      hi:'मंगलवार को हनुमान चालीसा का पाठ कर सकते हैं या अपनी श्रद्धा से हनुमान मंदिर जा सकते हैं।'
    }},
    { match:/masoor|red\s*lentil/i, text:{
      en:'If you would like to give, donate red lentils to a food pantry or community kitchen.',
      ta:'தானம் செய்ய விரும்பினால், சமூக உணவுக்கூடத்திற்கு மசூர் பருப்பை வழங்கலாம்.',
      hi:'दान देना चाहें तो किसी सामुदायिक रसोई या भोजन सेवा को मसूर दाल दे सकते हैं।'
    }}
  ],
  kaalSarpa:[
    { match:/namah shiv|shiva mantra/i, text:{
      en:'If mantra recitation is part of your practice, chant Om Namah Shivaya at a pace and frequency that feels comfortable.',
      ta:'மந்திரம் சொல்லும் வழக்கம் இருந்தால், வசதியான நேரத்தில் ஓம் நம சிவாய என்று மெதுவாக ஜபிக்கலாம்.',
      hi:'यदि आप मंत्र जप करते हैं, तो अपनी सुविधा के अनुसार ॐ नमः शिवाय का जप कर सकते हैं।'
    }},
    { match:/abhishek|natraj|shivling/i, text:{
      en:'You can offer a simple Shiva prayer at home or ask a local Shiva temple about its customary worship.',
      ta:'வீட்டில் எளிய சிவ வழிபாடு செய்யலாம் அல்லது அருகிலுள்ள சிவன் கோயிலில் வழக்கமான வழிபாட்டு முறையைக் கேட்கலாம்.',
      hi:'घर पर सरल शिव प्रार्थना कर सकते हैं या स्थानीय शिव मंदिर से वहाँ की पूजा परंपरा पूछ सकते हैं।'
    }}
  ],
  sadeSati:[
    { match:/sesame|shanicharaya|shani/i, text:{
      en:'If it is part of your practice, light a sesame oil lamp on Saturday or recite Om Sham Shanicharaya Namah.',
      ta:'உங்கள் வழக்கத்தில் இருந்தால், சனிக்கிழமையன்று நல்லெண்ணெய் விளக்கேற்றலாம் அல்லது ஓம் ஷம் சனைச்சராய நமஹ என்று ஜபிக்கலாம்.',
      hi:'यदि आपकी परंपरा में हो, तो शनिवार को तिल के तेल का दीपक जला सकते हैं या ॐ शं शनैश्चराय नमः का जप कर सकते हैं।'
    }}
  ]
};

const statuses = new Map([
  ['present','present'],['yes','present'],['absent','absent'],['notpresent','absent'],['no','absent'],
  ['active','active'],['inactive','inactive'],['notactive','inactive'],
  ['cancelled','cancelled'],['canceled','cancelled'],['fullycancelled','cancelled'],
  ['partiallycancelled','review'],['partial','review'],['partiallypresent','review'],['yes(maybe)','review'],
  ['present(mitigated)','present'],['presentwithcancellation','review']
]);
const analysisHeadings = {
  pitru:/^pitr[au] dosha\s*[—–-]/i,
  mangal:/^mangal dosha(?: \(manglik\))?\s*[—–-]/i,
  kaalSarpa:/^kaal sarpa? dosha\s*[—–-]/i,
  sadeSati:/^sade sati\s*[—–-]/i
};

function statusFrom(marker, key) {
  // The generated PDF sometimes places an isolated icon glyph in the status column.
  const value = statuses.get(marker.toLowerCase().replace(/(?<=present|absent|active|cancelled|canceled)l$/,''));
  if (key !== 'sadeSati') return value;
  if (value==='present') return 'active';
  if (value==='absent') return 'inactive';
  return value;
}

function explicitVerdict(text,key) {
  const subject = {
    pitru:'Pitr[au] Dosha',
    mangal:'(?:Mangal|Manglik|Kuja) Dosha',
    kaalSarpa:'Kaal Sarpa? (?:Dosha|Yoga)',
    sadeSati:'Sade Sati'
  }[key];
  const negative = new RegExp(`\\b${subject} (?:is (?:not present|absent|not (?:currently )?active|inactive)|does not apply)\\b|\\b(?:you (?:do not|don't) have|there is no) ${subject}\\b`, 'i');
  const positive = new RegExp(`\\b${subject} is (?:present|(?:currently )?active|indicated|confirmed)\\b|\\byou have ${subject}\\b`, 'i');
  const cancelled = new RegExp(`\\b${subject} (?:is|has been) (?:fully |completely )?(?:cancelled|canceled|nullified)\\b`,'i');
  if (cancelled.test(text)) return 'cancelled';
  if (negative.test(text)) return key==='sadeSati'?'inactive':'absent';
  if (positive.test(text)) return key==='sadeSati'?'active':'present';
}

export function doshaBirthChart(pages,profile) {
  const basics = pages.find(rows=>/^Basic Astrological Details$/i.test(rows[0]?.text.trim() ?? ''));
  const date = /^Date of birth\s+(\d{1,2})\/(\d{1,2})\/(\d{4})$/i;
  const time = /^Time of birth\s+(\d{1,2}):(\d{2})(?::\d{2})?$/i;
  const matches = (pattern,expected) => basics?.some(row=> {
    const parts = row.text.trim().match(pattern);
    return parts && expected.every((value,index)=>Number(parts[index+1])===value);
  });
  const {birth,name} = profile;
  if (!basics?.some(row=>/^Ayanamsa\s+Lahiri$/i.test(row.text.trim())) ||
      !matches(date,[birth.day,birth.month,birth.year]) || !matches(time,[birth.hour,birth.min])) {
    throw new Error('The report could not verify the Vedic birth details. Please try again.');
  }
  for (const [label,value] of [['Latitude',birth.lat],['Longitude',birth.lon],['Timezone',birth.tzone]]) {
    const pattern = new RegExp(`^${label}\\s+(-?\\d+(?:\\.\\d+)?)$`,'i');
    if (!basics.some(row=>{
      const match = row.text.trim().match(pattern);
      return match && Math.abs(Number(match[1])-value) < .0001;
    })) throw new Error('The report could not verify the Vedic birth location. Please try again.');
  }
  const positions = pages.find(rows=>/^Planetary Positions$/i.test(rows[0]?.text.trim() ?? ''));
  const rows = (positions ?? []).flatMap(row=>{
    const placement = row.text.match(/^(\w+)\s+(?:[—–-]|R)\s+(\w+)\s+(\d{1,2})°\s*(\d{1,2})['′]\s*(\d{1,2}(?:\.\d+)?)["″]/u);
    if (!placement) return [];
    const [,planet,sign,degrees,minutes,seconds] = placement;
    const signIndex = zodiac.indexOf(sign);
    if (!chartPlanets.includes(planet) || signIndex < 0 ||
        Number(degrees)>=30 || Number(minutes)>=60 || Number(seconds)>=60) return [];
    const normDegree = Number(degrees) + Number(minutes)/60 + Number(seconds)/3600;
    const fullDegree = signIndex*30 + normDegree;
    return [{name:planet,sign,normDegree,fullDegree,...nakshatraFromLongitude(fullDegree)}];
  });
  if (chartPlanets.some(name=>rows.filter(row=>row.name===name).length!==1)) {
    throw new Error('The report could not verify the Vedic birth chart. Please try again.');
  }
  return {name,ascendant:rows.find(row=>row.name==='Ascendant').sign,rows};
}

export const needsDoshaRemedy = status => status==='present' || status==='active';

export function doshaFinding(key,status,language,sourceRemedy='') {
  const [name,description] = copy[language].topics[key];
  const indicated = needsDoshaRemedy(status);
  const recognized = practices[key].filter(({match})=>match.test(sourceRemedy.replace(/\s+/g,' ').trim()));
  return {
    key,name,description,status,
    remedies:indicated ? (recognized.length ? recognized : practices[key].slice(0,1)).map(({text})=>text[language]) : [],
    temples:indicated ? doshaTemples[key].map(({url,coordinates,[language]:[title,practice]})=>({title,practice,url,coordinates})) : [],
    templePhoto:indicated ? doshaTemplePhotos[key] : null
  };
}

export function doshaReadingFromPages(pages,language) {
  const {topics,...labels} = copy[language];
  const dashboard = pages.findIndex(rows=>/^Master Dosha Dashboard$/i.test(rows[0]?.text.trim() ?? ''));
  if (dashboard < 0) throw new Error('The report could not read the dosha summary. Please try again.');

  const results = new Map();
  let activeFinding;
  for (const row of pages[dashboard].filter(row=>row.y>30)) {
    const heading = row.columns(0,110).toLowerCase();
    const key = Object.hasOwn(findingNames,heading) ? findingNames[heading] : null;
    if (key) {
      if (results.has(key)) throw new Error('The report could not verify every dosha result. Please try again.');
      activeFinding = {status:statusFrom(row.columns(110,195),key),sourceRemedy:''};
      results.set(key,activeFinding);
    }
    if (activeFinding) activeFinding.sourceRemedy += ' '+row.columns(380,650);
  }

  const findings = doshaFindingOrder.map(key=>{
    const finding = results.get(key);
    if (!finding?.status) throw new Error('The report could not verify every dosha result. Please try again.');
    let status = finding.status;
    const chapter = pages.find(rows=>analysisHeadings[key].test(rows[0]?.text.trim() ?? ''));
    const verdict = explicitVerdict(chapter?.slice(1,9).map(row=>row.text).join(' ') ?? '',key);
    if (verdict && verdict!==status) status = 'review';
    // A positive dashboard entry with an explicitly withheld remedy can reflect a cancellation.
    if (needsDoshaRemedy(status) && /no\s*remedy\s*(?:needed|required)|not\s*required/i.test(finding.sourceRemedy)) {
      status = 'review';
    }
    return doshaFinding(key,status,language,finding.sourceRemedy);
  });
  return {labels,findings};
}
