import { annualYear } from './annual-horoscope.mjs';
import { signNames } from './kundli-timeline.mjs';
import { readPages } from './divine-life-report.mjs';
import { downloadDivineMatchingPdf } from './divine-matching.mjs';
import { translateKundliProse } from './kundli-translation.mjs';
import { usableReportTranslation } from './report-language.mjs';

const endpoint = 'https://pdf.divineapi.com/indian-api/v2/vedic-yearly-prediction-5-year';
const incomplete = 'The report service did not return the complete Vedic 2027 forecast.';
const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const categories = ['Career','Finance','Relationships','Health'];
const signs = Object.keys(signNames);
const recurringKaranas = ['Bava','Balava','Kaulava','Taitila','Gara','Vanija','Vishti'];
const finalKaranas = ['Shakuni','Chatushpada','Naga'];
const topicTitles = ['Career and work','Money and finances','Relationships and emotions','Health and wellbeing'];
const topicArt = ['shiva-annual','wealth-perumal','shiva-parvati-matching','ganesha-annual-cover'];
const scripts = {ta:/\p{Script=Tamil}/gu,hi:/\p{Script=Devanagari}/gu,ml:/\p{Script=Malayalam}/gu,te:/\p{Script=Telugu}/gu};
const normalize = value=>value.normalize('NFC').replace(/\s+/g,' ').trim();
const bodyRows = page=>page.filter(row=>row.y>18 && !/\bPG\s*\|\s*\d+\s*$/.test(row.text));

export function divineAnnualConfigured(env=process.env) {
  return Boolean(env.DIVINEAPI_API_KEY?.trim() && env.DIVINEAPI_ACCESS_TOKEN?.trim() && env.DIVINEAPI_COMPANY_MOBILE?.trim());
}

export async function startDivineAnnualPdf(profile,env,request) {
  if (!divineAnnualConfigured(env)) throw new Error('The report service is temporarily unavailable.');
  const {birth,name,gender} = profile;
  const {day,month,year,hour,min,place,lat,lon,tzone} = birth;
  const fields = {
    api_key:env.DIVINEAPI_API_KEY.trim(),full_name:name,gender,day,month,year,hour,min,sec:0,place,lat,lon,tzone,lan:'en',
    company_name:'Astrovaish',company_url:'https://astrovaish.com/',
    company_email:env.ASTROVAISH_COMPANY_EMAIL?.trim() || 'contact@astrovaish.com',
    company_mobile:env.DIVINEAPI_COMPANY_MOBILE.trim(),company_bio:'Personal Vedic astrology reports from Astrovaish.',
    logo_url:'https://astrovaish.com/astrovaish-checkout-logo.png',footer_text:'Astrovaish',
    report_name:'Astrovaish Vedic Yearly Prediction',background_color:'#FFFFFF',theme_color:'#79501E',
    heading_color:'#694516',text_primary_color:'#392719',text_secondary_color:'#62564D'
  };
  const form = new FormData();
  for (const [key,value] of Object.entries(fields)) form.set(key,String(value));
  const response = await request(endpoint,{
    method:'POST',redirect:'error',headers:{Authorization:`Bearer ${env.DIVINEAPI_ACCESS_TOKEN.trim()}`,Accept:'application/json'},
    body:form,signal:AbortSignal.timeout(85_000)
  });
  const result = await response.json().catch(()=>null);
  if (!response.ok || result?.status!=='success') {
    const error = new Error(response.status===402 ? 'The report provider has insufficient PDF credits.'
      : 'The report service could not generate the Vedic yearly PDF.');
    error.providerRejected = response.status>=400 && response.status<500;
    throw error;
  }
  const link = result.data?.download_url;
  if (!/^https:\/\/reports\.divinestore\.net\/generate\/[0-9-]+$/.test(link ?? '')) throw new Error(incomplete);
  return link;
}

function prose(rows) {
  const paragraphs = [];
  let previous;
  for (const row of rows) {
    const text = normalize(row.text);
    if (!text) continue;
    if (!previous || previous.y-row.y>22) paragraphs.push(text);
    else paragraphs[paragraphs.length-1]+=' '+text;
    previous=row;
  }
  return paragraphs;
}

