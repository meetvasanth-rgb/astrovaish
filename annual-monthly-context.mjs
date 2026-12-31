import {createHash} from 'node:crypto';
import {prokeralaBirthParams,prokeralaGet,prokeralaPlanetRows} from './prokerala.mjs';
import {annualYear} from './annual-horoscope.mjs';

const signs=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const planets=['Sun','Mercury','Venus','Mars','Jupiter','Saturn','Rahu','Ketu'];
const saved=new Map();
const unavailable='The report could not verify all twelve monthly Vedic calculations. Please try again.';

export async function annualMonthlySnapshots(profile,{env=process.env,request=fetch,signal}={}){
  const {lat,lon,tzone}=profile.birth;
  const identity=createHash('sha256').update(JSON.stringify([annualYear,lat,lon,tzone,env.PROKERALA_CLIENT_ID])).digest('hex');
  if(saved.has(identity))return saved.get(identity);
  const output=[];
  // The same labelled reference instant is used in every language. These are
  // snapshots, never assertions that a planet stays in one place for a month.
  for(let first=0;first<12;first+=3){
    signal?.throwIfAborted();
    const group=await Promise.all(Array.from({length:3},(_,i)=>first+i).map(async month=>{
      const params=prokeralaBirthParams({lat,lon,tzone,year:annualYear,month:month+1,day:15,hour:12,min:0});
      const rows=prokeralaPlanetRows(await prokeralaGet('astrology/planet-position',params,env,request));
      if(planets.some(name=>!rows.some(row=>row.name===name&&signs.includes(row.sign)&&Number.isFinite(row.fullDegree)) ))throw new Error(unavailable);
      return {month,at:params.datetime,rows:rows.filter(row=>planets.includes(row.name))};
    }));
    output.push(...group);
  }
  signal?.throwIfAborted();
  saved.set(identity,output);if(saved.size>128)saved.delete(saved.keys().next().value);
  return output;
}

export function annualMonthInputs(source,chart,snapshots){
  if(!Array.isArray(snapshots)||snapshots.length!==12)throw new Error(unavailable);
  const asc=signs.indexOf(chart.ascendant),moon=signs.indexOf(chart.rows.find(r=>r.name==='Moon')?.sign);
  if(asc<0||moon<0)throw new Error(unavailable);
  let next=0;
  for(const period of source.periods){if(period.first!==next||period.last<period.first||period.last>11)throw new Error(unavailable);next=period.last+1;}
  if(next!==12)throw new Error(unavailable);
  return snapshots.map((snapshot,month)=>{
    if(snapshot.month!==month||!snapshot.at?.startsWith(`${annualYear}-${String(month+1).padStart(2,'0')}-15T12:00:00`))throw new Error(unavailable);
    const sourcePeriod=source.periods.find(p=>month>=p.first&&month<=p.last);
    const monthlyFacts=planets.map(planet=>{
      const row=snapshot.rows.find(r=>r.name===planet),index=signs.indexOf(row?.sign);
      if(index<0||!Number.isFinite(row.fullDegree))throw new Error(unavailable);
      return {id:`month-${month}:${planet}`,kind:'monthly',planet,sign:row.sign,house:(index-asc+12)%12+1,
        moonHouse:(index-moon+12)%12+1,at:snapshot.at,retrograde:row.isRetro===true,rules:[]};
    });
    return {id:month,monthName:new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(annualYear,month,1))),first:month,last:month,sourceFirst:sourcePeriod.first,sourceLast:sourcePeriod.last,
      work:sourcePeriod.topics.Career,money:sourcePeriod.topics.Finance,family:sourcePeriod.topics.Relationships,monthlyFacts};
  });
}
