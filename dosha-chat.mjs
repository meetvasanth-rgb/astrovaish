import { doshaFinding, doshaFindingOrder, needsDoshaRemedy } from './dosha-remedies.mjs';

const topics = {
  pitru:/\b(?:pitru|pitra|pitri|pithru|pithra)\b|(?:பித்ரு|பித்ரி|பிதிர்|பிதுர்)\s*தோஷ|पितृ\s*दोष|पित्र\s*दोष|പിതൃ\s*ദോഷ|పితృ\s*దోష/iu,
  mangal:/\b(?:manglik|(?:mangal|kuja|chevvai|sevvai)\s+dos(?:h|ha|ham))\b|செவ்வாய்\s*தோஷ|மங்களிக்|मंगल\s*दोष|मांगलिक|ചൊവ്വ\s*ദോഷ|കുജ\s*ദോഷ|కుజ\s*దోష/iu,
  kaalSarpa:/\bkaa?l[\s-]*sarp(?:a)?\b|கால\s*சர்ப்ப|काल\s*सर्प|കാല\s*സർപ്പ|కాల\s*సర్ప/iu,
  sadeSati:/\bsaa?dh?e[\s-]*saati\b|\bsaa?dh?e[\s-]*sati\b|ஏழரை(?:ச்|ச்\s*|\s*)சனி|साढ़े\s*साती|साढ़े\s*साती|ഏഴര\s*ശനി|ఏలినాటి\s*శని/iu
};
const remedy = /\b(?:parigaara?m|parigaram|parikaram|pariharam|parihar|remed(?:y|ies)|upay(?:a)?|shanti puja)\b|பரிகாரம்|பரிகார(?:ம்|ங்கள்|த்துக்கு)|உபாயம்|उपाय|निवारण|പരിഹാര|నివారణ|పరిహార/iu;
const visit = /\b(?:temples?|kovils?|koils?|mandirs?|darshan|pilgrimage|puja|pooja|tarpanam|shraddh(?:a)?)\b|கோயில்|கோவில்|தரிசனம்|தர்ப்பணம்|मंदिर|मन्दिर|दर्शन|तीर्थ|पूजा|तर्पण|ക്ഷേത്ര|അമ്പല|దేవాలయ|గుడి|పూజ/iu;
const chart = /\b(?:dosha|dosh|dosham|kundl[ai]|horoscope|(?:birth|my|natal) chart)\b|தோஷ|ஜாதக|दोष|कुंडली|कुण्डली|ദോഷ|ജാതക|దోష|జాతక/iu;
const genericRemedy = /^(?:(?:what(?: is| are)?|give me|suggest|tell me)\s+)?(?:(?:the|my|a)\s+)?(?:parigaram|parikaram|pariharam|remed(?:y|ies)|upay(?:a)?)(?:\s+(?:please|for me|tell me|should i do))?[?.!]*$|^(?:என்ன\s*)?(?:பரிகாரம்|உபாயம்)(?:\s+(?:சொல்லுங்க|சொல்லுங்கள்|வேண்டும்))?[?.!]*$|^(?:क्या\s+)?(?:उपाय|निवारण)(?:\s+(?:बताइए|बताओ))?[?.!।]*$/iu;
const otherSubject = /\b(?:my (?:son|daughter|wife|husband|child|father|mother|friend|partner)|someone else)\b|என்\s*(?:மகன்|மகள்|மனைவி|கணவர்|குழந்தை|அப்பா|அம்மா|நண்பர்)|मेरे (?:बेटे|पति|पिता|दोस्त)|मेरी (?:बेटी|पत्नी|माँ)/iu;