function longitudeInArcseconds(positions, planet) {
  const [,sign,degree] = positions.find(([name])=>name===planet) ?? [];
  const signIndex = signs.indexOf(sign);
  const [d,m,s] = (degree ?? '').split(':').map(Number);
  if (signIndex<0 || !(d>=0 && d<30 && m>=0 && m<60 && s>=0 && s<60)) throw new Error(incomplete);
  return ((signIndex*30+d)*60+m)*60+s;
}

function calculatedKarana(positions) {
  // A Karana is a six-degree interval of the Moon's longitude relative to the Sun.
  const circle = 360*3600;
  const separation = (longitudeInArcseconds(positions,'Moon')-longitudeInArcseconds(positions,'Sun')+circle)%circle;
  const halfTithi = Math.floor(separation/(6*3600));
  if (halfTithi===0) return 'Kimstughna';
  return halfTithi>=57 ? finalKaranas[halfTithi-57] : recurringKaranas[(halfTithi-1)%7];
}

function supportingTopics(pages) {
  const page = heading=>pages.find(rows=>normalize(rows[0]?.text ?? '')===heading);
  const panchang = pages.find(rows=>rows.some(row=>normalize(row.text)==='Panchang Details'));
  if (!panchang) throw new Error(incomplete);
  const positionRows = bodyRows(page('Planetary Positions') ?? []).map(row=>{
    const match = normalize(row.text).match(/^(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu) (R|--|-) (\w+) (\d+:\d+:\d+).* (\d+)$/);
    if (!match) return null;
    const [,planet,motion,sign,degree,house] = match;
    return [planet+(motion==='R' ? ' (R)' : ''),sign,degree,house];
  }).filter(Boolean);
  if (positionRows.length!==9) throw new Error(incomplete);

  const details = bodyRows(panchang);
  const fields = ['Tithi','Yog','Nakshatra','Karan','Sign','Sign Lord','Charan','Ascendant','Ascendant Lord'];
  const birthRows = fields.map(label=>{
    const match = details.find(row=>row.text.startsWith(label+' '));
    const value = match?.text.slice(label.length).trim();
    const title = {Yog:'Yoga',Karan:'Karana',Sign:'Birth Moon sign',Charan:'Pada'}[label] ?? label;
    // The provider occasionally leaves this cell blank despite supplying both longitudes.
    if (label==='Karan' && (!value || /^[-–—]+$/.test(value))) return [title,calculatedKarana(positionRows)];
    if (!value) throw new Error(incomplete);
    return [title,value];
  });
  const ascendant = bodyRows(page('Ascendant Report') ?? []);
  const first = ascendant.findIndex(row=>/^If you have .+ ascendant/i.test(row.text));
  if (first<0) throw new Error(incomplete);
  const ascendantProse = prose(ascendant.slice(first));
  const sadeSati = pages.filter(rows=>/Sadhesati Life Analysis/.test(rows[0]?.text ?? '') || rows.some(row=>/\bRISING_START\b/.test(row.text)))
    .flatMap(bodyRows).filter(row=>new RegExp(`\\b(?:RISING|PEAK|SETTING)_(?:START|END)\\b.*\\b\\d{2}/\\d{2}/${annualYear}\\b`).test(row.text));
  const doshas = ['Kalsarpa Dosha','Manglik Analysis'].map(heading=>{
    const rows=bodyRows(page(heading) ?? []);
    const presence=rows.findIndex(row=>/^Presence Of /i.test(row.text));
    if (presence<0 || !rows[presence+1] || !/\b(?:YES|NO)\b/.test(rows[presence+1].text)) throw new Error(incomplete);
    return {heading,paragraphs:prose(rows.slice(2,presence)),result:normalize(rows[presence+1].text)};
  });
  const remedyRows = pages.filter(rows=>rows.some(row=>/^Remedies Of (?:Sadhesati|Manglik Dosha)$/.test(row.text)))
    .flatMap(rows=>bodyRows(rows).filter(row=>/^\d+ /.test(row.text)));
  // Some legacy PDFs encode the Sanskrit mantra with private-use glyphs. Keep its
  // English instruction without reproducing unreadable characters in the report.
  const remedies = remedyRows.map(row=>normalize(row.text).replace(/^\d+\s+/,''))
    .map(text=>text.replace(/"[^"\n]*[\uE000-\uF8FF][^"\n]*"/,''));
  if (!remedies.length || !ascendantProse.length) throw new Error(incomplete);
  return [
    {title:'Birth details and Panchang',rows:birthRows,paragraphs:[]},
    {title:'Planetary positions',rows:[['Planet','Sign','Degrees','House'],...positionRows],paragraphs:['R indicates a retrograde planet.']},
    {title:'Ascendant and personal foundations',paragraphs:ascendantProse},
    {title:'Sade Sati in 2027',paragraphs:[
      `Birth Moon sign: ${birthRows.find(([key])=>key==='Birth Moon sign')[1]}.`,
      ...(sadeSati.length ? sadeSati.map(row=>{
        const [,phase,action,date]=row.text.match(/(RISING|PEAK|SETTING)_(START|END).*?(\d{2}\/\d{2}\/2027)/);
        return `${phase.toLowerCase()} phase ${action==='START' ? 'begins' : 'ends'} on ${date}.`;
      }) : ['The source schedule records no Sade Sati phase boundary during 2027.']),
      'These are phase boundaries from the dated life analysis. A phase can continue across the beginning or end of a calendar year.'
    ],art:'shiva-annual'},
    ...doshas.map(dosha=>({title:dosha.heading,paragraphs:[dosha.result,...dosha.paragraphs],art:'ganesha-annual-cover'})),
    {title:'Traditional remedies and parigaram',paragraphs:remedies,art:'shiva-annual'}
  ];
}

