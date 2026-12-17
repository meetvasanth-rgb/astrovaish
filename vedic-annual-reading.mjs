import { annualYear } from './annual-horoscope.mjs';
import { chartContext, dashaDate } from './ai-chat.mjs';
import { planetNames } from './kundli-timeline.mjs';
import { hindiPlanets } from './kundli-hindi.mjs';
import { prokeralaBirthParams, prokeralaGet } from './prokerala.mjs';

const topics = [
  { house:10, art:'shiva-annual' },
  { house:2, art:'wealth' },
  { house:7, art:'perumal-banner' },
  { house:6 }
];
const copy = {
  en: {
    themes:['personal initiative','income and spending','skills and communication','home and family','creativity and learning','routines and responsibilities','partnerships','shared obligations','study and long-term plans','career and responsibility','networks and goals','rest and preparation'],
    topics:[
      ['Work & business','Choose a work goal you can review every three months. Test demand for new ideas before taking on long-term commitments.'],
      ['Money','Review incoming payments, regular expenses and savings separately. Set a reserve before agreeing to another fixed cost.'],
      ['Family & relationships','Discuss who will take on shared responsibilities and agree on time for family conversations.'],
      ['Health & emotions','Review how workload, rest and daily routines affect how you feel. Give yourself time to recover after especially demanding weeks.']
    ],
    placement:(a,p,b,t)=>`In your birth chart, ${p} rules house ${a} and sits in house ${b}. The traditional reading links this area of life with ${t}.`,
    period:(h,t)=>`The Bhukti lord is in house ${h} of your birth chart. The traditional focus is ${t}.`,
    timing:'2027 Dasha and Bhukti',
    intro:'These are the Vimshottari periods that overlap 2027. Dates are shown within the calendar year. The birth-chart placement of each Bhukti lord gives its traditional focus.'
  },
  ta: {
    themes:['சுய முயற்சி','வருமானமும் செலவும்','திறமையும் தொடர்பும்','வீடும் குடும்பமும்','படைப்பாற்றலும் கற்றலும்','அன்றாட வழக்கங்களும் பொறுப்புகளும்','கூட்டுறவு','பகிர்ந்த கடமைகள்','கல்வியும் நீண்டகாலத் திட்டங்களும்','தொழிலும் பொறுப்பும்','நட்பும் இலக்குகளும்','ஓய்வும் ஆயத்தமும்'],
    topics:[
      ['பணியும் தொழிலும்','மூன்று மாதங்களுக்கு ஒருமுறை பரிசீலிக்கக்கூடிய ஒரு தொழில் இலக்கைத் தேர்ந்தெடுங்கள். நீண்டகாலப் பொறுப்பு ஏற்கும் முன் புதிய யோசனைக்குத் தேவை உள்ளதா என்று பாருங்கள்.'],
      ['பணமும் சேமிப்பும்','வரவு, வழக்கமான செலவு, சேமிப்பு ஆகியவற்றைத் தனித்தனியாகப் பாருங்கள். புதிய நிரந்தரச் செலவுக்கு முன் அவசரத் தேவைக்கான தொகையை ஒதுக்குங்கள்.'],
      ['குடும்பமும் உறவுகளும்','வீட்டுப் பொறுப்புகளை யார் கவனிப்பது என்று பேசி முடிவு செய்யுங்கள். குடும்பத்துடன் பேசுவதற்கென நேரம் ஒதுக்குங்கள்.'],
      ['உடல்நலமும் மனநிலையும்','வேலைப்பளு, ஓய்வு, அன்றாட வழக்கம் ஆகியவை உங்கள் மனநிலையை எப்படி பாதிக்கின்றன என்று கவனியுங்கள். கடினமான வாரங்களுக்குப் பின் ஓய்வுக்கு நேரம் ஒதுக்குங்கள்.']
    ],
    placement:(a,p,b,t)=>`உங்கள் பிறப்பு ஜாதகத்தில் ${a}-ஆம் பாவத்தின் அதிபதி ${p}, ${b}-ஆம் பாவத்தில் இருக்கிறார். மரபுப்படி இந்தப் பகுதியுடன் தொடர்புடையவை ${t}.`,
    period:(h,t)=>`புத்தி அதிபதி உங்கள் பிறப்பு ஜாதகத்தில் ${h}-ஆம் பாவத்தில் இருக்கிறார். மரபுப்படி கவனம் பெறுபவை ${t}.`,
    timing:'2027 தசையும் புத்தியும்',
    intro:'2027-இல் வரும் விம்சோத்தரி தசை மற்றும் புத்திக் காலங்கள் இங்கே தரப்பட்டுள்ளன. தேதிகள் இந்த ஆண்டுக்குள் காட்டப்பட்டுள்ளன. புத்தி அதிபதியின் பிறப்புப் பாவம் குறிக்கும் கருப்பொருளும் தரப்பட்டுள்ளது.'
  },
  hi: {
    themes:['अपनी पहल','आय और खर्च','कौशल और संवाद','घर और परिवार','रचनात्मकता और सीख','दिनचर्या और ज़िम्मेदारियाँ','साझेदारी','साझी ज़िम्मेदारियाँ','अध्ययन और दीर्घकालीन योजनाएँ','करियर और ज़िम्मेदारी','संपर्क और लक्ष्य','विश्राम और तैयारी'],
    topics:[
      ['काम और व्यवसाय','काम का ऐसा लक्ष्य चुनें जिसकी हर तीन महीने में समीक्षा कर सकें। लंबी प्रतिबद्धता से पहले नए विचार की माँग परखें।'],
      ['धन','आमदनी, नियमित खर्च और बचत की अलग-अलग समीक्षा करें। किसी नए तय खर्च से पहले आपातकाल के लिए धन अलग रखें।'],
      ['परिवार और रिश्ते','तय करें कि साझा ज़िम्मेदारियाँ कौन संभालेगा। परिवार के साथ बातचीत के लिए समय रखें।'],
      ['स्वास्थ्य और भावनाएँ','ध्यान दें कि काम का बोझ, आराम और दिनचर्या आपके मन पर कैसा असर डालते हैं। व्यस्त सप्ताह के बाद आराम के लिए समय रखें।']
    ],
    placement:(a,p,b,t)=>`आपकी जन्म कुंडली में भाव ${a} के स्वामी ${p} भाव ${b} में हैं। पारंपरिक व्याख्या इस विषय को ${t} से जोड़ती है।`,
    period:(h,t)=>`अंतर्दशा के स्वामी आपकी जन्म कुंडली में भाव ${h} में हैं। इस भाव का पारंपरिक विषय है ${t}।`,
    timing:'2027 की दशा और अंतर्दशा',
    intro:'यहाँ 2027 में आने वाली विंशोत्तरी दशा और अंतर्दशा दी गई हैं। तारीखें कैलेंडर वर्ष के भीतर दिखाई गई हैं। साथ में अंतर्दशा स्वामी के जन्म भाव का पारंपरिक विषय दिया गया है।'
  }
};

