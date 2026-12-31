import { regionalBasicChart } from './basic-report-regional-copy.mjs';
import { annualChartReading, annualOverview, annualYear } from './annual-horoscope.mjs';
import { chartContext, dashaDate } from './ai-chat.mjs';
import { planetNames } from './kundli-timeline.mjs';
import { hindiPlanets } from './kundli-hindi.mjs';
import { prokeralaBirthParams, prokeralaGet } from './prokerala.mjs';

const topics = [
  { house:10, art:'shiva-annual' },
  { house:2, art:'wealth-perumal' },
  { house:7, art:'perumal-banner' },
  { house:6 }
];
const copy = {
  ml:{
    themes:['സ്വന്തം മുൻകൈ','വരുമാനവും ചെലവും','കഴിവുകളും ആശയവിനിമയവും','വീടും കുടുംബവും','സൃഷ്ടിപരതയും പഠനവും','ദിനചര്യയും ഉത്തരവാദിത്വങ്ങളും','പങ്കാളിത്തം','പങ്കിടുന്ന കടമകൾ','പഠനവും ദീർഘകാല ആസൂത്രണവും','തൊഴിലും ഉത്തരവാദിത്വവും','ബന്ധശൃംഖലയും ലക്ഷ്യങ്ങളും','വിശ്രമവും തയ്യാറെടുപ്പും'],
    topics:[
      ['തൊഴിലും ബിസിനസും','മൂന്ന് മാസത്തിലൊരിക്കൽ പുരോഗതി നോക്കാവുന്ന ഒരു തൊഴിൽലക്ഷ്യം തിരഞ്ഞെടുക്കുക. ദീർഘകാല ചുമതല ഏറ്റെടുക്കും മുമ്പ് പുതിയ ആശയത്തിന് ആവശ്യക്കാരുണ്ടോ എന്ന് പരിശോധിക്കുക.'],
      ['ധനവും സമ്പാദ്യവും','വരുമാനം, പതിവ് ചെലവ്, സമ്പാദ്യം എന്നിവ പ്രത്യേകം പരിശോധിക്കുക. പുതിയ സ്ഥിരച്ചെലവ് ഏറ്റെടുക്കും മുമ്പ് അടിയന്തര ആവശ്യങ്ങൾക്ക് പണം മാറ്റിവയ്ക്കുക.'],
      ['കുടുംബവും ബന്ധങ്ങളും','പങ്കിടുന്ന ഉത്തരവാദിത്വങ്ങൾ ആര് ഏറ്റെടുക്കുമെന്ന് സംസാരിക്കുക. കുടുംബവുമായി തുറന്നു സംസാരിക്കാൻ സമയം കണ്ടെത്തുക.'],
      ['ആരോഗ്യവും മനോഭാവവും','ജോലിഭാരം, വിശ്രമം, ദിനചര്യ എന്നിവ നിങ്ങളുടെ മനോഭാവത്തെ എങ്ങനെ സ്വാധീനിക്കുന്നു എന്ന് ശ്രദ്ധിക്കുക. തിരക്കേറിയ ആഴ്ചയ്ക്കു ശേഷം വിശ്രമത്തിന് സമയം മാറ്റിവയ്ക്കുക.']
    ],
    placement:(a,p,b,t)=>`നിങ്ങളുടെ ജനനജാതകത്തിലെ ${a}-ാം ഭാവത്തിന്റെ അധിപൻ ${p} ${b}-ാം ഭാവത്തിലാണ്. ഈ ജീവിതമേഖലയെ ${t} എന്ന വിഷയവുമായി പരമ്പരാഗത വായന ബന്ധിപ്പിക്കുന്നു.`,
    period:(h,t)=>`ഭുക്തിയുടെ അധിപൻ നിങ്ങളുടെ ജനനജാതകത്തിലെ ${h}-ാം ഭാവത്തിലാണ്. ഈ ഭാവത്തിന്റെ പരമ്പരാഗത വിഷയം ${t} ആണ്.`,
    timing:'2027-ലെ ദശയും ഭുക്തിയും',
    annual:'സൂര്യന്റെ തിരിച്ചുവരവും വാർഷിക ജാതകങ്ങളും', title:'വാർഷിക ജാതകം (വർഷഫലം)',
    source:'ജനനസ്ഥലത്തിന്റെ അടിസ്ഥാനത്തിൽ DivineAPI വാർഷിക ജാതകങ്ങൾ കണക്കാക്കുന്നു. സൂര്യന്റെ തിരിച്ചുവരവ് ആ സ്ഥലത്തെ പ്രാദേശിക സമയത്തിലാണ്.',
    boundary:'2027-ലെ സൂര്യന്റെ തിരിച്ചുവരവ്', periodOne:'2027-ലെ തിരിച്ചുവരവിന് മുമ്പ്', periodTwo:'2027-ലെ തിരിച്ചുവരവ് മുതൽ',
    intro:'2027-ൽ വരുന്ന വിംശോത്തരി ദശയും ഭുക്തിയും താഴെ നൽകിയിരിക്കുന്നു. തീയതികൾ 2027-ന്റെ പരിധിയിലാണ്. ഓരോ ഭുക്ത്യാധിപന്റെയും ജനനഭാവം സൂചിപ്പിക്കുന്ന വിഷയവും ചേർത്തിട്ടുണ്ട്.'
  },
  te:{
    themes:['వ్యక్తిగత చొరవ','ఆదాయం, ఖర్చు','నైపుణ్యాలు, సంభాషణ','ఇల్లు, కుటుంబం','సృజనాత్మకత, అభ్యాసం','రోజువారీ అలవాట్లు, బాధ్యతలు','భాగస్వామ్యం','ఉమ్మడి బాధ్యతలు','చదువు, దీర్ఘకాల ప్రణాళికలు','వృత్తి, బాధ్యత','పరిచయాలు, లక్ష్యాలు','విశ్రాంతి, సన్నద్ధత'],
    topics:[
      ['వృత్తి, వ్యాపారం','మూడు నెలలకు ఒకసారి పురోగతిని చూసుకోగల వృత్తి లక్ష్యాన్ని ఎంచుకోండి. దీర్ఘకాల బాధ్యత తీసుకునే ముందు కొత్త ఆలోచనకు అవసరం ఉందో తెలుసుకోండి.'],
      ['ధనం, పొదుపు','ఆదాయం, క్రమమైన ఖర్చులు, పొదుపును విడిగా సమీక్షించండి. కొత్త స్థిర ఖర్చుకు అంగీకరించే ముందు అత్యవసర అవసరాలకు కొంత పక్కన పెట్టండి.'],
      ['కుటుంబం, సంబంధాలు','ఉమ్మడి బాధ్యతలు ఎవరు చేపట్టాలో మాట్లాడుకోండి. కుటుంబంతో మనసు విప్పి మాట్లాడేందుకు సమయం కేటాయించండి.'],
      ['ఆరోగ్యం, మనోభావాలు','పని ఒత్తిడి, విశ్రాంతి, రోజువారీ అలవాట్లు మీ మనోభావాలపై ఎలా ప్రభావం చూపుతున్నాయో గమనించండి. తీరికలేని వారం తర్వాత విశ్రాంతికి సమయం ఇవ్వండి.']
    ],
    placement:(a,p,b,t)=>`మీ జన్మ జాతకంలో ${a}వ భావాధిపతి ${p} ${b}వ భావంలో ఉన్నారు. సంప్రదాయ విశ్లేషణ ఈ జీవిత రంగాన్ని ${t} అనే అంశంతో ముడిపెడుతుంది.`,
    period:(h,t)=>`అంతర్దశ అధిపతి మీ జన్మ జాతకంలో ${h}వ భావంలో ఉన్నారు. సంప్రదాయం ప్రకారం ఈ భావానికి సంబంధించిన అంశం ${t}.`,
    timing:'2027 దశ, అంతర్దశలు',
    annual:'సూర్యుని పునరాగమనం, వార్షిక జాతకాలు', title:'వార్షిక జాతకం (వర్షఫలం)',
    source:'జన్మస్థలం ఆధారంగా DivineAPI వార్షిక జాతకాలను లెక్కిస్తుంది. సూర్యుని పునరాగమనం ఆ ప్రదేశపు స్థానిక సమయంలో చూపించబడుతుంది.',
    boundary:'2027 సూర్యుని పునరాగమనం', periodOne:'2027 పునరాగమనానికి ముందు', periodTwo:'2027 పునరాగమనం నుంచి',
    intro:'2027లో వచ్చే వింశోత్తరి దశ, అంతర్దశలను కింద చూడండి. తేదీలు 2027 పరిధిలో చూపించాం. ప్రతి అంతర్దశ అధిపతి జన్మ భావం సూచించే అంశాన్ని కూడా ఇచ్చాం.'
  },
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
    annual:'Solar return and annual charts', title:'Varshphal (annual chart)',
    source:'DivineAPI calculates the annual charts using the birth location. The solar return is shown in that location’s local time.',
    boundary:'2027 solar return', periodOne:'Before the 2027 solar return', periodTwo:'From the 2027 solar return',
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
    annual:'சூரியத் திருப்பமும் வருட ஜாதகங்களும்', title:'வருட ஜாதகம் (வர்ஷபலன்)',
    source:'பிறந்த இடத்தின் அடிப்படையில் DivineAPI வருட ஜாதகங்களைக் கணக்கிடுகிறது. சூரியத் திருப்பம் அந்த இடத்தின் உள்ளூர் நேரத்தில் காட்டப்படுகிறது.',
    boundary:'2027 சூரியத் திருப்பம்', periodOne:'2027 சூரியத் திருப்பத்துக்கு முன்', periodTwo:'2027 சூரியத் திருப்பத்திலிருந்து',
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
    annual:'सौर वापसी और वार्षिक कुंडलियाँ', title:'वर्षफल की कुंडली',
    source:'DivineAPI जन्म स्थान के आधार पर वार्षिक कुंडलियों की गणना करता है। सौर वापसी का समय उसी स्थान के स्थानीय समय में दिया गया है।',
    boundary:'2027 की सौर वापसी', periodOne:'2027 की सौर वापसी से पहले', periodTwo:'2027 की सौर वापसी से आगे',
    intro:'यहाँ 2027 में आने वाली विंशोत्तरी दशा और अंतर्दशा दी गई हैं। तारीखें कैलेंडर वर्ष के भीतर दिखाई गई हैं। साथ में अंतर्दशा स्वामी के जन्म भाव का पारंपरिक विषय दिया गया है।'
  }
};

