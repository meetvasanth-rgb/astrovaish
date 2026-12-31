import { bhavaEditorialCopy } from './bhava-editorial-copy.mjs';
import { bhavaPersonalityCopy } from './bhava-personality-copy.mjs';
import { regionalHoroscopeReadings } from './basic-horoscope-regional-readings.mjs';
import { regionalBasicChart } from './basic-report-regional-copy.mjs';

const endpoint = 'https://astroapi-3.divineapi.com/indian-api/v1/bhava-analysis';
const languages = {
  en:{code:'en',script:/[A-Za-z]/u},
  ta:{code:'tm',script:/\p{Script=Tamil}/u},
  hi:{code:'hi',script:/\p{Script=Devanagari}/u}
};
const topics = {personality:1,work:10,money:2,family:4};
const unavailable = 'The report could not load your personalized horoscope reading. Please try again.';

export function bhavaHoroscopeConfigured(env=process.env) {
  return Boolean(env.DIVINEAPI_VEDIC_API_KEY?.trim() && env.DIVINEAPI_VEDIC_ACCESS_TOKEN?.trim());
}

export async function bhavaHoroscope(profile,language,chart,{env,request}) {
  const regional = regionalHoroscopeReadings[language];
  // Regional readings use the same calculated houses and translate the structural chart terms locally.
  const {code,script} = languages[regional ? 'en' : language];
  const {birth} = profile;
  const fields = {api_key:env.DIVINEAPI_VEDIC_API_KEY?.trim(),full_name:profile.name,gender:profile.gender,
    day:birth.day,month:birth.month,year:birth.year,hour:birth.hour,min:birth.min,sec:0,
    lat:birth.lat,lon:birth.lon,tzone:birth.tzone,place:birth.place,lan:code};
  const form = new FormData();
  for (const [key,value] of Object.entries(fields)) form.set(key,String(value));
  try {
    const source = await request(endpoint,{
      method:'POST',redirect:'error',body:form,
      headers:{Authorization:'Bearer '+env.DIVINEAPI_VEDIC_ACCESS_TOKEN?.trim(),Accept:'application/json'}
    });
    const result = source.ok ? await source.json() : null;
    const houses = result?.data?.houses;
    if (Number(result?.success)!==1 || !Array.isArray(houses) ||
        houses.length!==12 || new Set(houses.map(house=>Number(house.house_no))).size!==12) {
      throw new Error('The provider did not return all twelve houses.');
    }
    const ascendant = houses.find(house=>Number(house.house_no)===1);
    const signs = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
    const signIndex = Number(ascendant?.sign_no)-1;
    if (!signs[signIndex] || signs[signIndex]!==chart.ascendant) throw new Error('The birth-chart ascendants differ.');
    const copy = bhavaEditorialCopy[language];
    let question;
    const sections = Object.entries(topics).map(([topic,number])=>{
      const house = houses.find(entry=>Number(entry.house_no)===number);
      const {lord, lord_position:position} = house ?? {};
      const placement = Number(position?.lord_in_house);
      const summary = position?.content?.summary;
      if (typeof lord!=='string' || !lord.trim() || !Number.isInteger(placement) || placement<1 || placement>12 ||
          typeof summary!=='string' || !script.test(summary)) throw new Error('A localized topic is incomplete.');
      if (regional) {
        const localizedLord = regionalBasicChart[language].terms[lord];
        if (!localizedLord) throw new Error('A chart ruler could not be verified.');
        const [title,reading,focus] = regional[topic][topic==='personality' ? signIndex : placement-1];
        const unlockQuestion = regional.hook(focus);
        if (topic==='work') question = unlockQuestion;
        return {topic,title,reading,house:number,lord:localizedLord,placement,unlockQuestion};
      }
      if (topic==='personality') {
        const [title,reading,unlockQuestion] = bhavaPersonalityCopy[language][signIndex];
        return {topic,title,reading,house:number,lord,placement,unlockQuestion};
      }
      const [title,reading,unlockQuestion] = copy[topic][placement-1];
      if (topic==='work') question = unlockQuestion;
      return {topic,title,reading,house:number,lord,placement,unlockQuestion,reason:copy.bridge(topic,copy.themes[placement-1])};
    });
    return {sections,question};
  } catch (error) {
    throw new Error(unavailable,{cause:error});
  }
}