export function readDivineAnnualPdf(pages,profile) {
  const details = pages.slice(0,4).flat().map(row=>normalize(row.text));
  const {day,month,year,hour,min} = profile.birth;
  const date = details.find(text=>/^Date of birth /.test(text))?.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})$/)?.slice(1).map(Number);
  const time = details.find(text=>/^Time of birth /.test(text))?.match(/(\d{1,2}):(\d{2})$/)?.slice(1).map(Number);
  if (!pages[0]?.some(row=>normalize(row.text)===normalize(profile.name)) ||
      String(date)!==String([day,month,year]) || String(time)!==String([hour,min])) {
    throw new Error('The report service could not verify the birth details in the yearly PDF.');
  }
  const periods = [];
  let current;
  let paragraphs;
  for (const page of pages) {
    const yearHeading=normalize(page[0]?.text ?? '');
    if (/^20\d{2}$/.test(yearHeading) && yearHeading!==String(annualYear)) {
      if (current) break;
      continue;
    }
    const rows=bodyRows(page);
    if (yearHeading===String(annualYear)) {
      const heading=normalize(rows[1]?.text ?? '');
      const [first,last=first]=heading.split(/\s+-\s+/).map(value=>value.replace(new RegExp(` ${annualYear}$`),''));
      if (!months.includes(first) || !months.includes(last)) throw new Error(incomplete);
      current={first:months.indexOf(first),last:months.indexOf(last),topics:{}};
      periods.push(current);
      paragraphs=undefined;
      rows.splice(0,2);
    }
    if (!current) continue;
    let previous;
    for (const row of rows) {
      const text=normalize(row.text);
      if (categories.includes(text)) {
        if (current.topics[text]) throw new Error(incomplete);
        paragraphs=current.topics[text]=[];
        previous=undefined;
        continue;
      }
      if (!paragraphs || /\b(?:Chiron|Lilith|Uranus|Neptune|Pluto)\b/i.test(text)) throw new Error(incomplete);
      if (!paragraphs.length || previous && previous.y-row.y>22 ||
          !previous && /[.!?]["']?$/.test(paragraphs.at(-1)) && /^[A-Z]/.test(text)) paragraphs.push(text);
      else paragraphs[paragraphs.length-1]+=' '+text;
      previous=row;
    }
  }
  let next=0;
  for (const period of periods) {
    if (period.first!==next || period.last<period.first || categories.some(category=>
      (period.topics[category]?.join(' ').split(/\s+/).length ?? 0)<60)) throw new Error(incomplete);
    next=period.last+1;
  }
  if (next!==12) throw new Error(incomplete);
  return {periods,supporting:supportingTopics(pages)};
}

function translationParts(text,maximum) {
  const parts=[];
  let remaining=text;
  while (remaining.length>maximum) {
    const end=Math.max(remaining.lastIndexOf('\n',maximum),remaining.lastIndexOf('. ',maximum)+1,remaining.lastIndexOf(' ',maximum));
    if (end<1) throw new Error('The report translation could not prepare this chapter.');
    parts.push(remaining.slice(0,end).trim());
    remaining=remaining.slice(end).trim();
  }
  if (remaining) parts.push(remaining);
  return parts;
}

export async function divineAnnualReading(profile,language,{signal,env,request,onSource,annualSource}={}) {
  const reading=await loadDivineAnnualReading(profile,{signal,env,request,onSource,annualSource});
  return localizeAnnualReading(reading,language,{signal,env,request});
}

// Keep the paid source reservation around the chargeable request, before editing.
// Editorial retries must reuse this same authenticated source PDF.
export async function loadDivineAnnualReading(profile,{signal,env,request,onSource,annualSource}={}) {
  const start=()=>startDivineAnnualPdf(profile,env,request);
  const link=await (annualSource ? annualSource(start) : start());
  await onSource?.(link);
  const source=await downloadDivineMatchingPdf(link,request,signal);
  return readDivineAnnualPdf(await readPages(source,signal),profile);
}

async function localizeAnnualReading(reading,language,{signal,env,request}) {
  const translations=new Map();
  async function localize(text) {
    if (language==='en' || !/[A-Za-z]/.test(text)) return text;
    if (translations.has(text)) return translations.get(text);
    const result=[];
    const native=['ml','te'].includes(language);
    const translate=(part,useNative)=>translateKundliProse(part,{key:env.SARVAM_API_KEY,signal,fetchImpl:request,language,native:useNative});
    const valid=(part,translated)=>usableReportTranslation(part,translated) &&
      (translated.match(scripts[language])?.length ?? 0)>=Math.min(8,part.length/4);
    for (const part of translationParts(text,native ? 900 : 1800)) {
      const translated=await translate(part,native);
      if (valid(part,translated)) result.push(translated);
      else {
        for (const fragment of translationParts(part,600)) {
          const repaired=await translate(fragment,!native);
          if (!valid(fragment,repaired)) throw new Error('The report translation could not complete this chapter. Please try again.');
          result.push(repaired);
        }
      }
    }
    const value=result.join('\n\n');
    if (!usableReportTranslation(text,value)) throw new Error('The report translation could not complete this chapter. Please try again.');
    translations.set(text,value);
    return value;
  }
  const topics=[];
  for (const topic of reading.supporting) {
    signal?.throwIfAborted();
    const rows=[];
    for (const row of topic.rows ?? []) rows.push(await Promise.all(row.map(localize)));
    const paragraphs=topic.paragraphs.length ? (await localize(topic.paragraphs.join('\n\n'))).split(/\n\s*\n/) : [];
    topics.push({...topic,title:await localize(topic.title),rows,paragraphs});
  }
  const dates=new Intl.DateTimeFormat(`${language}-IN`,{month:'long',year:'numeric',timeZone:'UTC'});
  for (const period of reading.periods) {
    const first=dates.format(new Date(Date.UTC(annualYear,period.first,1)));
    const last=dates.format(new Date(Date.UTC(annualYear,period.last,1)));
    const subtitle=period.first===period.last ? first : `${first} – ${last}`;
    for (const [index,category] of categories.entries()) {
      const paragraphs=(await localize(period.topics[category].join('\n\n'))).split(/\n\s*\n/);
      topics.push({title:await localize(topicTitles[index]),subtitle,art:topicArt[index],paragraphs});
    }
  }
  return {topics};
}