export function vedicAnnualPhases(phases,language,name,birthTopics) {
  const text = copy[language];
  const format = new Intl.DateTimeFormat(`${language}-IN`,{day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'UTC'});
  const boundary = phases.at(-1).start;
  const readings = phases.map(phase=>({
    ...annualChartReading(phase,language),
    label:phase.start===boundary ? text.periodTwo : text.periodOne
  }));
  return {
    charts:readings.map(phase=>({name,rows:phase.rows,ascendant:phase.rows[0].sign,title:text.title,subtitle:phase.label})),
    topics:[{
      title:text.annual,paragraphs:[annualOverview(language),text.source,`${text.boundary} · ${format.format(new Date(boundary+'Z'))}`]
    },...readings[0].sections.map(({heading},index)=>({
      title:heading,art:topics[index]?.art,paragraphs:[
        ...(birthTopics[index]?.paragraphs.slice(0,1) ?? []),
        ...readings.flatMap(phase=>{
          const reading=phase.sections[index];
          return [`${phase.label}. ${reading.text}`,reading.evidence];
        }),
        readings[0].sections[index].action
      ]
    }))]
  };
}

export async function vedicAnnualReading(chart,birth,language,env,request) {
  const text = copy[language];
  const localPlanet = name=>regionalBasicChart[language]?.terms[name] ?? {ta:planetNames,hi:hindiPlanets}[language]?.[name] ?? name;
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
