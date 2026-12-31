import {annualYear} from './annual-horoscope.mjs';
import {planetNames} from './kundli-timeline.mjs';
import {hindiPlanets} from './kundli-hindi.mjs';
import {regionalBasicChart} from './basic-report-regional-copy.mjs';
import {annualNorthTemple,annualTempleRegionNote} from './annual-north-temples.mjs';

// Navagraha associations and locations are documented by the district tourism council.
// These are optional devotional destinations, not findings of a dosha.
const source='https://thanjavurtourism.org/places-of-worships/';
const languages=['en','ta','hi','ml','te'];
const temples={
  Sun:['Suryanar Temple, Suryanarkoil, Tamil Nadu','சூரியனார் கோயில், சூரியனார்கோவில், தமிழ்நாடு','सूर्यनार मंदिर, सूर्यनारकोइल, तमिलनाडु','സൂര്യനാർ ക്ഷേത്രം, സൂര്യനാർകോവിൽ, തമിഴ്നാട്','సూర్యనార్ ఆలయం, సూర్యనార్‌కోవిల్, తమిళనాడు'],
  Moon:['Kailasanathar Temple, Thingalur, Tamil Nadu','கைலாசநாதர் கோயில், திங்களூர், தமிழ்நாடு','कैलासनाथर मंदिर, तिंगलूर, तमिलनाडु','കൈലാസനാഥർ ക്ഷേത്രം, തിങ്കളൂർ, തമിഴ്നാട്','కైలాసనాథర్ ఆలయం, తింగళూరు, తమిళనాడు'],
  Mars:['Vaitheeswaran Koil, Mayiladuthurai, Tamil Nadu','வைத்தீஸ்வரன் கோயில், மயிலாடுதுறை, தமிழ்நாடு','वैथीश्वरन कोइल, मयिलाडुतुरै, तमिलनाडु','വൈത്തീശ്വരൻ കോവിൽ, മയിലാടുതുറ, തമിഴ്നാട്','వైతీశ్వరన్ కోయిల్, మయిలాడుతురై, తమిళనాడు'],
  Mercury:['Swetharanyeswarar Temple, Thiruvenkadu, Tamil Nadu','சுவேதாரண்யேஸ்வரர் கோயில், திருவெண்காடு, தமிழ்நாடு','श्वेतारण्येश्वर मंदिर, तिरुवेंकाडु, तमिलनाडु','ശ്വേതാരണ്യേശ്വരർ ക്ഷേത്രം, തിരുവെൺകാട്, തമിഴ്നാട്','శ్వేతారణ్యేశ్వర ఆలయం, తిరువెణ్కాడు, తమిళనాడు'],
  Jupiter:['Apatsahayeswarar Guru Temple, Alangudi, Tamil Nadu','ஆபத்சகாயேஸ்வரர் குரு ஸ்தலம், ஆலங்குடி, தமிழ்நாடு','आपत्सहायेश्वर गुरु मंदिर, आलंगुडी, तमिलनाडु','ആപത്സഹായേശ്വരർ ഗുരുസ്ഥലം, ആലങ്കുടി, തമിഴ്നാട്','ఆపత్సహాయేశ్వర గురు క్షేత్రం, ఆలంగుడి, తమిళనాడు'],
  Venus:['Agniswarar Temple, Kanjanur, Tamil Nadu','அக்னீஸ்வரர் கோயில், கஞ்சனூர், தமிழ்நாடு','अग्नीश्वर मंदिर, कंजनूर, तमिलनाडु','അഗ്നീശ്വരർ ക്ഷേത്രം, കഞ്ചനൂർ, തമിഴ്നാട്','అగ్నీశ్వర ఆలయం, కంజనూరు, తమిళనాడు'],
  Saturn:['Dharbaranyeswarar Saneeswaran Temple, Thirunallar, Puducherry','தர்பாரண்யேஸ்வரர் சனீஸ்வரன் கோயில், திருநள்ளாறு, புதுச்சேரி','दर्भारण्येश्वर शनीश्वर मंदिर, तिरुनल्लार, पुदुचेरी','ദർഭാരണ്യേശ്വരർ ശനീശ്വര ക്ഷേത്രം, തിരുനള്ളാർ, പുതുച്ചേരി','దర్భారణ్యేశ్వర శనీశ్వర ఆలయం, తిరునల్లారు, పుదుచ్చేరి'],
  Rahu:['Naganathaswamy Rahu Temple, Thirunageswaram, Tamil Nadu','நாகநாதசுவாமி ராகு ஸ்தலம், திருநாகேஸ்வரம், தமிழ்நாடு','नागनाथस्वामी राहु मंदिर, तिरुनागेश्वरम, तमिलनाडु','നാഗനാഥസ്വാമി രാഹുസ്ഥലം, തിരുനാഗേശ്വരം, തമിഴ്നാട്','నాగనాథస్వామి రాహు క్షేత్రం, తిరునాగేశ్వరం, తమిళనాడు'],
  Ketu:['Naganathaswamy Ketu Temple, Keezhaperumpallam, Tamil Nadu','நாகநாதசுவாமி கேது ஸ்தலம், கீழப்பெரும்பள்ளம், தமிழ்நாடு','नागनाथस्वामी केतु मंदिर, कीलपेरुम्पल्लम, तमिलनाडु','നാഗനാഥസ്വാമി കേതുസ്ഥലം, കീഴ്പ്പെരുമ്പള്ളം, തമിഴ്നാട്','నాగనాథస్వామి కేతు క్షేత్రం, కీళపెరుంపళ్లం, తమిళనాడు']
};
const copy={
  en:['2027 Dasha–Bhukti dates and temples','The dates below show the portion of each Bhukti within 2027. Temple visits are optional devotional practices associated with the period’s ruling planets.','Temples to visit'],
  ta:['2027 தசை - புத்தித் தேதிகளும் கோயில்களும்','ஒவ்வொரு புத்தியும் 2027-இல் நடைபெறும் தேதிகள் கீழே தரப்பட்டுள்ளன. அந்தக் காலத்தின் அதிபதிகளுடன் தொடர்புடைய கோயில் தரிசனம் உங்கள் விருப்பத்திற்குரியது.','செல்லக்கூடிய கோயில்கள்'],
  hi:['2027 दशा–अंतर्दशा की तिथियाँ और मंदिर','नीचे प्रत्येक अंतर्दशा का 2027 में आने वाला भाग दिया गया है। अवधि के स्वामी ग्रहों से जुड़े मंदिरों में दर्शन आपकी इच्छा पर निर्भर है।','दर्शन के लिए मंदिर'],
  ml:['2027 ദശാ-ഭുക്തി തീയതികളും ക്ഷേത്രങ്ങളും','ഓരോ ഭുക്തിയുടെയും 2027-ൽ വരുന്ന തീയതികളാണ് താഴെ. കാലാധിപന്മാരുമായി ബന്ധപ്പെട്ട ക്ഷേത്രദർശനം നിങ്ങളുടെ ഇഷ്ടപ്രകാരമുള്ള ഭക്തിചര്യയാണ്.','ദർശിക്കാവുന്ന ക്ഷേത്രങ്ങൾ'],
  te:['2027 దశ-అంతర్దశ తేదీలు, ఆలయాలు','ప్రతి అంతర్దశలో 2027లో వచ్చే తేదీలు కింద ఉన్నాయి. కాలాధిపతులకు సంబంధించిన ఆలయ దర్శనం మీ ఇష్టానుసారం చేసే భక్తి ఆచారం.','దర్శించదగిన ఆలయాలు']
};
const errorMessage='The complete 2027 Dasha schedule could not be verified.';
function day(value) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value??''))return NaN;
  const parsed=Date.parse(value+'T00:00:00Z');
  return Number.isFinite(parsed)&&new Date(parsed).toISOString().slice(0,10)===value?parsed:NaN;
}

