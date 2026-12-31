let tokenCache = null;
let tokenRequest = null;
const nodeCycleCache = new Map();
const cooldowns = new Map();

export class TransitProviderUnavailable extends Error {
  constructor(retryAfter) {
    super('Transit calculations are temporarily unavailable.');
    this.retryAfter = retryAfter;
  }
}

function checkCooldown(clientId) {
  const until = cooldowns.get(clientId);
  if (until > Date.now()) throw new TransitProviderUnavailable(Math.ceil((until-Date.now())/1000));
  cooldowns.delete(clientId);
}

function handleUnavailable(response, data, clientId) {
  const descriptions = (Array.isArray(data?.errors)?data.errors:[data])
    .flatMap(value=>[value?.detail,value?.message,value?.error]).filter(value=>typeof value==='string');
  const exhausted = response.status===403 && descriptions.some(text=>/insufficient (?:credit|balance)|not have sufficient credit/i.test(text));
  if (response.status!==429 && !exhausted) return;
  const header = response.headers?.get('retry-after');
  const provided = /^\d+$/.test(header??'') ? Number(header) : (Date.parse(header)-Date.now())/1000;
  const seconds = provided>0 ? Math.ceil(provided) : exhausted?300:60;
  cooldowns.set(clientId,Date.now()+seconds*1000);
  throw new TransitProviderUnavailable(seconds);
}

function credentials(env) {
  const clientId = String(env.PROKERALA_CLIENT_ID || '').trim();
  const clientSecret = String(env.PROKERALA_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) throw new Error('Transit calculation credentials are not configured.');
  return { clientId, clientSecret };
}

export function prokeralaConfigured(env = process.env) {
  return Boolean(String(env.PROKERALA_CLIENT_ID || '').trim() && String(env.PROKERALA_CLIENT_SECRET || '').trim());
}

export async function prokeralaAccessToken(env = process.env, fetchImpl = fetch, now = Date.now()) {
  const { clientId, clientSecret } = credentials(env);
  checkCooldown(clientId);
  if (tokenCache && tokenCache.clientId === clientId && tokenCache.expiresAt - 60_000 > now) return tokenCache.token;
  if (tokenRequest?.clientId === clientId) return tokenRequest.promise;
  const promise = requestProkeralaToken(clientId,clientSecret,fetchImpl,now);
  tokenRequest = {clientId,promise};
  try { return await promise; }
  finally { if(tokenRequest?.promise===promise) tokenRequest=null; }
}

async function requestProkeralaToken(clientId,clientSecret,fetchImpl,now) {
  const body = new URLSearchParams({ grant_type:'client_credentials', client_id:clientId, client_secret:clientSecret });
  const response = await fetchImpl('https://api.prokerala.com/token', {
    method:'POST',
    headers:{ 'Content-Type':'application/x-www-form-urlencoded', Accept:'application/json' },
    body:body.toString(),
    signal:AbortSignal.timeout(15_000)
  });
  const data = await response.json().catch(() => ({}));
  handleUnavailable(response,data,clientId);
  const token = typeof data?.access_token === 'string' ? data.access_token.trim() : '';
  if (!response.ok || !token) throw new Error('Transit calculation authentication failed.');
  const expiresIn = Math.max(60, Math.min(3600, Number(data.expires_in) || 3600));
  tokenCache = { clientId, token, expiresAt:now + expiresIn * 1000 };
  return token;
}

function pad(value) {
  return String(value).padStart(2, '0');
}

export function prokeralaBirthParams(birth) {
  const offsetMinutes = Math.round(Number(birth.tzone) * 60);
  const sign = offsetMinutes < 0 ? '-' : '+';
  const absolute = Math.abs(offsetMinutes);
  const offset = `${sign}${pad(Math.floor(absolute / 60))}:${pad(absolute % 60)}`;
  return {
    ayanamsa:'1',
    coordinates:`${Number(birth.lat)},${Number(birth.lon)}`,
    datetime:`${birth.year}-${pad(birth.month)}-${pad(birth.day)}T${pad(birth.hour)}:${pad(birth.min)}:00${offset}`,
    la:'en'
  };
}

