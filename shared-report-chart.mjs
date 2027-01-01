import {loadVedicBirthCharts} from './vedic-chart-addon.mjs';
export const divineDashaConfigured=(env=process.env)=>Boolean(env.DIVINEAPI_VEDIC_API_KEY?.trim()&&env.DIVINEAPI_VEDIC_ACCESS_TOKEN?.trim());
export async function reportNatalRows(birth,{env=process.env,request=fetch}={}){const [chart]=await loadVedicBirthCharts({name:'Astrovaish reader',birth},env,request);return chart.rows;}
export function divineDashaFacts(data,birth,now=new Date()){
 const date=String(data?.date??'').split('-').map(Number),time=String(data?.time??'').split(':').map(Number);
 if(String(date)!==String([birth.year,birth.month,birth.day])||time[0]!==birth.hour||time[1]!==birth.min)throw new Error('The Dasha birth details could not be verified.');
 const valid=value=>/^\d{4}-\d{2}-\d{2}$/.test(value??'')&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
 const rows=Object.entries(data.maha_dasha??{}).flatMap(([major,value])=>Object.entries(value.antar_dasha??{}).map(([planet,part])=>({major,planet,start:part.start_time,end:part.end_time})));
 if(!rows.length||rows.some(p=>!valid(p.start)||!valid(p.end)||p.start>=p.end))throw new Error('The report Dasha schedule is incomplete.');
 rows.sort((a,b)=>a.start.localeCompare(b.start));
 if(rows.some((row,i)=>i&&row.start<rows[i-1].end))throw new Error('The report Dasha schedule overlaps.');
 const day=new Date(+now+birth.tzone*3600000).toISOString().slice(0,10),active=rows.find(row=>row.start<=day&&day<row.end);
 if(!active)throw new Error('The current report Dasha could not be verified.');
 const majorRows=rows.filter(row=>row.major===active.major);
 return {rows,current:{major:{planet:active.major,start:majorRows[0].start,end:majorRows.at(-1).end},minor:{planet:active.planet,start:active.start,end:active.end}}};
}
export async function reportDashaFacts(profile,now=new Date(),{env=process.env,request=fetch}={}){
 const {birth}=profile,body=new FormData();
 for(const [key,value] of Object.entries({api_key:env.DIVINEAPI_VEDIC_API_KEY,full_name:profile.name??'Astrovaish reader',gender:profile.gender??'male',...birth,sec:0,lan:'en',dasha_type:'antar-dasha'}))if(['api_key','full_name','gender','day','month','year','hour','min','sec','place','lat','lon','tzone','lan','dasha_type'].includes(key))body.set(key,String(value));
 const response=await request('https://astroapi-3.divineapi.com/indian-api/v1/vimshottari-dasha',{method:'POST',body,redirect:'error',headers:{Authorization:'Bearer '+env.DIVINEAPI_VEDIC_ACCESS_TOKEN,Accept:'application/json'},signal:AbortSignal.timeout(30000)});
 const result=await response.json();if(!response.ok||Number(result.success)!==1)throw new Error('The report Dasha service is temporarily unavailable.');return divineDashaFacts(result.data,birth,now);
}