export async function vedicAnnualReading(chart,birth,language,env,request) {
  const text = copy[language];
  const localPlanet = name=>({ta:planetNames,hi:hindiPlanets}[language]?.[name] ?? name);
  const {derived_vedic_chart:{houses},natal_planets:planets} = chartContext(chart.rows);
  const result = await prokeralaGet('astrology/dasha-periods',prokeralaBirthParams(birth),env,request);
  const start = Date.UTC(annualYear,0,1), end = Date.UTC(annualYear+1,0,1);
  const periods = (result.data?.dasha_periods ?? []).flatMap(major=>(major.antardasha ?? []).flatMap(minor=>{
    const from = dashaDate(minor.start), to = dashaDate(minor.end);
    if (!(from < to && from < end && to > start)) return [];
    const house = planets.find(planet=>planet.planet===minor.name)?.house;
    if (!house || !Object.hasOwn(planetNames,major.name)) throw new Error('The 2027 Dasha placements could not be verified.');
    return [{major:major.name,minor:minor.name,house,from:Math.max(from,start),to:Math.min(to,end)}];
  })).sort((a,b)=>a.from-b.from);
  if (periods[0]?.from!==start || periods.at(-1)?.to!==end ||
      periods.some((period,index)=>index>0&&period.from!==periods[index-1].to)) {
    throw new Error('The complete 2027 Dasha schedule could not be verified.');
  }
  const dates = new Intl.DateTimeFormat(`${language}-IN`,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  return {
    topics:topics.map(({house,art},index)=>{
      const {lord,lord_house:placement} = houses[house-1];
      return {title:text.topics[index][0],art,paragraphs:[
        text.placement(house,localPlanet(lord),placement,text.themes[placement-1]),text.topics[index][1]
      ]};
    }),
    timing:{
      title:text.timing,intro:text.intro,
      periods:periods.map(period=>({
        title:`${localPlanet(period.major)} / ${localPlanet(period.minor)}`,
        date:`${dates.format(period.from)} – ${dates.format(period.to===end ? end-86_400_000 : period.to)}`,
        description:text.period(period.house,text.themes[period.house-1])
      }))
    }
  };
}