const WESTERN_SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
export const NAKSHATRAS = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];

export function nakshatraFromLongitude(value) {
  if (value === null || value === undefined || value === '') return { nakshatra:null, pada:null };
  const longitude = Number(value);
  if (!Number.isFinite(longitude)) return { nakshatra:null, pada:null };
  const normalized = ((longitude % 360) + 360) % 360;
  const nakshatraSpan = 360 / 27;
  const padaSpan = nakshatraSpan / 4;
  const index = Math.min(26, Math.floor(normalized / nakshatraSpan));
  return {
    nakshatra:NAKSHATRAS[index],
    pada:Math.min(4, Math.floor((normalized - index * nakshatraSpan) / padaSpan) + 1)
  };
}

export function prokeralaPlanetRows(response) {
  const rows = response?.data?.planet_position;
  if (!Array.isArray(rows)) throw new Error('The calculation service did not return planetary positions.');
  return rows.flatMap(item => {
    const sign = WESTERN_SIGNS[Number(item?.rasi?.id)];
    const name = String(item?.name || '').trim();
    if (!name || !sign) return [];
    const fullDegree = item.longitude != null && item.longitude !== '' && Number.isFinite(Number(item.longitude)) ? Number(item.longitude) : null;
    const localDegree = item.degree != null && item.degree !== '' && Number.isFinite(Number(item.degree)) ? Number(item.degree) : null;
    const lunarMansion = fullDegree === null ? { nakshatra:null, pada:null } : nakshatraFromLongitude(fullDegree);
    return [{
      name,
      sign,
      normDegree:localDegree,
      fullDegree,
      nakshatra:lunarMansion.nakshatra,
      pada:lunarMansion.pada,
      isRetro:Boolean(item.is_retrograde)
    }];
  });
}

export async function prokeralaGet(pathname, params, env = process.env, fetchImpl = fetch) {
  const {clientId} = credentials(env);
  const token = await prokeralaAccessToken(env, fetchImpl);
  checkCooldown(clientId);
  const url = new URL(`https://api.prokerala.com/v2/${String(pathname).replace(/^\/+/, '')}`);
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  });
  const response = await fetchImpl(url, {
    headers:{ Authorization:`Bearer ${token}`, Accept:'application/json' },
    signal:AbortSignal.timeout(20_000)
  });
  const data = await response.json().catch(() => ({}));
  handleUnavailable(response,data,clientId);
  if (!response.ok) throw new Error(String(data?.message || data?.error || `Transit calculation request failed (${response.status}).`).slice(0, 300));
  return data;
}

function atLocalNoon(date, birth) {
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) throw new Error('A valid transit date is required.');
  return {
    ...birth,
    year:value.getUTCFullYear(), month:value.getUTCMonth()+1, day:value.getUTCDate(), hour:12, min:0
  };
}

function dayKey(date) { return new Date(date).toISOString().slice(0, 10); }
function addDays(date, days) { const value=new Date(date); value.setUTCDate(value.getUTCDate()+days); return value; }
function moveDays(date, days) { return new Date(new Date(date).getTime()+days*86_400_000); }
function normalizedLongitude(value) { return ((Number(value)%360)+360)%360; }
function shortestLongitudeChange(from,to) { return ((normalizedLongitude(to)-normalizedLongitude(from)+540)%360)-180; }
function planetAtLongitude(name,longitude) {
  const fullDegree=normalizedLongitude(longitude),index=Math.floor(fullDegree/30),lunarMansion=nakshatraFromLongitude(fullDegree);
  return {name,sign:WESTERN_SIGNS[index],normDegree:fullDegree%30,fullDegree,nakshatra:lunarMansion.nakshatra,pada:lunarMansion.pada,isRetro:true};
}

