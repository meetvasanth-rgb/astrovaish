import { setTimeout as delay } from 'node:timers/promises';
import { signNames } from './kundli-timeline.mjs';
import { nakshatraFromLongitude } from './prokerala.mjs';

const reportEndpoint = 'https://pdf.divineapi.com/indian-api/v2/match-making';
const reportHost = 'reports.divinestore.net';
const storageHost = 'divine-report-pdf.s3.amazonaws.com';
const zodiac = Object.keys(signNames);
const planets = ['Ascendant','Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
const matchingError = 'The report service did not return a complete Kundli Matching PDF.';

export const poruthamOrder = [
  'dina','gana','mahendra','streedargha','yoni','vedha','rajju','rashi','rasyadhipati','vashya'
];

const factorNames = {
  dina:'dina',dinam:'dina',gana:'gana',ganam:'gana',mahendra:'mahendra',mahendhram:'mahendra',
  streedargha:'streedargha',sthreedeergam:'streedargha',streedeergha:'streedargha',yoni:'yoni',
  vedha:'vedha',rajju:'rajju',rashi:'rashi',rasi:'rashi',rasyadhipati:'rasyadhipati',
  rasyadhipathi:'rasyadhipati',vashya:'vashya',vasya:'vashya'
};
const results = new Map([
  ['good','good'], ['satisfactory','satisfactory'], ['not satisfactory','concern']
]);
const scorePattern = '(\\d+(?:\\.\\d+)?)\\s+(\\d+(?:\\.\\d+)?)';
const scoreRow = new RegExp(`(Not Satisfactory|Satisfactory|Good)\\s+${scorePattern}$`, 'i');
const totalRow = new RegExp(`^Total\\s+${scorePattern}$`, 'i');
const normalize = text => text.toLowerCase().replace(/[^a-z]/g,'');

// The PDF endpoint returns formatted tables. The column position separates entries
// such as "Purva Ashada" and "Uttara Bhadrapada" without splitting either name.
function matchingValues(rows) {
  const header = rows.find(row=>/^Attributes\b/i.test(row.text));
  const columns = ['Attributes','Result','Received','Total'].map(label=>
    header?.items.find(item=>item.text.trim()===label)?.x);
  const [attributeX,resultX,receivedX,totalX] = columns;
  const body = rows.filter(row=>scoreRow.test(row.text.trim()));
  if (body.length !== 10 || columns.some(x=>!Number.isFinite(x))) throw new Error(matchingError);
  const sample = body.find(row=>row.items.filter(item=>item.x<resultX-2 && item.text.trim()).length===3);
  if (!sample) throw new Error(matchingError);
  const [,groomX,brideX] = sample.items.filter(item=>item.x<resultX-2 && item.text.trim()).map(item=>item.x);
  const cells = (row,from,to) => row.items.filter(item=>item.x>=from-2 && item.x<to-2)
    .map(item=>item.text).join(' ').trim().replace(/\s+/g,' ');
  const factors = new Map();
  for (const row of body) {
    const id = factorNames[normalize(cells(row,attributeX,groomX))];
    const values = [cells(row,groomX,brideX),cells(row,brideX,resultX)];
    const status = results.get(cells(row,resultX,receivedX).toLowerCase());
    const score = row.text.trim().match(scoreRow);
    const obtained = Number(score[2]), maximum = Number(score[3]);
    // Scores can be split into two or more text items. The text suffix is also
    // checked against their columns to avoid accepting a malformed table.
    if (!id || factors.has(id) || !status || values.some(value=>!value || value.length>100) ||
        obtained>maximum || maximum<=0 || !cells(row,receivedX,totalX) || !cells(row,totalX,Infinity)) {
      throw new Error(matchingError);
    }
    factors.set(id,{id,values,status,obtained,maximum});
  }
  const total = rows.map(row=>row.text.trim().match(totalRow)).find(Boolean);
  if (!total || poruthamOrder.some(id=>!factors.has(id))) throw new Error(matchingError);
  const ordered = poruthamOrder.map(id=>factors.get(id));
  const overall = {obtained:Number(total[1]),maximum:Number(total[2])};
  for (const field of ['obtained','maximum']) {
    if (Math.abs(ordered.reduce((sum,factor)=>sum+factor[field],0)-overall[field])>0.0001) throw new Error(matchingError);
  }
  return {factors:ordered,overall};
}

function readChart(page, person) {
  if (!page) throw new Error(matchingError);
  const rows = planets.map(name=>{
    const line = page.find(row=>row.text.trim().startsWith(`${name} `))?.text.trim() ?? '';
    const parts = line.match(/^\w+\s+(?:--|R)\s+(\w+)\s+(\d{1,2}):(\d{1,2}):(\d{1,2})\b/);
    if (!parts) throw new Error(matchingError);
    const [,sign,degrees,minutes,seconds] = parts;
    const signIndex = zodiac.indexOf(sign);
    if (signIndex<0 || Number(degrees)>=30 || Number(minutes)>=60 || Number(seconds)>=60) throw new Error(matchingError);
    const fullDegree = signIndex*30 + Number(degrees) + Number(minutes)/60 + Number(seconds)/3600;
    return {name,sign,fullDegree,...(name==='Moon' ? nakshatraFromLongitude(fullDegree) : {})};
  });
  return {name:person.name,ascendant:rows[0].sign,rows};
}

export function matchingPeople(profile) {
  const people = [profile,profile.partner];
  const groom = people.find(person=>person?.gender==='male');
  const bride = people.find(person=>person?.gender==='female');
  if (!groom || !bride) throw new Error('Tamil Porutham needs one bride and one groom.');
  return [groom,bride];
}

export function readMatchingPdf(pages, profile) {
  const heading = page=>page[0]?.text.trim();
  const table = pages.find(page=>heading(page)==='Dashakoot' && page.some(row=>/^Attributes\b/i.test(row.text)));
  const planets = pages.filter(page=>heading(page)==='Planetary Positions');
  if (!table || planets.length!==2) throw new Error(matchingError);
  const {factors,overall} = matchingValues(table);
  const people = matchingPeople(profile);
  const charts = people.map((person,index)=>readChart(planets[index],person));
  const manglikPage = pages.find(page=>heading(page)==='Manglik Analysis');
  const manglikRow = manglikPage?.find(row=>/^(?:yes|no)\s+(?:yes|no)$/i.test(row.text));
  const manglik = manglikRow ? manglikRow.text.toLowerCase().split(/\s+/).map(value=>value==='yes') : [null,null];
  return {factors,overall,people,charts,manglik};
}

export function divineMatchingConfigured(env = process.env) {
  return Boolean(env.DIVINEAPI_API_KEY?.trim() && env.DIVINEAPI_ACCESS_TOKEN?.trim() && env.DIVINEAPI_COMPANY_MOBILE?.trim());
}

function matchDownloadUrl(value) {
  try {
    const url = new URL(value);
    if (url.origin===`https://${reportHost}` && /^\/generate\/[0-9-]+$/.test(url.pathname) &&
        !url.username && !url.password && !url.search && !url.hash) return url;
  } catch { /* Reject malformed provider links. */ }
  throw new Error(matchingError);
}

export async function startDivineMatchingPdf(profile, env, request) {
  if (!divineMatchingConfigured(env)) throw new Error('The report service is temporarily unavailable.');
  const form = new FormData();
  const branding = {
    api_key:env.DIVINEAPI_API_KEY.trim(),lan:'en',company_name:'Astrovaish',company_url:'https://astrovaish.com',
    company_email:env.ASTROVAISH_COMPANY_EMAIL?.trim() || 'contact@astrovaish.com',
    company_mobile:env.DIVINEAPI_COMPANY_MOBILE.trim(),company_bio:'Personal Vedic astrology reports from Astrovaish.',
    logo_url:'https://astrovaish.com/astrovaish-checkout-logo.png', footer_text:'Astrovaish',
    report_name:'Astrovaish Kundali Matching',background_color:'#FFFFFF',theme_color:'#79501E',
    heading_color:'#694516',text_primary_color:'#392719',text_secondary_color:'#62564D'
  };
  for (const [key,value] of Object.entries(branding)) form.set(key,value);
  for (const [index,person] of matchingPeople(profile).entries()) {
    const {day,month,year,hour,min,place,lat,lon,tzone} = person.birth;
    const fields = {full_name:person.name,gender:person.gender,day,month,year,hour,min,sec:0,place,lat,lon,tzone};
    for (const [key,value] of Object.entries(fields)) form.set(`p${index+1}_${key}`,String(value));
  }
  const response = await request(reportEndpoint,{
    method:'POST',redirect:'error',headers:{Authorization:`Bearer ${env.DIVINEAPI_ACCESS_TOKEN.trim()}`,Accept:'application/json'},
    body:form,signal:AbortSignal.timeout(65_000)
  });
  const result = await response.json().catch(()=>null);
  if (!response.ok || result?.status!=='success') throw new Error('The report service could not generate this Kundli Matching PDF.');
  return matchDownloadUrl(result.data?.download_url).href;
}

export async function downloadDivineMatchingPdf(link, request, signal) {
  const url = matchDownloadUrl(link);
  // The report can need a few seconds to render after DivineAPI returns its link.
  // Retry the download only. Each generation call uses report credits.
  for (let attempt=0; attempt<6; attempt++) {
    signal?.throwIfAborted();
    let response = await request(url.href,{redirect:'manual',signal:AbortSignal.timeout(30_000)}).catch(()=>null);
    signal?.throwIfAborted();
    if (!response) {
      if (attempt<5) await delay(3500,undefined,{signal});
      continue;
    }
    if ([301,302,303,307,308].includes(response.status)) {
      const destination = new URL(response.headers.get('Location') ?? '',url);
      await response.body?.cancel();
      if (destination.origin!==`https://${storageHost}` || destination.username || destination.password) throw new Error(matchingError);
      response = await request(destination.href,{redirect:'error',signal:AbortSignal.timeout(30_000)}).catch(()=>null);
      signal?.throwIfAborted();
    }
    if (response?.ok && /^application\/pdf\b/i.test(response.headers.get('Content-Type') ?? '') && response.body) {
      const parts=[];
      let size=0;
      for await (const part of response.body) {
        size+=part.byteLength;
        if (size>30*1024*1024) throw new Error(matchingError);
        parts.push(part);
      }
      const pdf=Buffer.concat(parts);
      if (pdf.subarray(0,5).toString()==='%PDF-') return pdf;
      throw new Error(matchingError);
    }
    await response?.body?.cancel();
    if (attempt<5) await delay(3500,undefined,{signal});
  }
  throw new Error('The report could not download the completed Kundli Matching PDF. Please try again.');
}
