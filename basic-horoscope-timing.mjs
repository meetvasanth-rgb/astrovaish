import { localPoruthamValue } from './porutham-report-copy.mjs';
import { regionalTimingCopy } from './basic-horoscope-regional-chart-copy.mjs';

const api = 'https://astroapi-3.divineapi.com/indian-api';
const signs = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const copy = {
  ...regionalTimingCopy,
  en:{
    locale:'en-IN',label:'Your next key period',
    basis:(sun,sunHouse,jupiter,jupiterHouse)=>`From your natal Moon, the Sun enters ${sun} (house ${sunHouse}). At the start of this period, Jupiter is in ${jupiter} (house ${jupiterHouse}).`,
    readings:[
      'Choose one priority you can lead yourself. Set a clear first step and a date to review progress.',
      'Review what is due in and what is due out. Set a limit before agreeing to a new expense.',
      'Pick one conversation, proposal or skill you have been putting off. Give it a specific deadline.',
      'Set aside time for a home or family matter. Agree together on one change to the weekly routine.',
      'Make room for a creative idea, a lesson or time with children. Start with something you can finish.',
      'Clear a recurring task that takes up too much time. Assign it a regular slot and track what gets done.',
      'Before committing to an agreement, spell out what each person will do and when you will check in.',
      'Review shared expenses and outstanding obligations. Write down who is responsible for each payment.',
      'Choose one area of study or a trip worth planning. Put the time and cost on paper first.',
      'Pick one work result you want to be known for. Agree on the deliverable and who needs to see it.',
      'Reconnect with one person who knows your work. Ask for a specific introduction or piece of advice.',
      'Keep space between commitments. Review recurring costs and protect time for rest or focused work.'
    ]
  },
  ta:{
    locale:'ta-IN',label:'உங்கள் அடுத்த முக்கிய காலம்',
    basis:(sun,sunHouse,jupiter,jupiterHouse)=>`உங்கள் ஜென்ம ராசியிலிருந்து ${sunHouse}-ஆம் பாவமான ${sun} ராசிக்குச் சூரியன் பெயர்கிறார். இந்தக் காலத்தின் தொடக்கத்தில் குரு ${jupiterHouse}-ஆம் பாவமான ${jupiter} ராசியில் இருக்கிறார்.`,
    readings:[
      'நீங்களே முன்னின்று செய்ய வேண்டிய ஒரு பணியைத் தேர்ந்தெடுங்கள். முதல் படியையும் முன்னேற்றத்தைப் பார்க்கும் தேதியையும் குறித்துக்கொள்ளுங்கள்.',
      'வர வேண்டிய தொகையையும் செலுத்த வேண்டிய தொகையையும் கணக்கிடுங்கள். புதிய செலவை ஏற்கும் முன் அதற்கு ஓர் அளவை நிர்ணயியுங்கள்.',
      'தள்ளிப்போட்ட உரையாடல், முன்மொழிவு அல்லது பயிற்சியில் ஒன்றைத் தேர்ந்தெடுங்கள். அதை முடிக்கத் தேதி குறியுங்கள்.',
      'வீடு அல்லது குடும்பம் தொடர்பான ஒரு விஷயத்துக்கு நேரம் ஒதுக்குங்கள். வார வழக்கத்தில் செய்ய வேண்டிய ஒரு மாற்றத்தைக் குடும்பத்துடன் பேசி முடிவெடுங்கள்.',
      'படைப்பு, கற்றல் அல்லது குழந்தைகளுடன் செலவிடும் நேரத்துக்கு இடம் கொடுங்கள். முடிக்கக்கூடிய ஒரு சிறு செயலில் தொடங்குங்கள்.',
      'நேரத்தை அதிகமாக எடுத்துக்கொள்ளும் தொடர் பணியை அடையாளம் காணுங்கள். அதற்கு ஒரு நிரந்தர நேரம் வைத்து, முடித்தவற்றைப் பதிவு செய்யுங்கள்.',
      'புதிய ஒப்பந்தத்துக்கு முன், யார் என்ன செய்ய வேண்டும், எப்போது மீண்டும் பேச வேண்டும் என்பதைத் தெளிவுபடுத்துங்கள்.',
      'கூட்டுச் செலவுகளையும் நிலுவைத் தொகைகளையும் பாருங்கள். ஒவ்வொரு தொகையையும் செலுத்த வேண்டியது யார் என்று எழுதி வையுங்கள்.',
      'கற்க வேண்டிய ஒரு விஷயத்தையோ திட்டமிட வேண்டிய ஒரு பயணத்தையோ தேர்ந்தெடுங்கள். அதற்கான நேரத்தையும் செலவையும் முதலில் கணக்கிடுங்கள்.',
      'உங்கள் பணியில் வெளிப்படையாகத் தெரிய வேண்டிய ஒரு முடிவைத் தேர்ந்தெடுங்கள். எதை முடிக்க வேண்டும், யாரிடம் காட்ட வேண்டும் என்பதைத் தீர்மானியுங்கள்.',
      'உங்கள் வேலையை அறிந்த ஒருவருடன் மீண்டும் தொடர்புகொள்ளுங்கள். ஒரு குறிப்பிட்ட அறிமுகத்தையோ ஆலோசனையையோ கேளுங்கள்.',
      'பொறுப்புகளுக்கு இடையில் சிறிது நேரம் விடுங்கள். தொடர்ச்சியான செலவுகளைப் பார்த்து, ஓய்வுக்கும் கவனம் தேவைப்படும் பணிக்கும் நேரம் ஒதுக்குங்கள்.'
    ]
  },
  hi:{
    locale:'hi-IN',label:'आपका अगला अहम समय',
    basis:(sun,sunHouse,jupiter,jupiterHouse)=>`आपकी जन्म चंद्र राशि से सूर्य ${sun} राशि के ${sunHouse}वें भाव में प्रवेश करता है। इस अवधि की शुरुआत में गुरु ${jupiterHouse}वें भाव की ${jupiter} राशि में है।`,
    readings:[
      'एक ऐसा काम चुनें जिसकी पहल आप खुद कर सकें। पहला कदम और प्रगति देखने की तारीख तय करें।',
      'आने और जाने वाले पैसों का हिसाब देखें। नया खर्च स्वीकार करने से पहले उसकी सीमा तय करें।',
      'टाली हुई किसी बातचीत, प्रस्ताव या अभ्यास को चुनें। उसे पूरा करने की तारीख तय करें।',
      'घर या परिवार के एक विषय के लिए समय रखें। हफ्ते की दिनचर्या में एक बदलाव मिलकर तय करें।',
      'रचनात्मक काम, सीखने या बच्चों के साथ समय के लिए जगह रखें। ऐसा छोटा काम चुनें जिसे पूरा कर सकें।',
      'बार-बार समय लेने वाले काम को पहचानें। उसके लिए तय समय रखें और पूरा किया काम लिखें।',
      'समझौता करने से पहले साफ़ करें कि कौन क्या करेगा और दोबारा बात कब होगी।',
      'साझे खर्च और बकाया रकम देखें। हर भुगतान की ज़िम्मेदारी किसकी है, इसे लिख लें।',
      'पढ़ाई का एक विषय या योजना बनाने लायक एक यात्रा चुनें। पहले समय और खर्च का हिसाब लगाएँ।',
      'काम का एक ऐसा नतीजा चुनें जिसे आप सामने लाना चाहते हैं। तय करें कि क्या पूरा करना है और किसे दिखाना है।',
      'अपने काम से परिचित किसी व्यक्ति से दोबारा बात करें। उनसे कोई खास परिचय या सलाह माँगें।',
      'ज़िम्मेदारियों के बीच थोड़ा समय रखें। नियमित खर्च देखें और आराम या ध्यान से काम करने के लिए समय निकालें।'
    ]
  }
};