export function buildAnnualDashaTiming(data,profile,language) {
  const index=languages.indexOf(language);
  if(index<0)throw new Error('The report language is unavailable.');
  const {birth}=profile;
  const date=String(data?.date??'').split('-').map(Number);
  const time=String(data?.time??'').split(':').map(Number);
  if(String(date)!==String([birth.year,birth.month,birth.day]) || time[0]!==birth.hour || time[1]!==birth.min)throw new Error(errorMessage);
  const first=Date.UTC(annualYear,0,1),last=Date.UTC(annualYear+1,0,1);
  const periods=Object.entries(data?.maha_dasha??{}).flatMap(([major,period])=>
    Object.entries(period.antar_dasha??{}).flatMap(([minor,part])=>{
      const from=day(part.start_time),to=day(part.end_time);
      if(!(from<to && from<last && to>first))return [];
      if(!temples[major]||!temples[minor])throw new Error(errorMessage);
      return [{major,minor,from:Math.max(from,first),until:Math.min(to,last)}];
    })).sort((a,b)=>a.from-b.from);
  if(periods[0]?.from!==first || periods.at(-1)?.until!==last || periods.some((p,i)=>i>0&&p.from!==periods[i-1].until))throw new Error(errorMessage);
  const localPlanet=name=>regionalBasicChart[language]?.terms[name] ?? {ta:planetNames,hi:hindiPlanets}[language]?.[name] ?? name;
  const dates=new Intl.DateTimeFormat(language+'-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const [title,intro,templesLabel]=copy[language];
  const layout=profile.chartLayout??'south';
  if(!['north','south'].includes(layout))throw new Error('The report requires an Indian chart layout.');
  const periodTemples=period=>{
    const selected=new Map();
    for(const planet of new Set([period.major,period.minor])){
      const item=layout==='north'?annualNorthTemple(planet,language):{id:planet,title:temples[planet][index],url:source};
      const previous=selected.get(item.id);
      if(previous)previous.planet+=' / '+localPlanet(planet);
      else selected.set(item.id,{planet:localPlanet(planet),title:item.title,url:item.url});
    }
    return [...selected.values()];
  };
  return {title,intro:intro+' '+annualTempleRegionNote[layout][index],templesLabel,periods:periods.map(period=>({
    title:localPlanet(period.major)+' / '+localPlanet(period.minor),
    // The shared boundary starts the next period, so display the prior day as the last day.
    date:dates.format(period.from)+' – '+dates.format(period.until-86_400_000),
    temples:periodTemples(period)
  }))};
}

export async function annualDashaTiming(profile,language,env,request) {
  const {birth}=profile;
  const {day,month,year,hour,min,sec=0,place,lat,lon,tzone}=birth;
  const fields={api_key:env.DIVINEAPI_VEDIC_API_KEY?.trim(),full_name:profile.name,gender:profile.gender??'male',
    day,month,year,hour,min,sec,place,lat,lon,tzone,lan:'en',dasha_type:'antar-dasha'};
  const body=new FormData();
  for(const [key,value]of Object.entries(fields))body.set(key,String(value));
  const response=await request('https://astroapi-3.divineapi.com/indian-api/v1/vimshottari-dasha',{
    method:'POST',redirect:'error',body,headers:{Authorization:'Bearer '+env.DIVINEAPI_VEDIC_ACCESS_TOKEN?.trim(),Accept:'application/json'},signal:AbortSignal.timeout(30_000)
  });
  const result=await response.json().catch(()=>null);
  if(!response.ok||Number(result?.success)!==1)throw new Error(errorMessage);
  return buildAnnualDashaTiming(result.data,profile,language);
}

export function renderAnnualDashaTiming(doc,timing,{header,body,textHeight,width}) {
  const {title,intro,periods,templesLabel}=timing;
  doc.addPage();header(title);
  body(intro,doc.y+12,11.5);
  for(const period of periods){
    const height=textHeight(period.title,16)+textHeight(period.date,12)+textHeight(templesLabel,12)+
      period.temples.reduce((sum,t)=>sum+textHeight(t.planet+' · '+t.title,11.5,{width})+12,0)+70;
    if(doc.y+height>doc.page.maxY()){doc.addPage();header(title);}
    body(period.title,doc.y+20,16,'#93632d');
    body(period.date,doc.y+5,12);
    body(templesLabel,doc.y+12,12,'#79501e');
    for(const temple of period.temples)body(temple.planet+' · '+temple.title,doc.y+8,11.5,'#384a4e',{link:temple.url});
  }
}