const copy = {
  en:{
    ask:'Which city or district are you in now? I’ll use it to suggest up to two temples for any dosha confirmed in your birth chart.',
    compare:'Open a chat with an astrologer and tell them your city to get temple suggestions for your birth chart.',
    again:'I couldn’t find that city or district. Could you give its name with the state or country?',
    locationDown:'I couldn’t look up your city just now. Could you enter it again in a moment?',
    birth:'Add your birth details in Profile so I can check your dosha before suggesting temples.',
    noMatch:'None of the doshas I checked for your chart calls for a specific parigaram.',
    unavailable:'I couldn’t confirm this dosha from your chart. A temple remedy depends on a clear finding.',
    partial:'Some of the chart checks were inconclusive.',
    found:names=>`Your chart indicates ${names}.`,
    visit:'Temples to consider',
    travel:'Pilgrimage options if you plan to travel',
    confirm:'Check the arrangements for the rite before visiting.',
    voiceVisit:title=>`You could visit ${title}.`,
    voiceTravel:title=>`If you plan to travel, you could visit ${title}.`
  },
  ta:{
    ask:'இப்போது எந்த ஊர் அல்லது மாவட்டத்தில் இருக்கிறீர்கள்? உங்கள் ஜாதகத்தில் உறுதியான தோஷம் இருந்தால், அதற்குப் பொருத்தமான இரண்டு கோயில்கள் வரை சொல்கிறேன்.',
    compare:'ஓர் ஜோதிடருடன் உரையாடலைத் தொடங்கி, நீங்கள் இருக்கும் ஊரைச் சொன்னால் ஜாதகத்திற்கேற்ற கோயில்களைப் பரிந்துரைக்கலாம்.',
    again:'அந்த ஊர் அல்லது மாவட்டத்தைக் கண்டுபிடிக்க முடியவில்லை. மாநிலம் அல்லது நாட்டையும் சேர்த்துச் சொல்ல முடியுமா?',
    locationDown:'இப்போது உங்கள் ஊரைத் தேட முடியவில்லை. சிறிது நேரம் கழித்து மீண்டும் சொல்ல முடியுமா?',
    birth:'கோயில் பரிந்துரைக்கும் முன் தோஷத்தைச் சரிபார்க்க, உங்கள் சுயவிவரத்தில் பிறப்பு விவரங்களைச் சேர்க்கவும்.',
    noMatch:'உங்கள் ஜாதகத்தில் பார்த்த தோஷங்களுக்குக் குறிப்பிட்ட பரிகாரம் தேவை என்று தெரியவில்லை.',
    unavailable:'உங்கள் ஜாதகத்தில் இந்தத் தோஷத்தை உறுதிப்படுத்த முடியவில்லை. உறுதியான முடிவு கிடைத்தால் கோயில் பரிகாரம் சொல்லலாம்.',
    partial:'சில தோஷங்களுக்குத் தெளிவான முடிவு கிடைக்கவில்லை.',
    found:names=>`உங்கள் ஜாதகத்தில் ${names} இருப்பதாகத் தெரிகிறது.`,
    visit:'செல்லக்கூடிய கோயில்கள் மற்றும் புனிதத் தலங்கள்',
    travel:'பயணம் செய்ய விரும்பினால் பார்க்கக்கூடிய தலங்கள்',
    confirm:'செல்லும் முன் சடங்குக்கான ஏற்பாடுகளைக் கேட்டறியுங்கள்.',
    voiceVisit:title=>`${title} செல்லலாம்.`,
    voiceTravel:title=>`பயணம் செய்ய விரும்பினால் ${title} செல்லலாம்.`
  },
  hi:{
    ask:'अभी आप किस शहर या ज़िले में हैं? आपकी कुंडली में किसी दोष की पुष्टि होने पर मैं उसके लिए एक या दो मंदिर सुझाऊँगी।',
    compare:'अपनी कुंडली के लिए मंदिर सुझाव पाने के लिए किसी ज्योतिषी से चैट खोलें और अपना शहर बताएँ।',
    again:'मुझे वह शहर या ज़िला नहीं मिला। नाम के साथ राज्य या देश भी बता सकते हैं?',
    locationDown:'अभी आपके शहर की जानकारी नहीं मिल सकी। थोड़ी देर में उसका नाम फिर बता सकते हैं?',
    birth:'मंदिर सुझाने से पहले आपकी कुंडली देख सकूँ, इसके लिए प्रोफ़ाइल में जन्म विवरण जोड़ें।',
    noMatch:'आपकी कुंडली में जिन दोषों की जाँच की, उनमें किसी विशेष उपाय का संकेत नहीं मिला।',
    unavailable:'आपकी कुंडली में इस दोष की पुष्टि नहीं हो सकी। स्पष्ट निष्कर्ष मिलने पर उससे जुड़ा मंदिर सुझा सकती हूँ।',
    partial:'कुछ दोषों की जाँच का निष्कर्ष स्पष्ट नहीं था।',
    found:names=>`आपकी कुंडली में ${names} का संकेत मिला।`,
    visit:'दर्शन के लिए मंदिर और तीर्थ',
    travel:'यदि यात्रा करना चाहें तो ये तीर्थ देख सकते हैं',
    confirm:'यात्रा से पहले अनुष्ठान की व्यवस्था पूछ लें।',
    voiceVisit:title=>`आप ${title} जा सकते हैं।`,
    voiceTravel:title=>`यदि यात्रा करना चाहें तो आप ${title} जा सकते हैं।`
  },
  ml:{
    ask:'ഇപ്പോൾ ഏത് നഗരത്തിലോ ജില്ലയിലോ ആണ്? ജാതകത്തിൽ ഒരു ദോഷം സ്ഥിരീകരിച്ചാൽ, അതുമായി ബന്ധപ്പെട്ട ക്ഷേത്രം നിർദേശിക്കാം.',
    compare:'ക്ഷേത്ര നിർദേശം ലഭിക്കാൻ ഒരു ജ്യോതിഷിയുമായി ചാറ്റ് തുറന്ന് നിങ്ങളുടെ നഗരം പറയൂ.',
    again:'ആ നഗരമോ ജില്ലയോ കണ്ടെത്താനായില്ല. സംസ്ഥാനത്തിന്റെ പേര് കൂടി പറയാമോ?',
    locationDown:'ഇപ്പോൾ സ്ഥലം കണ്ടെത്താനായില്ല. അൽപ്പം കഴിഞ്ഞ് പേര് വീണ്ടും പറയാമോ?',
    birth:'ക്ഷേത്രം നിർദേശിക്കുന്നതിന് മുമ്പ്, പ്രൊഫൈലിൽ ജനനവിവരങ്ങൾ ചേർക്കൂ.'
  },
  te:{
    ask:'మీరు ఇప్పుడు ఏ పట్టణంలో లేదా జిల్లాలో ఉన్నారు? మీ జాతకంలో దోషం ఉన్నట్లు తేలితే, దానికి సంబంధించిన దేవాలయం సూచిస్తాను.',
    compare:'దేవాలయ సూచనల కోసం జ్యోతిషితో చాట్ తెరిచి మీ పట్టణం చెప్పండి.',
    again:'ఆ పట్టణం లేదా జిల్లా కనిపించలేదు. రాష్ట్రం పేరు కూడా చెబుతారా?',
    locationDown:'ప్రస్తుతం ఆ ప్రాంతాన్ని వెతకలేకపోయాను. కాసేపటికి పేరు మళ్లీ చెబుతారా?',
    birth:'దేవాలయం సూచించే ముందు, మీ జన్మ వివరాలను ప్రొఫైల్‌లో నమోదు చేయండి.'
  }
};

