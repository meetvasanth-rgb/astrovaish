import { dashaDate, verifiedMeanNodeCycle } from './ai-chat.mjs';
import { calculateNodeCycle, nakshatraFromLongitude } from './prokerala.mjs';

export function fallbackNatalRows(rows) {
  if (!Array.isArray(rows)) throw new Error('The calculation service did not return a birth chart.');
  const planets = rows.filter(row=>typeof row?.name==='string' && typeof row.sign==='string').map(row=>{
    const position=nakshatraFromLongitude(row.fullDegree);
    return {...row,nakshatra:position.nakshatra??row.nakshatra,pada:position.pada??row.nakshatra_pad??row.nakshatra_pada};
  });
  if (!['Ascendant','Moon'].every(name=>planets.some(row=>row.name.toLowerCase()===name.toLowerCase()))) {
    throw new Error('The calculation service did not return the Ascendant and Moon.');
  }
  return planets;
}

export async function fallbackRahuKetuCycle(birth, referenceDate, fetchPlanets) {
  const known=verifiedMeanNodeCycle({referenceDate});
  if (known) {
    const start=known.start.slice(0,10), end=known.end.slice(0,10);
    const selected={
      start,end,
      rahu:{name:'Rahu',sign:known.rahuSign,nakshatra:'Dhanishta',isRetro:true},
      ketu:{name:'Ketu',sign:known.ketuSign,nakshatra:'Ashlesha',isRetro:true},
      stages:[]
    };
    const useUpcoming=referenceDate.getTime()<Date.parse(known.start);
    return {
      useUpcoming,method:'Published sidereal mean-node ingress dates',apiCalls:0,selected,
      current:useUpcoming?{end:start,rahu:{sign:known.previousRahuSign},ketu:{sign:known.previousKetuSign}}:selected
    };
  }
  return calculateNodeCycle({referenceDate,positionsAt:async date=>{
    const rows=await fetchPlanets({...birth,year:date.getUTCFullYear(),month:date.getUTCMonth()+1,day:date.getUTCDate(),hour:12,min:0});
    if (!Array.isArray(rows)) throw new Error('The calculation service did not return transit positions.');
    const rahu=rows.find(row=>String(row?.name).toLowerCase()==='rahu');
    const ketu=rows.find(row=>String(row?.name).toLowerCase()==='ketu');
    if ([rahu,ketu].some(row=>row?.fullDegree==null || !Number.isFinite(Number(row.fullDegree)))) {
      throw new Error('The calculation service did not return both transit nodes.');
    }
    return {rahu,ketu};
  }});
}

export function dashaForRahuKetuStart(raw, cycleStart) {
  const time=dashaDate(cycleStart);
  const periods=['major','minor','sub_minor'].map(key=>{
    const period=raw?.[key];
    const start=dashaDate(period?.start),end=dashaDate(period?.end);
    if (typeof period?.planet!=='string' || !period.planet.trim() || !(start<=time && time<end)) return null;
    return {name:period.planet,start:new Date(start).toISOString(),end:new Date(end).toISOString()};
  });
  const [major,minor,sub]=periods;
  if (!major) return null;
  if (minor) major.antardasha=[minor];
  if (minor && sub) minor.pratyantardasha=[sub];
  return {data:{dasha_periods:[major]}};
}