export async function prokeralaNodeCycle({ birth, referenceDate=new Date(), upcomingDays=14, env=process.env, fetchImpl=fetch }) {
  const sharedKey=`${dayKey(referenceDate)}|${Number(birth.tzone)||0}|${upcomingDays}`;
  const shared=nodeCycleCache.get(sharedKey);
  if(shared&&shared.expiresAt>Date.now())return shared.promise;
  const positionsAt=async date=>{
    const key=dayKey(date);
    const response=await prokeralaGet('astrology/planet-position',{
      ...prokeralaBirthParams(atLocalNoon(`${key}T00:00:00Z`,birth)), planets:'101,102'
    },env,fetchImpl);
    const rows=prokeralaPlanetRows(response);
    const value={ date:key, rahu:rows.find(row=>row.name.toLowerCase()==='rahu'), ketu:rows.find(row=>row.name.toLowerCase()==='ketu') };
    if(!value.rahu||!value.ketu)throw new Error('The calculation service did not return both Rahu and Ketu positions.');
    return value;
  };
  const promise=calculateNodeCycle({referenceDate,upcomingDays,positionsAt});
  nodeCycleCache.set(sharedKey,{promise,expiresAt:Date.now()+24*60*60*1000});
  try{return await promise;}
  catch(error){
    if(nodeCycleCache.get(sharedKey)?.promise===promise) nodeCycleCache.delete(sharedKey);
    throw error;
  }
}

export async function calculateNodeCycle({referenceDate,upcomingDays=14,positionsAt}) {
  const reference=new Date(referenceDate);
  const current=await positionsAt(reference),anchor=await positionsAt(addDays(reference,30));
  const dailyMotion=shortestLongitudeChange(current.rahu.fullDegree,anchor.rahu.fullDegree)/30;
  if(!Number.isFinite(dailyMotion)||dailyMotion>=-0.005||dailyMotion<-0.2)throw new Error('The calculation service returned an unusable Rahu motion rate. Please try again later.');
  const rate=Math.abs(dailyMotion),longitude=normalizedLongitude(current.rahu.fullDegree);
  const signFloor=Math.floor(longitude/30)*30;
  const currentStart=moveDays(reference,-((signFloor+30-longitude)/rate));
  const currentEnd=moveDays(reference,(longitude-signFloor)/rate);
  const useUpcoming=(currentEnd-reference)/86_400_000<=upcomingDays;
  const selectedStart=useUpcoming?currentEnd:currentStart;
  const selectedEnd=useUpcoming?moveDays(selectedStart,30/rate):currentEnd;
  const localPositions=date=>{
    const elapsed=(new Date(date)-reference)/86_400_000;
    const rahu=planetAtLongitude('Rahu',longitude+dailyMotion*elapsed);
    return {date:dayKey(date),rahu,ketu:planetAtLongitude('Ketu',rahu.fullDegree+180)};
  };
  const selectedProbe=localPositions(moveDays(selectedStart,1));
  const stages=[],span=360/27;
  let stageStart=new Date(selectedStart),guard=0;
  while(stageStart<selectedEnd&&guard++<12){
    const stage=localPositions(moveDays(stageStart,0.25));
    const distanceToBoundary=planet=>{const remainder=normalizedLongitude(planet.fullDegree)%span;return (remainder<0.001?span:remainder)/rate;};
    const stageEnd=new Date(Math.min(selectedEnd.getTime(),moveDays(stageStart,Math.min(distanceToBoundary(stage.rahu),distanceToBoundary(stage.ketu))).getTime()));
    stages.push({start:dayKey(stageStart),end:dayKey(stageEnd),rahu:{sign:stage.rahu.sign,nakshatra:stage.rahu.nakshatra},ketu:{sign:stage.ketu.sign,nakshatra:stage.ketu.nakshatra}});
    if(stageEnd>=selectedEnd)break;
    stageStart=moveDays(stageEnd,0.01);
  }
  const result={
    referenceDate:dayKey(reference),useUpcoming,
    current:{start:dayKey(currentStart),end:dayKey(currentEnd),rahu:current.rahu,ketu:current.ketu},
    selected:{start:dayKey(selectedStart),end:dayKey(selectedEnd),rahu:selectedProbe.rahu,ketu:selectedProbe.ketu,stages},
    apiCalls:2
  };
  return result;
}

export function resetProkeralaTokenForTests() {
  tokenCache = null;
  tokenRequest = null;
  cooldowns.clear();
  nodeCycleCache.clear();
}