export function doshaRemedyRequest(question) {
  if (otherSubject.test(question)) return null;
  const named = doshaFindingOrder.filter(key=>topics[key].test(question));
  if (named.length && (remedy.test(question) || visit.test(question))) return named;
  if (remedy.test(question) && (chart.test(question) || genericRemedy.test(question))) return doshaFindingOrder;
  return null;
}

export function isDoshaLocationPrompt(reply) {
  return Object.values(copy).some(words=>[words.ask,words.again,words.locationDown].includes(reply));
}

export function doshaLocationTurn(question,history) {
  const last = history.at(-1);
  if (last?.role!=='assistant' || !isDoshaLocationPrompt(last.content)) return null;
  const place = question.trim().replace(/[.!?।]+$/u,'')
    .replace(/^(?:i (?:am|live|stay) (?:in|at|from) |i['’]m (?:in|at|from) |(?:my city is|currently in|from|near|in) |நான்\s+|मैं\s+|ഞാൻ\s+|నేను\s+)/iu,'')
    .replace(/\s+(?:இருக்கிறேன்|இருக்கேன்|வசிக்கிறேன்|में हूँ|से हूँ|में रहता हूँ|में रहती हूँ|ആണ്|താമസിക്കുന്നു|ఉన్నాను|ఉంటాను)$/u,'')
    .replace(/^(.{3,})(?:யில்|வில்|த்தில்)$/u,'$1')
    .trim();
  if (place.length<2 || place.length>90 || place.split(/\s+/u).length>8 ||
      !/^[\p{L}\p{M}\s,'’.-]+$/u.test(place) ||
      /\b(?:what|why|when|how|should|could|tell|explain|recommend|will|can|career|money|family|business|year|forget|stop|no|skip|today|temple)\b|எப்படி|என்ன|வேண்டாம்|சொல்லு|बताओ|नहीं|कैसे|क्या|എങ്ങനെ|എന്ത്|വേണ്ട|എപ്പോൾ|ఎలా|ఏమిటి|వద్దు|ఎప్పుడు/u.test(place.toLowerCase())) return null;
  for (let index=history.length-2;index>=0;index-=2) {
    const item = history[index];
    if (item?.role!=='user') return null;
    const keys = doshaRemedyRequest(item.content);
    if (keys) return {keys,place};
    if (history[index-1]?.role!=='assistant' || !isDoshaLocationPrompt(history[index-1].content)) return null;
  }
  return null;
}

const endpointByDosha = {pitru:'pitra_dosha_report',mangal:'manglik',kaalSarpa:'kalsarpa_details',sadeSati:'sadhesati_current_status'};
export const doshaCheckEndpoint = key => endpointByDosha[key];

export function doshaCheckStatus(key,data,checkedOn) {
  const result = (value,positive='present',negative='absent') => value===true ? positive : value===false ? negative : null;
  if (key==='pitru') return result(data?.is_pitri_dosha_present);
  if (key==='mangal') {
    if (data?.is_mars_manglik_cancelled===true) return data.is_present===true ? 'review' : 'cancelled';
    if (data?.is_present===true && data.is_mars_manglik_cancelled!==false) return 'review';
    return result(data?.is_present);
  }
  if (key==='kaalSarpa') {
    if (data?.present===true && !/^full(?:\s|$)/i.test(String(data.type ?? '').trim())) return 'review';
    return result(data?.present);
  }
  const date = String(data?.consideration_date ?? '').match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (!date || `${date[3]}-${date[2].padStart(2,'0')}-${date[1].padStart(2,'0')}`!==checkedOn) return null;
  return result(data.sadhesati_status,'active','inactive');
}

function distanceKm({lat,lon},[templeLat,templeLon]) {
  const radians = Math.PI/180;
  const dy = (templeLat-lat)*radians;
  const dx = (templeLon-lon)*radians;
  const a = Math.sin(dy/2)**2 + Math.cos(lat*radians)*Math.cos(templeLat*radians)*Math.sin(dx/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,a)));
}

export const doshaLocationReply = (kind,language) => copy[language][kind];

export function doshaChatReply({keys,statuses,location,language,voice}) {
  const words = copy[language];
  const uncertain = keys.some(key=>!statuses[key] || statuses[key]==='review');
  const matches = keys.filter(key=>needsDoshaRemedy(statuses[key])).map(key=>doshaFinding(key,statuses[key],language));
  if (!matches.length) return uncertain ? words.unavailable : words.noMatch;
  const groups = matches.map(finding=>finding.temples.map(temple=>({
    ...temple,finding,distance:distanceKm(location,temple.coordinates)
  })).sort((left,right)=>left.distance-right.distance));
  const candidates = groups.map(group=>group[0]).sort((left,right)=>left.distance-right.distance);
  const selected = (groups.length===1 ? groups[0] : candidates).slice(0,voice ? 1 : 2);
  const nearby = selected.filter(temple=>temple.distance<350);
  const places = nearby.length ? nearby : selected;
  if (voice) {
    const [{title,finding}] = places;
    return [words.found(finding.name),finding.remedies[0],(nearby.length ? words.voiceVisit : words.voiceTravel)(title)].join(' ');
  }
  const names = new Intl.ListFormat(language,{type:'conjunction'}).format(matches.map(finding=>finding.name));
  const visible = [...new Set(places.map(place=>place.finding))];
  const practices = visible.map(finding=>finding.remedies[0]).join('\n\n');
  const temples = places.map(({title,practice})=>`• ${title}\n${practice}`).join('\n\n');
  return [words.found(names),uncertain ? words.partial : '',practices,`## ${nearby.length ? words.visit : words.travel}\n${temples}`,words.confirm].filter(Boolean).join('\n\n');
}