function parseIngress(entry,offset) {
  const {datetime,sign_no} = entry ?? {};
  if (typeof datetime!=='string' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(datetime) ||
      !Number.isInteger(Number(sign_no)) || !signs[Number(sign_no)-1]) return null;
  const iso = datetime.replace(' ','T')+'.000Z';
  const wallTime = new Date(iso);
  if (!Number.isFinite(wallTime.getTime()) || wallTime.toISOString()!==iso) return null;
  return {instant:wallTime.getTime()-offset,sign:signs[Number(sign_no)-1]};
}

export async function basicHoroscopeTiming(profile,language,chart,{env,request,now=new Date()}) {
  const {birth} = profile;
  const offset = birth.tzone*3_600_000;
  const calendar = new Date(now.getTime()+offset);
  const common = {api_key:env.DIVINEAPI_VEDIC_API_KEY?.trim(),place:birth.place,
    lat:birth.lat,lon:birth.lon,tzone:birth.tzone,lan:'en'};
  async function call(path,fields) {
    const body = new FormData();
    for (const [key,value] of Object.entries({...common,...fields})) body.set(key,String(value));
    const res = await request(api+path,{method:'POST',redirect:'error',body,
      headers:{Authorization:'Bearer '+env.DIVINEAPI_VEDIC_ACCESS_TOKEN?.trim(),Accept:'application/json'}});
    if (!res.ok) throw new Error('Transit API unavailable.');
    const result = await res.json();
    if (Number(result?.success)!==1) throw new Error('Transit API request failed.');
    return result.data;
  }
  async function monthIngress(ahead) {
    const month = new Date(Date.UTC(calendar.getUTCFullYear(),calendar.getUTCMonth()+ahead,1));
    const data = await call('/v2/grah-gochar/sun',{year:month.getUTCFullYear(),month:month.getUTCMonth()+1});
    const ingresses = Array.isArray(data?.transit) ? data.transit : [];
    const valid = ingresses.map(entry=>parseIngress(entry,offset)).filter(Boolean);
    if (valid.length!==1) throw new Error('Expected one solar ingress per month.');
    const day = new Date(valid[0].instant+offset);
    if (day.getUTCMonth()!==month.getUTCMonth() || day.getUTCFullYear()!==month.getUTCFullYear()) {
      throw new Error('Solar ingress outside the requested month.');
    }
    return valid[0];
  }
  const [current,next] = await Promise.all([monthIngress(0),monthIngress(1)]);
  const [start,end] = current.instant>=now.getTime() ? [current,next] : [next,await monthIngress(2)];
  const elapsed = end.instant-start.instant;
  if (elapsed<27*86_400_000 || elapsed>33*86_400_000 ||
      start.sign!==signs[(signs.indexOf(end.sign)+11)%12]) throw new Error('Invalid next solar period.');

  // Check the new sign shortly after ingress so minute rounding does not select the prior sign.
  const transitTime = new Date(start.instant+offset+3_600_000);
  const data = await call('/v1/kundli-transit/moon',{
    full_name:profile.name,gender:profile.gender,day:birth.day,month:birth.month,year:birth.year,hour:birth.hour,min:birth.min,sec:0,
    transit_year:transitTime.getUTCFullYear(),transit_month:transitTime.getUTCMonth()+1,transit_day:transitTime.getUTCDate(),
    transit_hour:transitTime.getUTCHours(),transit_min:transitTime.getUTCMinutes(),transit_sec:transitTime.getUTCSeconds()
  });
  const rows = data?.table_data;
  if (!Array.isArray(rows)) throw new Error('Missing Moon-relative transit table.');
  const sun = rows.find(row=>row.name==='Sun');
  const jupiter = rows.find(row=>row.name==='Jupiter');
  const moonIndex = signs.indexOf(chart.rows.find(row=>row.name==='Moon')?.sign);
  function verifiedHouse(planet) {
    const sign = signs.indexOf(planet?.sign);
    const house = Number(planet?.house);
    return sign>=0 && moonIndex>=0 && house===((sign-moonIndex+12)%12)+1 ? house : 0;
  }
  const sunHouse = verifiedHouse(sun);
  const jupiterHouse = verifiedHouse(jupiter);
  if (sun?.sign!==start.sign || !sunHouse || !jupiterHouse) throw new Error('Transit and natal Moon positions do not align.');
  const text = copy[language];
  const formatter = new Intl.DateTimeFormat(text.locale,{
    timeZone:birth.timeZone ?? 'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'
  });
  const formattedDates = formatter.formatRange(new Date(start.instant),new Date(end.instant));
  const dates = regionalTimingCopy[language] ? formattedDates.replace(/[\u2009\u202f]/gu,' ') : formattedDates;
  return {
    label:text.label,dates,startsAt:new Date(start.instant).toISOString(),endsAt:new Date(end.instant).toISOString(),
    reading:text.readings[sunHouse-1],basis:text.basis(localPoruthamValue(sun.sign,language),sunHouse,
      localPoruthamValue(jupiter.sign,language),jupiterHouse)
  };
}
