import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { chartContext } from './ai-chat.mjs';
import { numerologySummary } from './chart-forecast.mjs';
import { prokeralaAccessToken, prokeralaBirthParams, prokeralaGet, prokeralaPlanetRows } from './prokerala.mjs';
import { renderProkeralaPremium } from './prokerala-kundli-pdf.mjs';

const require = createRequire(import.meta.url);
const chartStyle = {chart_style:'south-indian'};
const modules = [
  ['birth-details'], ['chart',chartStyle], ['planet-position'], ['mangal-dosha',chartStyle],
  ['yoga-details'], ['kaal-sarp-dosha',chartStyle], ['sade-sati',chartStyle], ['shodashvarga-chart',chartStyle],
  ['dasa-periods',{antardasha:'all',pratyantardasha:'current_antardasha'}], ['papa-dosha',chartStyle],
  ['planet-relationship'], ['ashtakavarga-chart',{...chartStyle,planet:1}],
  ['sarvashtakavarga-chart',{...chartStyle,planet_ashtakavarga:'all'}], ['sudharshanachakra-chart'],
  ['shodashvarga-table',chartStyle], ['shadbala-table'], ['favourable-periods',{period_type:'marriage'}]
];

function addParams(params, key, value) {
  if (typeof value !== 'object') params.set(key,value);
  else for (const [field,entry] of Object.entries(value)) addParams(params,`${key}[${field}]`,entry);
}

async function downloadProkeralaReport(profile, params, signal, request, env) {
  const token = await prokeralaAccessToken(env,request);
  const url = new URL('https://api.prokerala.com/v2/report/personal-reading/instant');
  addParams(url.searchParams,'input',{
    first_name:profile.name, gender:profile.gender, datetime:params.datetime, coordinates:params.coordinates, place:profile.birth.place
  });
  addParams(url.searchParams,'options',{
    modules:modules.map(([name, options=chartStyle])=>({
      name,options:options.chart_style ? {...options,chart_style:profile.chartLayout==='north' ? 'north-indian' : 'south-indian'} : options
    })),
    template:{style:'basic',footer:'Astrovaish'},
    report:{name:'விரிவான வேத ஜாதகம்',caption:'பிறப்புக் கணக்குகள்',brand_name:'Astrovaish',la:'ta'}
  });
  const response = await request(url,{
    headers:{Authorization:`Bearer ${token}`,Accept:'application/pdf'},
    signal:AbortSignal.any([signal,AbortSignal.timeout(180_000)]),redirect:'error'
  });
  if (!response.ok) throw new Error(`Prokerala could not generate the Tamil calculations PDF (HTTP ${response.status}).`);
  const pdf = Buffer.from(await response.arrayBuffer());
  if (pdf.subarray(0,5).toString()!=='%PDF-') throw new Error('Prokerala returned an invalid PDF.');
  return pdf;
}

const dayMs = 86_400_000;
function dateOnly(value) {
  return /^\d{4}-\d{2}-\d{2}/.test(value??'') ? Date.parse(value.slice(0,10)) : NaN;
}

export function prokeralaSchedule(data, birth, now = Date.now()) {
  const all = (data?.data?.dasha_periods ?? []).flatMap(major=>(major.antardasha??[]).map(minor=>({
    major:major.name,minor:minor.name,start:dateOnly(minor.start),end:dateOnly(minor.end)
  }))).filter(row=>Number.isFinite(row.start)&&row.start<row.end).sort((a,b)=>a.start-b.start);
  const from = dateOnly(new Date(now+birth.tzone*3600000).toISOString());
  const to = Date.UTC(Math.max(2045,new Date(from).getUTCFullYear()),11,31);
  const periods = all.filter(row=>row.start<to&&row.end>from).map(row=>({...row,start:Math.max(from,row.start),end:Math.min(to,row.end)}));
  if(periods[0]?.start!==from || periods.at(-1)?.end!==to || periods.some((row,i)=>i>0&&periods[i-1].end!==row.start))
    throw new Error('Prokerala did not return a complete Dasha schedule for the report period.');
  return {all,from,to,periods};
}

export async function readProkeralaMarriageWindows(bytes, schedule, born) {
  // The marriage module is last, before the disclaimer. Read the two ISO dates
  // on a shared baseline without depending on the provider's Tamil font map.
  const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task=getDocument({data:Uint8Array.from(bytes),isEvalSupported:false,useSystemFonts:false,
    standardFontDataUrl:join(dirname(require.resolve('pdfjs-dist/package.json')),'standard_fonts')+'/',verbosity:0});
  try {
    const pdf=await task.promise;
    const windows=new Map();
    for(let n=pdf.numPages-1;n>1;n--){
      const page=await pdf.getPage(n);
      const rows=new Map();
      for(const item of (await page.getTextContent()).items){
        if(!item.transform)continue;
        const y=Math.round(item.transform[5]);
        rows.set(y,[...(rows.get(y)??[]),item]);
      }
      const ranges=[...rows.values()].flatMap(items=>{
        const text=items.sort((a,b)=>a.transform[4]-b.transform[4]).map(item=>item.str).join(' ');
        const dates=text.match(/\b\d{4}-\d{2}-\d{2}\b/g);
        return dates?.length===2?[dates.map(dateOnly)]:[];
      });
      if(!ranges.length)break;
      for(const [start,end] of ranges){
        if(!(end>start)||end<=born)continue;
        const dasha=schedule.all.find(row=>Math.abs(row.start-start)<=5*dayMs&&Math.abs(row.end-end)<=5*dayMs);
        windows.set(`${start}|${end}`,{start:Math.max(born,start),end,major:dasha?.major,minor:dasha?.minor});
      }
    }
    return [...windows.values()].sort((a,b)=>a.start-b.start);
  } finally { await task.destroy(); }
}

export async function createProkeralaTamilKundli(profile,{signal,numerology,fetchImpl=fetch,env=process.env,now=Date.now()}) {
  const {birth,name}=profile;
  const params=prokeralaBirthParams(birth);
  const request=(url,options)=>fetchImpl(url,{...options,signal:options.signal?AbortSignal.any([signal,options.signal]):signal});
  const [natal,dasha,details,numbers]=await Promise.all([
    prokeralaGet('astrology/planet-position',params,env,request),
    prokeralaGet('astrology/dasha-periods',params,env,request),
    prokeralaGet('astrology/birth-details',{...params,la:'ta'},env,request),
    numerology({day:birth.day,month:birth.month,year:birth.year,name},request).then(numerologySummary)
      .catch(()=>{throw new Error('Prokerala report numerology is temporarily unavailable. Please try again.');})
  ]);
  const natalRows=prokeralaPlanetRows(natal);
  const chart=chartContext(natalRows);
  if(!chart.ascendant || !['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'].every(planet=>chart.natal_planets.some(row=>row.planet===planet)))
    throw new Error('Prokerala returned an incomplete birth chart.');
  const schedule=prokeralaSchedule(dasha,birth,now);
  const providerPdf=await downloadProkeralaReport(profile,params,signal,request,env);
  const born=Date.UTC(birth.year,birth.month-1,birth.day);
  const marriage=await readProkeralaMarriageWindows(providerPdf,schedule,born);
  signal.throwIfAborted();
  return renderProkeralaPremium({profile,chart,details:details.data,schedule,marriage,numbers,providerPdf,born});
}
