import http from 'node:http';
import {byKundliJobId,cancelKundliJobs,findKundliJob,kundliIdentity,startKundliJob} from './kundli-jobs.mjs';
import {buildTranslatedKundli} from './kundli-document-translation.mjs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { buildKundliPdf } from './plain-report.mjs';
import { analyseRahuKetu, buildRahuKetuPdf } from './rahu-ketu-report.mjs';
import { writeClaudeRahuKetuReading } from './claude-rahu-ketu.mjs';
import { clearSessionCookie, consumeUsage, createSession, deleteAccount, deleteSession, initialiseAccounts, loadBirthProfile, loadKundli, saveKundli, registerUser, rememberProcessorReference, saveBirthProfile, saveReplyReport, sessionCookie, userFromRequest, usingPersistentAccounts, verifyUser } from './auth.mjs';
import { forgetOtpAccount, initialiseOtpAccounts, requestDeletionCode, requestOtp, verifyDeletionCode, verifyOtp } from './otp-auth.mjs';
import { asksForDashaTiming, businessTimelinePrompt, businessTimelineQuestion, chartContext, chatLanguage, childChartRequest, childQuestionScope, childReadingPrompt, cleanAiQuestion, createAstroChatReply, createMeeraReply, createRishiReply, currentTransitBirth, ensureChatLanguage, forgetAiAccount, forecastAntardashas, forecastTransitDates, initialiseAiChat, isTempleVisitQuestion, loadAiHistory, loadAiProfile, meeraConfigured, parentingReadingPrompt, personalRelationshipReply, rahuKetuRequest, saveAiMessage, saveAiProfile, verifiedMeanNodeCycle } from './ai-chat.mjs';
import { prokeralaBirthParams, prokeralaConfigured, prokeralaGet, prokeralaNodeCycle, prokeralaPlanetRows, TransitProviderUnavailable } from './prokerala.mjs';
import { dashaForRahuKetuStart, fallbackNatalRows, fallbackRahuKetuCycle } from './rahu-ketu-calculations.mjs';
import { buildChartForecast, checkedForecastSummary, completeAnnualSections, forecastInterpretationPrompt, forecastTransitInput, forecastWindow, numerologySummary } from './chart-forecast.mjs';
import { divineWealthConfigured, downloadDivineWealth, refreshDivineWealth, startDivineWealth } from './wealth-report.mjs';
import { gemstoneReply, isGemstoneQuestion, rishiGemstoneChoice, verifiedGemstoneOptions } from './gemstone-guidance.mjs';
import { isRelationshipReading, practicalRelationshipReply, relationshipReadingPrompt } from './relationship-guidance.mjs';
import { explainTarotSpread, prepareTarotQuestion } from './tarot-guide.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const endpointNames = [
  'astro_details', 'planets', 'basic_panchang',
  'horo_chart/D9', 'horo_chart/D2', 'horo_chart/D7', 'horo_chart/D10', 'horo_chart/D12',
  'current_vdasha', 'major_vdasha', 'shadbala', 'bhavabala', 'sarvashtak',
  'kp_planets', 'kp_house_cusps', 'major_yogini_dasha', 'simple_manglik', 'kalsarpa_details'
];
const assetTypes = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp':'image/webp' };
const siteArtwork = new Set(['/site-sage.webp','/site-rishi-hero.webp','/site-ganesha.webp','/site-shiva.webp','/site-forecasts.webp','/site-tarot.webp','/site-rishi.webp','/site-meera.webp','/site-arjun.webp']);
const chartCache = new Map();
const premiumReportCache = new Map();
const kundliSources = new Map();
const forecastCache = new Map();
const savedForecastCache = new Map();
const wealthReportCache = new Map();
const CACHE_TTL = 24 * 60 * 60 * 1000;
const FORECAST_TTL = 6 * 60 * 60 * 1000;
const SIGNS = ['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces'];

async function loadEnv() {
  try {
    const lines = (await readFile(path.join(root, '.env'), 'utf8')).split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, '$2');
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

export function validateBirth(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Enter valid birth details.');
  const out = {};
  const ranges = { day: [1, 31], month: [1, 12], year: [1800, 2100], hour: [0, 23], min: [0, 59], lat: [-90, 90], lon: [-180, 180], tzone: [-12, 14] };
  for (const [key, [min, max]] of Object.entries(ranges)) {
    const value = input[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw new Error(`Check ${key}: expected a number from ${min} to ${max}.`);
    if (['day', 'month', 'year', 'hour', 'min'].includes(key) && !Number.isInteger(value)) throw new Error(`Check ${key}: expected a whole number.`);
    out[key] = value;
  }
  const date = new Date(Date.UTC(out.year, out.month - 1, out.day));
  if (date.getUTCFullYear() !== out.year || date.getUTCMonth() !== out.month - 1 || date.getUTCDate() !== out.day) throw new Error('Enter a real calendar date.');
  if (input.place !== undefined) {
    if (typeof input.place !== 'string' || input.place.trim().length < 2 || input.place.trim().length > 160) throw new Error('Enter a valid place of birth.');
    out.place = input.place.trim();
  }
  return out;
}

function send(res, status, data, extraHeaders = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders });
  res.end(JSON.stringify(data));
}

async function readJson(req, limit = 16_384) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > limit) throw new Error('Request is too large.');
  }
  return JSON.parse(raw || '{}');
}

export async function geocodePlace(place, fetchImpl = fetch) {
  const query = typeof place === 'string' ? place.trim() : '';
  if (query.length < 2 || query.length > 160) throw new Error('Enter a town, city or village for the place of birth.');
  const parts = query.split(',').map(part => part.trim()).filter(Boolean);
  const params = new URLSearchParams({ format: 'jsonv2', limit: '5', addressdetails: '1', 'accept-language': 'en' });
  if (parts.length >= 2) {
    params.set('city', parts[0]);
    params.set('country', parts.at(-1));
    if (parts.length >= 3) params.set('state', parts.at(-2));
    if (parts.length >= 4) params.set('county', parts.slice(1, -2).join(', '));
  } else {
    params.set('q', query);
  }
  const response = await fetchImpl(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { 'User-Agent': 'Astrovaish/1.0 (https://astrovaish.com)', Accept: 'application/json' },
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error('The location service is temporarily unavailable. Please try again.');
  const matches = await response.json();
  const preferredTypes = new Set(['city', 'town', 'village', 'hamlet', 'municipality', 'locality']);
  const match = Array.isArray(matches) ? matches.find(item => item?.category === 'place' && preferredTypes.has(item?.type)) || matches[0] : null;
  const lat = Number(match?.lat), lon = Number(match?.lon);
  if (!match || !Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error('That place could not be found. Add the district, state or country and try again.');
  return { place: String(match.display_name || query).slice(0, 160), lat, lon };
}

export async function searchPlaces(query, fetchImpl = fetch) {
  const term = typeof query === 'string' ? query.trim() : '';
  if (term.length < 2 || term.length > 100) throw new Error('Type at least two letters of the birth place.');
  const params = new URLSearchParams({ name: term, count: '6', language: 'en', format: 'json' });
  const response = await fetchImpl(`https://geocoding-api.open-meteo.com/v1/search?${params}`, {
    headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error('Place suggestions are temporarily unavailable.');
  const data = await response.json();
  const seen = new Set();
  return (Array.isArray(data?.results) ? data.results : []).flatMap(item => {
    const lat = Number(item.latitude), lon = Number(item.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];
    const parts = [item.name, item.admin2, item.admin1, item.country].filter((value, index, all) => value && all.indexOf(value) === index);
    const place = parts.join(', ').slice(0, 160);
    if (!place || seen.has(place)) return [];
    seen.add(place);
    return [{ place, lat, lon, ...(item.timezone ? { timeZone:item.timezone } : {}) }];
  });
}

export async function createPremiumReport({ name, gender, birth, language = 'en' }, fetchImpl = fetch, env = process.env) {
  const cleanName = typeof name === 'string' && name.trim() ? name.trim().slice(0, 80) : 'Astrovaish Client';
  if (!['male', 'female'].includes(gender)) throw new Error('Select male or female for the premium Kundli.');
  if (!['en','hi'].includes(language)) throw new Error('Unsupported Premium Kundli language.');
  const details = validateBirth(birth);
  if (!details.place) throw new Error('Select a valid place of birth.');
  const form = new URLSearchParams({
    name: cleanName, gender,
    day: String(details.day), month: String(details.month), year: String(details.year),
    hour: String(details.hour), min: String(details.min),
    latitude: String(details.lat), longitude: String(details.lon), timezone: String(details.tzone),
    language, place: details.place, chart_style: 'SOUTH_INDIAN',
    footer_link: 'https://astrovaish.com',
    logo_url: 'https://astrovaish.com/assets/report/ganesha-cover.png',
    company_name: 'Astrovaish',
    company_info: 'Astrovaish provides clear, responsible Vedic astrology reports for personal reflection and informed decision-making.',
    domain_url: 'https://astrovaish.com',
    company_email: env.ASTROVAISH_COMPANY_EMAIL || 'contact@astrovaish.com',
    company_landline: env.ASTROVAISH_COMPANY_LANDLINE || 'Not provided',
    company_mobile: env.ASTROVAISH_COMPANY_MOBILE || 'Not provided'
  });
  const authHeaders = [];
  if (env.ASTROLOGY_USER_ID && env.ASTROLOGY_API_KEY) authHeaders.push({ Authorization: `Basic ${Buffer.from(`${env.ASTROLOGY_USER_ID}:${env.ASTROLOGY_API_KEY}`).toString('base64')}` });
  if (env.ASTROLOGY_ACCESS_TOKEN) authHeaders.push({ 'x-astrologyapi-key': env.ASTROLOGY_ACCESS_TOKEN });
  if (!authHeaders.length) throw new Error('AstrologyAPI credentials are not configured.');
  let lastError = 'AstrologyAPI rejected the premium report request.';
  for (const auth of authHeaders) {
    const response = await fetchImpl('https://pdf.astrologyapi.com/v1/premium_kundli_report', {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: form.toString(),
      signal: AbortSignal.timeout(120000)
    });
    const content = await response.text();
    let data;
    try { data = JSON.parse(content); } catch { data = {}; }
    const pdfUrl = data?.response?.pdf_url ?? data?.pdf_url;
    if (response.ok && typeof pdfUrl === 'string' && /^https:\/\//.test(pdfUrl)) return { pdfUrl, name: cleanName };
    lastError = String(data?.message || data?.error || `Premium report request failed (${response.status}).`).slice(0, 400);
    if (![401, 403].includes(response.status)) break;
  }
  throw new Error(lastError);
}

function cacheKey(birth) {
  return ['day', 'month', 'year', 'hour', 'min', 'lat', 'lon', 'tzone'].map(key => birth[key]).join('|');
}

function providerBirthFields(birth) {
  return Object.fromEntries(['day','month','year','hour','min','lat','lon','tzone'].map(name=>[name,birth[name]]));
}

function cachedChart(birth) {
  const key = cacheKey(birth);
  const entry = chartCache.get(key);
  if (!entry || Date.now() - entry.createdAt > CACHE_TTL) {
    chartCache.delete(key);
    return null;
  }
  return entry.value;
}

export async function providerCall(endpoint, birth, fetchImpl = fetch) {
  const token = process.env.ASTROLOGY_ACCESS_TOKEN;
  const user = process.env.ASTROLOGY_USER_ID;
  const key = process.env.ASTROLOGY_API_KEY;
  const headers = { 'Accept-Language': 'en' };
  const providerBirth = providerBirthFields(birth);
  let body;
  if (token) {
    headers['x-astrologyapi-key'] = token;
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(providerBirth);
  } else {
    headers.Authorization = `Basic ${Buffer.from(`${user}:${key}`).toString('base64')}`;
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = new URLSearchParams(Object.entries(providerBirth).map(([k, v]) => [k, String(v)])).toString();
  }
  const response = await fetchImpl(`https://json.astrologyapi.com/v1/${endpoint}`, { method: 'POST', headers, body, signal: AbortSignal.timeout(20000) });
  const content = await response.text();
  let data;
  try { data = JSON.parse(content); } catch { data = { message: 'The provider returned a non-JSON response.' }; }
  if (!response.ok) return { ok: false, status: response.status, error: typeof data?.message === 'string' ? data.message.slice(0, 300) : 'The provider rejected this request.' };
  if (data?.status === false) return { ok:false, status:422, error:String(data?.msg || data?.message || 'The astrology calculation was not accepted.').slice(0,300) };
  return { ok: true, data };
}

export async function forecastProviderCall(endpoint, payload = {}, fetchImpl = fetch, env = process.env) {
  const headers = { 'Accept-Language': 'en' };
  let body;
  if (env.ASTROLOGY_ACCESS_TOKEN) {
    headers['x-astrologyapi-key'] = env.ASTROLOGY_ACCESS_TOKEN;
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(payload);
  } else if (env.ASTROLOGY_USER_ID && env.ASTROLOGY_API_KEY) {
    headers.Authorization = `Basic ${Buffer.from(`${env.ASTROLOGY_USER_ID}:${env.ASTROLOGY_API_KEY}`).toString('base64')}`;
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = new URLSearchParams(Object.entries(payload).map(([key, value]) => [key, String(value)])).toString();
  } else throw new Error('AstrologyAPI credentials are not configured.');
  const response = await fetchImpl(`https://json.astrologyapi.com/v1/${endpoint}`, { method:'POST', headers, body, signal:AbortSignal.timeout(20000) });
  const content = await response.text();
  let data; try { data = JSON.parse(content); } catch { data = {}; }
  if (!response.ok || data?.status === false) throw new Error(String(data?.message || data?.error || 'The forecast provider rejected this request.').slice(0,300));
  return data;
}

async function cachedSavedForecast(key, run, cache = savedForecastCache) {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.createdAt < FORECAST_TTL) return { data:await cached.result, cacheHit:true };
  if (cache.size >= 512) {
    for (const [entryKey, entry] of cache) {
      if (Date.now() - entry.createdAt >= FORECAST_TTL) cache.delete(entryKey);
    }
    if (cache.size >= 512) cache.delete(cache.keys().next().value);
  }
  const entry = { createdAt:Date.now(), result:Promise.resolve().then(run) };
  cache.set(key, entry);
  try {
    return { data:await entry.result, cacheHit:false };
  } catch (error) {
    if (cache.get(key) === entry) cache.delete(key);
    throw error;
  }
}

async function savedNatalChart(userId, birth) {
  const result = await cachedSavedForecast(`natal|${userId}|${cacheKey(birth)}`, async () => {
    const known = await loadAiProfile(userId, birth);
    if (known) return known;
    const calculated = await providerCall('planets', birth);
    if (!calculated.ok || !Array.isArray(calculated.data) || !calculated.data.length) throw new Error('Your birth chart is temporarily unavailable. Please try again.');
    await saveAiProfile(userId, birth, calculated.data);
    return calculated.data;
  });
  return result.data;
}

function birthWithLocalTime(input) {
  const date = validateBirth({ ...input, tzone:0 });
  if (!date.place || typeof input.timeZone !== 'string') throw new Error('Choose the birthplace from the suggestions.');
  const wallTime = Date.UTC(date.year, date.month - 1, date.day, date.hour, date.min);
  let formatter;
  try {
    formatter = new Intl.DateTimeFormat('en', { timeZone:input.timeZone, timeZoneName:'longOffset' });
  } catch {
    throw new Error('Choose a birthplace with a valid time zone.');
  }
  const offsetAt = instant => {
    const label = formatter.formatToParts(instant).find(part => part.type === 'timeZoneName').value;
    const match = label.match(/([+-])(\d{2}):(\d{2})/);
    return match ? (Number(match[2]) * 60 + Number(match[3])) * (match[1] === '-' ? -1 : 1) : 0;
  };
  const candidates = new Set([offsetAt(wallTime - 86_400_000), offsetAt(wallTime + 86_400_000)]);
  const valid = [...candidates].filter(offset => offsetAt(wallTime - offset * 60_000) === offset);
  if (valid.length !== 1) throw new Error('The birth time falls during a clock change. Please check the local time and birthplace.');
  if (wallTime - valid[0] * 60_000 > Date.now()) throw new Error('Enter a birth date and time in the past.');
  return validateBirth({ ...date, tzone:valid[0] / 60 });
}

async function downloadPremiumSource(profile, sourceLanguage, signal) {
  const {pdfUrl}=await createPremiumReport({...profile,language:sourceLanguage});
  signal.throwIfAborted();
  const download=await fetch(pdfUrl,{signal:AbortSignal.timeout(120000),redirect:'error'});
  if(!download.ok)throw new Error('The Premium Kundli PDF could not be downloaded.');
  const chunks=[];
  let size=0;
  for await(const chunk of download.body){
    size+=chunk.byteLength;
    if(size>32*1024*1024)throw new Error('The Premium Kundli PDF is too large.');
    chunks.push(chunk);
  }
  const pdf=Buffer.concat(chunks);
  if(pdf.subarray(0,5).toString()!=='%PDF-')throw new Error('The Premium Kundli response is not a PDF.');
  return {pdf,pdfUrl};
}

async function childReadingChart(birth, question, now) {
  const [natal, dasha] = await Promise.all([
    providerCall('planets', birth),
    providerCall('current_vdasha', birth).catch(() => null)
  ]);
  if (!natal.ok) throw new Error('The child’s birth chart is temporarily unavailable. Please try again.');
  const chart = chartContext(natal.data, dasha?.ok ? dasha.data : null);
  if (!chart.ascendant || !chart.natal_planets.some(planet => planet.planet === 'Moon')) throw new Error('The calculation service returned an incomplete birth chart.');
  const major = chart.current_vimshottari_dasha_levels.find(period => period.level.startsWith('Mahadasha'))?.planet?.toLowerCase();
  if (['sun','moon','mars','mercury','jupiter','venus','saturn','rahu','ketu'].includes(major)) {
    const end = forecastTransitDates(question, now).at(-1);
    if (end > now) {
      const schedule = await providerCall(`sub_vdasha/${major}`, birth).catch(() => null);
      if (schedule?.ok) chart.forecast_antardashas = forecastAntardashas(schedule.data, now, end);
    }
  }
  return chart;
}

async function rahuKetuCalculations(userId,birth,now) {
  const profileKey=`${userId}|${cacheKey(birth)}`;
  let primaryUnavailable;
  if (process.env.ASTROVAISH_RAHU_KETU_PROVIDER === 'prokerala' && prokeralaConfigured()) {
    try {
      const params=prokeralaBirthParams(birth);
      const {data:natalPlanets}=await cachedSavedForecast(`rahu-primary-natal|${profileKey}`,async ()=>
        prokeralaPlanetRows(await prokeralaGet('astrology/planet-position',params)));
      const [cycle,{data:dasha}]=await Promise.all([
        prokeralaNodeCycle({birth,referenceDate:now}),
        cachedSavedForecast(`rahu-primary-dasha|${profileKey}`,()=>prokeralaGet('astrology/dasha-periods',params))
      ]);
      return {natalPlanets,cycle,dasha};
    } catch(error) {
      if (!(error instanceof TransitProviderUnavailable)) throw error;
      primaryUnavailable=error;
    }
  }
  const hasBackup=process.env.ASTROLOGY_ACCESS_TOKEN || (process.env.ASTROLOGY_USER_ID && process.env.ASTROLOGY_API_KEY);
  if (!hasBackup) throw primaryUnavailable??new Error('Transit calculations are temporarily unavailable.');
  try {
    const publishedCycle=verifiedMeanNodeCycle({referenceDate:now});
    const cyclePhase=publishedCycle ? (now.getTime()<Date.parse(publishedCycle.start) ? 'upcoming' : 'current') : 'calculated';
    const [natal,{data:cycle}]=await Promise.all([
      savedNatalChart(userId,birth),
      cachedSavedForecast(`rahu-astrologyapi-cycle|${now.toISOString().slice(0,10)}|${birth.tzone}|${cyclePhase}`,()=>
        fallbackRahuKetuCycle(birth,now,async input=>{
          const result=await providerCall('planets',input);
          if(!result.ok)throw new Error('Transit calculations are temporarily unavailable.');
          return result.data;
        }))
    ]);
    const natalPlanets=fallbackNatalRows(natal);
    const start=cycle.selected.start;
    const dasha=await cachedSavedForecast(`rahu-astrologyapi-dasha|${profileKey}|${start}`,async ()=>{
      const dasha_date=start.split('-').reverse().join('-');
      const response=await forecastProviderCall('current_vdasha_date',{...providerBirthFields(birth),dasha_date});
      const value=dashaForRahuKetuStart(response,start);
      if (!value) throw new Error('Dasha details are temporarily unavailable.');
      return value;
    }).then(result=>result.data).catch(()=>null);
    return {natalPlanets,cycle,dasha};
  } catch {
    throw primaryUnavailable??new TransitProviderUnavailable(60);
  }
}

async function chartForecastFor(userId, birth, window, gender) {
  const profileKey = `${userId}|${cacheKey(birth)}`;
  const day = window.start.toISOString().slice(0,10);
  const optionalCalculation = async (key, endpoint, input) => {
    const result = await cachedSavedForecast(key, async () => {
      const response = await providerCall(endpoint, input);
      if (!response.ok) throw new Error('A forecast calculation is temporarily unavailable.');
      return response.data;
    }).catch(() => null);
    return result?.data ?? null;
  };
  const [natal, dasha, samples] = await Promise.all([
    savedNatalChart(userId, birth),
    optionalCalculation(`dasha|${profileKey}|${day}`, 'current_vdasha', birth),
    Promise.all(window.checkpoints.map(async date => {
      const input = forecastTransitInput(date, window.timeZone);
      const planets = await optionalCalculation(`transit|${cacheKey(input)}`, 'planets', input);
      return { day:date, planets:Array.isArray(planets) ? planets : [] };
    }))
  ]);
  const major = chartContext(natal, dasha).current_vimshottari_dasha_levels
    .find(({ level }) => level.startsWith('Mahadasha'))?.planet.toLowerCase();
  const needsSchedule = ['monthly','yearly'].includes(window.period);
  const schedule = needsSchedule && ['sun','moon','mars','mercury','jupiter','venus','saturn','rahu','ketu'].includes(major)
    ? await optionalCalculation(`antardasha|${profileKey}|${major}`, `sub_vdasha/${major}`, birth) : [];
  const forecast = buildChartForecast({ window, natal, dasha, schedule, samples });
  let summary = '';
  if (needsSchedule && forecast.checkpoints.length && ['male','female'].includes(gender) && birth.place?.includes(',')) {
    const question = window.period === 'monthly'
      ? 'What should I focus on during the next month according to my birth chart?'
      : 'What should I focus on during the next twelve months according to my birth chart?';
    summary = await createAstroChatReply({ question, birth, gender, language:'en', readingPrompt:forecastInterpretationPrompt(forecast) })
      .catch(() => '');
  }
  if (forecast.annualSections) {
    forecast.annualSections = completeAnnualSections(summary, forecast);
  } else if (summary) {
    const checked = checkedForecastSummary(summary, forecast);
    if (checked) forecast.summary = checked;
  }
  return forecast;
}

function safeFilename(name) {
  return (typeof name === 'string' ? name : '').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase() || 'client';
}

function purgeAccountCaches(userId) {
  for (const cache of [savedForecastCache, forecastCache]) {
    for (const key of cache.keys()) if (key.split('|')[1] === userId) cache.delete(key);
  }
  for (const key of wealthReportCache.keys()) if (JSON.parse(key)[1] === userId) wealthReportCache.delete(key);
  cancelKundliJobs(userId);
  for (const [key, report] of premiumReportCache) if (report.userId === userId) premiumReportCache.delete(key);
}

const reportSources = new Set(['rishi-dev','meera','astro-chat','astrovaish','tarot']);
const reportReasons = new Set(['harmful','harassment','misleading','privacy','other']);
const isJson = req => /^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type'] ?? '');

async function serveAdminKundli(req, res, {pathname,searchParams}) {
  const password = process.env.ASTROVAISH_KUNDLI_ADMIN_PASSWORD;
  const headers = {'X-Robots-Tag':'noindex, nofollow', 'Referrer-Policy':'no-referrer'};
  if (!password || password.length < 12) return send(res,404,{error:'Not found.'},headers);
  const expected = Buffer.from(`Basic ${Buffer.from(`astrovaish-admin:${password}`).toString('base64')}`);
  const supplied = Buffer.from(req.headers?.authorization || '');
  if (supplied.length !== expected.length || !timingSafeEqual(supplied,expected)) {
    return send(res,401,{error:'Enter your Astrovaish admin credentials.'},{
      ...headers, 'WWW-Authenticate':'Basic realm="Astrovaish Kundli admin", charset="UTF-8"'
    });
  }

  const assets = {'/admin/kundli':'admin-kundli.html','/admin/kundli.js':'admin-kundli.js','/admin/kundli.css':'admin-kundli.css'};
  if (req.method === 'GET' && assets[pathname]) {
    const file = assets[pathname];
    const data = await readFile(path.join(root,'public',file));
    res.writeHead(200,{
      ...headers, 'Content-Type':assetTypes[path.extname(file)], 'Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      'X-Content-Type-Options':'nosniff'
    });
    return res.end(data);
  }

  const owner = 'admin-kundli';
  if (req.method === 'GET' && pathname === '/admin/kundli/places') {
    const places = await searchPlaces(searchParams.get('query'));
    return send(res,200,{places:places.filter(place=>place.timeZone)});
  }
  if (req.method === 'POST' && pathname === '/admin/kundli/jobs') {
    if (!isJson(req)) return send(res,415,{error:'Send the Kundli request as JSON.'});
    if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') {
      return send(res,403,{error:'Open the Astrovaish admin page to generate a Kundli.'});
    }
    const {name,gender,language,birth:details,allowDocumentTranslation} = (await readJson(req,4096)) ?? {};
    if (typeof name !== 'string' || !name.trim() || name.length > 80 || !['male','female'].includes(gender)) {
      return send(res,400,{error:'Enter the person’s name and gender.'});
    }
    if (!['en','ta','hi'].includes(language)) return send(res,400,{error:'Select English, Tamil or Hindi.'});
    if (language === 'ta' && allowDocumentTranslation !== true) {
      return send(res,400,{error:'Confirm that you have permission to share the complete Kundli for translation.'});
    }
    if (language === 'ta' && !process.env.SARVAM_API_KEY) {
      return send(res,503,{error:'Tamil Kundli generation is temporarily unavailable.'});
    }
    const profile = {name:name.trim(),gender,birth:birthWithLocalTime(details)};
    const prior = findKundliJob(owner,language,kundliIdentity(profile,language));
    if (prior && prior.status !== 'failed') {
      return send(res,prior.status === 'ready' ? 200 : 202,{id:prior.id,status:prior.status,pages:prior.pages});
    }
    const job = startKundliJob(owner,language,profile,{
      provider:providerCall,sarvamKey:process.env.SARVAM_API_KEY,
      translateDocument:language==='ta' ? (pdf,signal)=>buildTranslatedKundli(pdf,{signal}) : undefined,
      source:async signal => (await downloadPremiumSource(profile,language === 'hi' ? 'hi' : 'en',signal)).pdf
    });
    return send(res,202,{id:job.id,status:job.status});
  }

  const route = pathname.match(/^\/admin\/kundli\/jobs\/([a-f0-9-]{36})(\/download)?$/);
  if (req.method === 'GET' && route) {
    const [,id,download] = route;
    const job = byKundliJobId(owner,id);
    if (!job || (download && job.status !== 'ready')) return send(res,404,{error:'Report unavailable. Generate a new Kundli.'});
    if (!download) return send(res,200,{status:job.status,pages:job.pages,error:job.error});
    res.writeHead(200,{
      ...headers, 'Content-Type':'application/pdf','Content-Length':job.pdf.length,'Cache-Control':'no-store',
      'Content-Disposition':`attachment; filename="astrovaish-test-kundli-${job.language}.pdf"`
    });
    return res.end(job.pdf);
  }
  return send(res,404,{error:'Not found.'},headers);
}

function requestAddress(req) {
  const forwarded = req.headers?.['x-real-ip'];
  return process.env.RAILWAY_ENVIRONMENT && typeof forwarded === 'string' && isIP(forwarded)
    ? forwarded : (req.socket?.remoteAddress || 'local');
}

export function createServer() {
  const tarotRequests = new Map();
  const replyReportRequests = new Map();
  let activeTarotReplies = 0;
  return http.createServer(async (req, res) => {
    const requestUrl = new URL(req.url, 'http://localhost');
    const pathname = requestUrl.pathname;
    if (pathname === '/admin/kundli' || pathname.startsWith('/admin/kundli/') ||
        pathname === '/admin/kundli.js' || pathname === '/admin/kundli.css') {
      try { return await serveAdminKundli(req,res,requestUrl); }
      catch (error) {
        return send(res,400,{error:error instanceof SyntaxError ? 'Invalid Kundli request.' : error.message});
      }
    }
    const previewUser = process.env.PREVIEW_USER;
    const previewPassword = process.env.PREVIEW_PASSWORD;
    if (process.env.ENABLE_PREVIEW_AUTH === 'true' && previewUser && previewPassword) {
      const expected = Buffer.from(`Basic ${Buffer.from(`${previewUser}:${previewPassword}`).toString('base64')}`);
      const supplied = Buffer.from(req.headers?.authorization || '');
      if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
        res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="AstroVaish preview"', 'Cache-Control': 'no-store' });
        res.end('Authentication required');
        return;
      }
    }
    if (req.method === 'POST' && pathname === '/api/reply-reports') {
      if (!isJson(req)) return send(res,415,{error:'Send the report as JSON.'});
      let payload;
      try {
        payload = await readJson(req, 12_000);
      } catch {
        return send(res,400,{error:'Enter a valid reply report.'});
      }
      const { source, reason, excerpt } = payload ?? {};
      if (!reportSources.has(source) || !reportReasons.has(reason) || typeof excerpt !== 'string' ||
          !excerpt.trim() || excerpt.length > 2000) return send(res,400,{error:'Choose a reason and select a valid reply.'});
      try {
        const user = await userFromRequest(req);
        if (!user && source !== 'tarot') return send(res,401,{error:'Sign in to report this reply.'});
        const now = Date.now();
        const key = user ? `account:${user.id}` : requestAddress(req);
        for (const [address, entry] of replyReportRequests) if (entry.expires <= now) replyReportRequests.delete(address);
        const previous = replyReportRequests.get(key);
        if (previous?.count >= 10 || (!previous && replyReportRequests.size >= 1024)) {
          return send(res,429,{error:'Too many reports. Please try again later.'});
        }
        replyReportRequests.set(key,{count:(previous?.count ?? 0)+1, expires:previous?.expires ?? now+3_600_000});
        const reportId = await saveReplyReport({userId:user?.id ?? null,source,reason,excerpt:excerpt.trim()});
        return send(res,201,{reportId});
      } catch {
        return send(res,503,{error:'The report could not be saved. Try again.'});
      }
    }
    if (req.method === 'POST' && pathname === '/api/tarot-guide') {
      if (!isJson(req)) {
        return send(res, 415, { error:'Send the Tarot question as JSON.' });
      }
      if (!process.env.SARVAM_API_KEY?.trim()) return send(res, 503, { error:'The Tarot guide is temporarily unavailable.' });
      let input;
      try {
        input = await prepareTarotQuestion(await readJson(req, 14_000));
      } catch (error) {
        if (error.code === 'ERR_MODULE_NOT_FOUND') return send(res, 503, { error:'The Tarot guide is temporarily unavailable.' });
        return send(res, 400, { error:error instanceof SyntaxError ? 'Enter a valid Tarot question.' : error.message });
      }

      const address = requestAddress(req);
      const now = Date.now();
      for (const [key, value] of tarotRequests) {
        if (value.until <= now) tarotRequests.delete(key);
      }
      const client = tarotRequests.get(address);
      if (client?.count >= 12) return send(res, 429,
        { error:'The guide is getting too many requests. Try again shortly.' }, { 'Retry-After':String(Math.ceil((client.until - now) / 1000)) });
      if (activeTarotReplies >= 6 || (!client && tarotRequests.size >= 1024)) return send(res, 429,
        { error:'The guide is busy. Try again shortly.' }, { 'Retry-After':'5' });

      tarotRequests.set(address, client ? { ...client, count:client.count + 1 } : { count:1, until:now + 60_000 });
      activeTarotReplies++;
      try {
        return send(res, 200, { reply:await explainTarotSpread(input) });
      } catch {
        return send(res, 503, { error:'The Tarot guide is temporarily unavailable. Please try again.' });
      } finally {
        activeTarotReplies--;
      }
    }
    if (req.method === 'POST' && pathname === '/api/auth/register') {
      try {
        const user = await registerUser(await readJson(req));
        const session = await createSession(user.id);
        return send(res, 201, { user }, { 'Set-Cookie': sessionCookie(session.token, session.expiresAt, Boolean(process.env.RAILWAY_ENVIRONMENT)) });
      } catch (error) { return send(res, 400, { error: error instanceof SyntaxError ? 'Invalid registration request.' : error.message }); }
    }
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      try {
        const user = await verifyUser(await readJson(req));
        const session = await createSession(user.id);
        return send(res, 200, { user }, { 'Set-Cookie': sessionCookie(session.token, session.expiresAt, Boolean(process.env.RAILWAY_ENVIRONMENT)) });
      } catch (error) { return send(res, 401, { error: error instanceof SyntaxError ? 'Invalid login request.' : error.message }); }
    }
    if (req.method === 'POST' && pathname === '/api/auth/otp/request') {
      try {
        const challenge = await requestOtp(await readJson(req));
        return send(res, 200, challenge);
      } catch (error) { return send(res, 400, { error:error instanceof SyntaxError ? 'Invalid verification request.' : error.message }); }
    }
    if (req.method === 'POST' && pathname === '/api/auth/otp/verify') {
      try {
        const user = await verifyOtp(await readJson(req));
        const session = await createSession(user.id);
        return send(res, 200, { user }, { 'Set-Cookie':sessionCookie(session.token, session.expiresAt, Boolean(process.env.RAILWAY_ENVIRONMENT)) });
      } catch (error) { return send(res, 400, { error:error instanceof SyntaxError ? 'Invalid verification request.' : error.message }); }
    }
    if (req.method === 'POST' && pathname === '/api/auth/logout') {
      await deleteSession(req);
      return send(res, 200, { ok:true }, { 'Set-Cookie': clearSessionCookie(Boolean(process.env.RAILWAY_ENVIRONMENT)) });
    }
    if (req.method === 'GET' && pathname === '/api/auth/me') {
      const user = await userFromRequest(req);
      if (!user) return send(res, 401, { error:'Sign in to continue.' });
      const { id, name, email = null, phone = null } = user;
      return send(res, 200, { user:{ id, name, email, phone } });
    }
    const protectedApi = ['/api/kundli-edition','/api/premium-report','/api/rahu-ketu-report','/api/wealth-report','/api/forecast','/api/ai-chat','/api/birth-profile','/api/account'].some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`));
    const currentUser = protectedApi ? await userFromRequest(req) : null;
    if (protectedApi && !currentUser) return send(res, 401, { error:'Sign in to use Astrovaish reports and forecasts.' });
    if (req.method === 'POST' && pathname === '/api/account/deletion-code') {
      if (!isJson(req)) return send(res,415,{error:'Send the verification request as JSON.'});
      try {
        const {channel} = await readJson(req,1024);
        const {challengeId,destination} = await requestDeletionCode(currentUser,channel);
        return send(res,200,{challengeId,destination});
      } catch (error) {
        return send(res,400,{error:error instanceof SyntaxError ? 'Invalid verification request.' : error.message});
      }
    }
    if (req.method === 'DELETE' && pathname === '/api/account') {
      if (!isJson(req)) return send(res,415,{error:'Send the deletion request as JSON.'});
      try {
        const input = await readJson(req,1024);
        if (input?.confirmed !== true) return send(res,400,{error:'Confirm permanent account deletion.'});
        await verifyDeletionCode(currentUser,input);
      } catch (error) {
        return send(res,400,{error:error instanceof SyntaxError ? 'Invalid deletion request.' : error.message});
      }
      try {
        await deleteAccount(currentUser);
        forgetOtpAccount(currentUser);
        forgetAiAccount(currentUser.id);
        purgeAccountCaches(currentUser.id);
        replyReportRequests.delete(`account:${currentUser.id}`);
        return send(res,200,{ok:true},{'Set-Cookie':clearSessionCookie(Boolean(process.env.RAILWAY_ENVIRONMENT))});
      } catch {
        return send(res,503,{error:'Could not delete the account. Request a new code and try again.'});
      }
    }
    if (req.method === 'GET' && pathname === '/api/birth-profile') {
      return send(res,200,{profile:await loadBirthProfile(currentUser.id)});
    }
    if (req.method === 'GET' && pathname === '/api/birth-profile/chart') {
      try {
        const profile = await loadBirthProfile(currentUser.id);
        if (!profile?.birth) return send(res, 409, { error:'Save your birth details to see your chart.' });
        const natal = await savedNatalChart(currentUser.id, validateBirth(profile.birth));
        const chart = chartContext(natal);
        const moon = chart.natal_planets.find(planet => planet.planet.toLowerCase() === 'moon');
        const sun = chart.natal_planets.find(planet => planet.planet.toLowerCase() === 'sun');
        const summary = {
          ascendant:chart.ascendant?.sign ?? null,
          moonSign:moon?.sign ?? null,
          sunSign:sun?.sign ?? null,
          nakshatra:moon?.nakshatra ?? null,
          pada:moon?.pada >= 1 && moon.pada <= 4 ? moon.pada : null
        };
        if (!Object.values(summary).some(Boolean)) return send(res, 503, { error:'Your chart details are temporarily unavailable.' });
        return send(res, 200, { chart:summary });
      } catch {
        return send(res, 503, { error:'Your chart details are temporarily unavailable. Try opening your profile again shortly.' });
      }
    }
    if (req.method === 'PUT' && pathname === '/api/birth-profile') {
      try {
        const payload=await readJson(req);
        const birth=validateBirth(payload.birth);
        const name=typeof payload.name==='string'&&payload.name.trim()?payload.name.trim().slice(0,80):currentUser.name;
        const gender=['male','female'].includes(payload.gender)?payload.gender:'';
        return send(res,200,{profile:await saveBirthProfile(currentUser.id,{name,gender,birth})});
      } catch(error){return send(res,400,{error:error instanceof SyntaxError?'Invalid birth profile.':error.message});}
    }
    if (req.method === 'GET' && pathname === '/api/places') {
      try {
        return send(res, 200, { places: await searchPlaces(requestUrl.searchParams.get('query')) });
      } catch (error) {
        return send(res, 400, { error: error.message });
      }
    }
    if (req.method === 'GET' && pathname === '/api/geocode') {
      try {
        return send(res, 200, await geocodePlace(requestUrl.searchParams.get('place')));
      } catch (error) {
        return send(res, 400, { error: error.message });
      }
    }
    if (req.method === 'GET' && pathname === '/api/status') {
      return send(res, 200, {
        configured: Boolean(process.env.ASTROLOGY_ACCESS_TOKEN || (process.env.ASTROLOGY_USER_ID && process.env.ASTROLOGY_API_KEY)),
        accounts: usingPersistentAccounts(),
        otp: {
          email:Boolean(process.env.MSG91_AUTH_KEY && process.env.MSG91_EMAIL_WIDGET_ID),
          sms:Boolean(process.env.MSG91_AUTH_KEY && process.env.MSG91_SMS_WIDGET_ID),
          whatsapp:Boolean(process.env.MSG91_AUTH_KEY && process.env.MSG91_WHATSAPP_WIDGET_ID)
        },
        ai: Boolean(process.env.SARVAM_API_KEY),
        transitCalculations: prokeralaConfigured(),
        reportType: '150-page Premium Kundli'
      });
    }
    if (req.method === 'GET' && pathname === '/api/ai-chat/history') {
      const specialist = requestUrl.searchParams.get('specialist') ?? 'rishi-dev';
      if (!['rishi-dev', 'meera', 'astro-chat'].includes(specialist)) return send(res, 400, { error:'Choose an astrologer.' });
      try {
        return send(res, 200, { specialist, messages:await loadAiHistory(currentUser.id, 10, specialist) });
      } catch {
        return send(res, 503, { error:'Your conversation is temporarily unavailable.' });
      }
    }
    if (req.method === 'POST' && pathname === '/api/ai-chat') {
      try {
        const payload = await readJson(req, 24_000);
        const question = cleanAiQuestion(payload.question);
        const language = chatLanguage(payload.language, question);
        const specialist = payload.specialist ?? 'rishi-dev';
        const astrologers = ['rishi-dev', 'meera', 'astro-chat'];
        if (specialist !== 'compare' && !astrologers.includes(specialist)) return send(res, 400, { error:'Choose an astrologer.' });
        const practicalReply = practicalRelationshipReply(question, language);
        if (practicalReply) {
          if (specialist === 'compare') return send(res, 200, { specialist, answers:[{ specialist:'astrovaish', reply:practicalReply }] });
          await saveAiMessage(currentUser.id, 'user', question, specialist);
          await saveAiMessage(currentUser.id, 'assistant', practicalReply, specialist);
          return send(res, 200, { specialist, reply:practicalReply });
        }
        const childScope = childQuestionScope(question);
        if (childScope === 'child' && !payload.childBirth) {
          const reply = childChartRequest(language);
          return send(res, 200, { specialist, needsChildChart:true, reply,
            ...(specialist === 'compare' ? { answers:[{ specialist:'rishi-dev', reply }] } : {}) });
        }
        const templeVisit = isTempleVisitQuestion(question);
        if (specialist === 'meera' && !meeraConfigured()) throw new Error('Meera is not configured yet.');
        const configuredLimit = Number(process.env.ASTROVAISH_AI_DAILY_LIMIT);
        const limit = Number.isSafeInteger(configuredLimit) && configuredLimit > 0 ? configuredLimit : null;
        const userId = currentUser.id;
        if (limit) await consumeUsage(userId, 'AI astrologer questions', limit);
        if (payload.childBirth || childScope === 'parent') {
          const birth = payload.childBirth ? birthWithLocalTime(payload.childBirth) : validateBirth(payload.birth);
          const now = new Date();
          const readingPrompt = payload.childBirth ? childReadingPrompt : parentingReadingPrompt;
          const chart = payload.childBirth
            ? await childReadingChart(birth, question, now)
            : chartContext(await savedNatalChart(userId, birth));
          const input = { question, chart, language, asOf:now, readingPrompt };
          const read = name => {
            if (name === 'rishi-dev') return createRishiReply(input);
            if (name === 'meera') return createMeeraReply(input);
            return createAstroChatReply({ ...input, birth, gender:payload.gender, readingChart:chart });
          };
          if (specialist === 'compare') {
            const results = await Promise.allSettled(astrologers.map(read));
            const answers = results.map((result,index) => ({
              specialist:astrologers[index],
              ...(result.status === 'fulfilled' ? {reply:result.value} : {error:result.reason?.message || 'No answer available.'})
            }));
            return send(res, 200, { specialist, answers });
          }
          const reply = await read(specialist);
          if (!payload.childBirth) {
            await saveAiMessage(userId, 'user', question, specialist);
            await saveAiMessage(userId, 'assistant', reply, specialist);
          }
          return send(res, 200, { specialist, reply });
        }
        const birth = validateBirth(payload.birth);
        if (!templeVisit && isGemstoneQuestion(question)) {
          const [natal, {data:suggestions}] = await Promise.all([
            savedNatalChart(userId,birth),
            cachedSavedForecast(`gemstones|${userId}|${cacheKey(birth)}`, async () => {
              const result = await providerCall('basic_gem_suggestion',birth);
              if (!result.ok) throw new Error('The gemstone calculation is temporarily unavailable. Please try again.');
              return result.data;
            })
          ]);
          const chart = chartContext(natal);
          const gemstoneOptions = verifiedGemstoneOptions(chart,suggestions);
          const gemInput = { question, language, gemstoneOptions };
          const readGemstones = async name => {
            if (!gemstoneOptions.length) return gemstoneReply(null,gemstoneOptions,language);
            if (name === 'rishi-dev') return gemstoneReply(rishiGemstoneChoice(gemstoneOptions,question),gemstoneOptions,language);
            if (name === 'meera') return createMeeraReply(gemInput);
            return createAstroChatReply({ ...gemInput,birth,gender:payload.gender });
          };
          if (specialist === 'compare') {
            const results = await Promise.allSettled(astrologers.map(readGemstones));
            const answers = results.map((result,index) => ({
              specialist:astrologers[index],
              ...(result.status === 'fulfilled' ? {reply:result.value} : {error:result.reason?.message || 'No answer available.'})
            }));
            return send(res,200,{specialist,answers});
          }
          const reply = await readGemstones(specialist);
          await saveAiMessage(userId,'user',question,specialist);
          await saveAiMessage(userId,'assistant',reply,specialist);
          return send(res,200,{specialist,reply});
        }
        const now = new Date();
        const nodeRequest = templeVisit ? null : rahuKetuRequest(question, now);
        const businessTimeline = !nodeRequest && !templeVisit && businessTimelineQuestion(question);
        const dashaTiming = !nodeRequest && !templeVisit && asksForDashaTiming(question);
        const relationshipReading = !nodeRequest && !templeVisit && !businessTimeline && isRelationshipReading(question);
        const meanNodeCycle = verifiedMeanNodeCycle(nodeRequest);
        const astroInput = { question, birth, gender:payload.gender, meanNodeCycle, language };
        const history = specialist === 'compare' || specialist === 'astro-chat' || templeVisit ? [] : await loadAiHistory(userId, 10, specialist);
        const personalReply = meanNodeCycle || templeVisit || businessTimeline ? null : personalRelationshipReply(question, history);
        const buildChart = async () => {
          if (personalReply) return null;
          const needsNodeCalculation = nodeRequest && !meanNodeCycle;
          if (needsNodeCalculation && !prokeralaConfigured()) throw new Error('Rahu–Ketu transit calculations are temporarily unavailable.');
          const savedNatal = templeVisit ? null : await loadAiProfile(userId, birth);
          const outlookDates = nodeRequest || templeVisit ? [] : forecastTransitDates(question, now);
          const usesDashaSchedule = dashaTiming && !/\btransits?\b|கோச்சாரம்|பெயர்ச்சி|गोचर/iu.test(question);
          const transitDates = businessTimeline || usesDashaSchedule ? [] : outlookDates;
          const requiresDasha = !nodeRequest && !templeVisit;
          const canUseDasha = meanNodeCycle || (templeVisit && specialist !== 'rishi-dev');
          const dashaRequest = requiresDasha ? providerCall('current_vdasha', birth)
            : canUseDasha ? providerCall('current_vdasha', birth).catch(() => null) : null;
          const [planets, dasha, transitResults, nodeCycle] = await Promise.all([
            templeVisit ? savedNatalChart(userId, birth).then(data => ({ ok:true, data }))
              : savedNatal ? { ok:true, data:savedNatal } : providerCall('planets', birth),
            dashaRequest,
            Promise.all(transitDates.map(date => providerCall('planets', currentTransitBirth(birth, date)))),
            needsNodeCalculation ? prokeralaNodeCycle({ birth, ...nodeRequest }) : null
          ]);
          if (!planets.ok) throw new Error(planets.error);
          if (requiresDasha && !dasha.ok) throw new Error(dasha.error);
          const failedTransit = transitResults.find(result => !result.ok);
          if (failedTransit) throw new Error(failedTransit.error);
          if (!savedNatal && !templeVisit) await saveAiProfile(userId, birth, planets.data);
          const chart = chartContext(planets.data, dasha?.ok ? dasha.data : null, transitResults.map(result => result.data), transitDates.map(date => date.toISOString()));
          if (meanNodeCycle || nodeCycle) {
            const { rahu, ketu } = analyseRahuKetu({
              natalPlanets:planets.data,
              transitPlanets:meanNodeCycle
                ? [{ name:'Rahu', sign:meanNodeCycle.rahuSign }, { name:'Ketu', sign:meanNodeCycle.ketuSign }]
                : [nodeCycle.selected.rahu, nodeCycle.selected.ketu]
            });
            chart.rahu_ketu_cycle = meanNodeCycle ? { rahu, ketu, meanNodeCycle } : {
              start:nodeCycle.selected.start, end:nodeCycle.selected.end, rahu, ketu,
              ...(nodeCycle.useUpcoming ? { previousRahuSign:nodeCycle.current.rahu.sign, previousKetuSign:nodeCycle.current.ketu.sign } : {})
            };
          }
          if (meanNodeCycle || dashaTiming || outlookDates.length > 1) {
            const major = chart.current_vimshottari_dasha_levels.find(period => period.level.startsWith('Mahadasha'))?.planet?.toLowerCase();
            if (['sun','moon','mars','mercury','jupiter','venus','saturn','rahu','ketu'].includes(major)) {
              const schedule = await providerCall(`sub_vdasha/${major}`, birth).catch(() => null);
              if (schedule?.ok) {
                const from = meanNodeCycle ? new Date(meanNodeCycle.start) : now;
                const to = meanNodeCycle ? new Date(meanNodeCycle.end)
                  : outlookDates.length > 1 ? outlookDates.at(-1) : new Date(now.getTime() + 2 * 365 * 86_400_000);
                chart.forecast_antardashas = forecastAntardashas(schedule.data, from, to);
              }
            }
          }
          return chart;
        };
        const interpretationPrompt = chart => businessTimeline ? businessTimelinePrompt(question, chart, now)
          : relationshipReading ? relationshipReadingPrompt : '';
        const readAstroChat = (chart, id) => createAstroChatReply(businessTimeline || relationshipReading
          ? { ...astroInput, userId:relationshipReading ? id : undefined, readingChart:chart, readingPrompt:interpretationPrompt(chart) }
          : { ...astroInput, userId:id, templeChart:chart });
        if (specialist === 'astro-chat') {
          const chart = templeVisit || businessTimeline || relationshipReading ? await buildChart() : null;
          const reply = await readAstroChat(chart, userId);
          await saveAiMessage(userId, 'user', question, specialist);
          await saveAiMessage(userId, 'assistant', reply, specialist);
          return send(res, 200, { specialist, reply });
        }
        if (specialist === 'compare') {
          const sharedChart = buildChart();
          const replies = await Promise.allSettled([
            sharedChart.then(chart => personalReply ? ensureChatLanguage(personalReply, language) : createRishiReply({ question, chart, language, asOf:now })),
            sharedChart.then(chart => createMeeraReply({ question, chart, language, asOf:now,
              readingPrompt:interpretationPrompt(chart) })),
            templeVisit || businessTimeline || relationshipReading ? sharedChart.then(chart => readAstroChat(chart)) : readAstroChat(null)
          ]);
          const answers = replies.map((result, index) => ({
            specialist:astrologers[index],
            ...(result.status === 'fulfilled' ? { reply:result.value } : { error:result.reason?.message || 'No answer available.' })
          }));
          return send(res, 200, { specialist, answers });
        }
        const chart = await buildChart();
        const replyInput = { question, chart, history, language, asOf:now };
        const reply = specialist === 'rishi-dev'
          ? await createRishiReply(replyInput)
          : await createMeeraReply({ ...replyInput, readingPrompt:interpretationPrompt(chart) });
        await saveAiMessage(currentUser.id, 'user', question, specialist);
        await saveAiMessage(currentUser.id, 'assistant', reply, specialist);
        return send(res, 200, { specialist, reply });
      } catch (error) {
        return send(res, 400, { error:error instanceof SyntaxError ? 'Invalid AI astrologer request.' : error.message });
      }
    }
    if (req.method==='POST' && pathname==='/api/kundli-edition') {
      try {
        const payload=await readJson(req);
        const language=payload.language;
        if(!['en','ta','hi'].includes(language))return send(res,400,{error:'Select English, Tamil or Hindi.'});
        const saved=await loadBirthProfile(currentUser.id);
        const input=payload.birth?payload:saved;
        if(!input)return send(res,400,{error:'Save your birth details first.'});
        const birth=validateBirth(input.birth);
        if(!birth.place || !['male','female'].includes(input.gender))return send(res,400,{error:'Enter your birthplace and gender.'});
        const born=Date.UTC(birth.year,birth.month-1,birth.day,birth.hour,birth.min)-birth.tzone*3600000;
        if(born>Date.now())return send(res,400,{error:'Enter a birth date and time in the past.'});
        const profile={name:String(input.name||currentUser.name).trim().slice(0,80)||'Astrovaish Client',gender:input.gender,birth};
        const identity=kundliIdentity(profile,language);
        const completed=await loadKundli(currentUser.id,language,{identity,metadata:true});
        if(completed)return send(res,200,{id:completed.id,status:'ready',pages:completed.pages});
        const pending=findKundliJob(currentUser.id,language,identity);
        if(pending?.status==='running')return send(res,202,{id:pending.id,status:pending.status});
        if(language==='ta'&&!process.env.SARVAM_API_KEY)return send(res,503,{error:'Tamil Kundli generation is temporarily unavailable.'});
        await saveBirthProfile(currentUser.id,profile);
        const sourceLanguage=language==='hi'?'hi':'en';
        const sourceSlot=sourceLanguage==='hi'?'source-hi':'source';
        const sourceIdentity=kundliIdentity(profile);
        const sourceKey=`${currentUser.id}|${sourceIdentity}|${sourceLanguage}`;
        const job=startKundliJob(currentUser.id,language,profile,{
          provider:providerCall,sarvamKey:process.env.SARVAM_API_KEY,
          source:async signal=>{
            const already=kundliSources.get(sourceKey);
            if(already)return already;
            const operation=(async()=>{
              const source=await loadKundli(currentUser.id,sourceSlot,{identity:sourceIdentity});
              if(source)return source.pdf;
              signal.throwIfAborted();
              await consumeUsage(currentUser.id,'Premium Kundli',2);
              const {pdf,pdfUrl}=await downloadPremiumSource(profile,sourceLanguage,signal);
              if(!(await userFromRequest(req)))throw new Error('Sign in to continue.');
              await rememberProcessorReference(currentUser.id,'astrologyapi-pdf',pdfUrl);
              await saveKundli(currentUser.id,sourceSlot,{identity:sourceIdentity,id:randomUUID(),pdf,pages:0});
              return pdf;
            })();
            kundliSources.set(sourceKey,operation);
            try{return await operation;}finally{kundliSources.delete(sourceKey);}
          },
          save:pdf=>saveKundli(currentUser.id,language,pdf)
        });
        return send(res,202,{id:job.id,status:job.status});
      }catch(error){
        return send(res,400,{error:error instanceof SyntaxError?'Invalid Kundli request.':error.message});
      }
    }
    const kundliEdition=pathname.match(/^\/api\/kundli-edition\/(en|ta|hi)\/([a-f0-9-]{36})(\/download)?$/i);
    if(req.method==='GET'&&kundliEdition){
      const [,language,id,download]=kundliEdition;
      let entry;
      try {
        entry=await loadKundli(currentUser.id,language,{id,metadata:!download});
      } catch {
        return send(res,503,{error:'Kundli downloads are temporarily unavailable.'});
      }
      if(!entry){
        const job=byKundliJobId(currentUser.id,id);
        if(!download&&job?.language===language)return send(res,200,{status:job.status,error:job.error});
        return send(res,404,{error:'Kundli not found.'});
      }
      if(!download)return send(res,200,{status:'ready',pages:entry.pages});
      res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':entry.pdf.length,
        'Content-Disposition':`attachment; filename="astrovaish-kundli-${language}.pdf"`,'Cache-Control':'no-store'});
      res.end(entry.pdf);
      return;
    }
    if (req.method === 'POST' && pathname === '/api/premium-report') {
      try {
        await consumeUsage(currentUser.id,'Premium Kundli',2);
        const payload = await readJson(req);
        const birth=validateBirth(payload.birth);
        await saveBirthProfile(currentUser.id,{name:payload.name||currentUser.name,gender:payload.gender||'',birth});
        payload.birth=birth;
        const report = await createPremiumReport(payload);
        const id = randomUUID();
        const safeName = report.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'kundli';
        if (!(await userFromRequest(req))) return send(res,401,{error:'Sign in to continue.'});
        await rememberProcessorReference(currentUser.id,'astrologyapi-pdf',report.pdfUrl);
        premiumReportCache.set(id, { ...report, userId:currentUser.id, safeName, createdAt: Date.now() });
        return send(res, 200, { downloadUrl: `/api/premium-report/${id}`, filename: `astrovaish-${safeName}-premium-kundli.pdf`, pages: 150 });
      } catch (error) {
        return send(res, 400, { error: error instanceof SyntaxError ? 'Invalid report request.' : error.message });
      }
    }
    if (req.method === 'POST' && pathname === '/api/rahu-ketu-report') {
      try {
        const payload = await readJson(req);
        const birth = validateBirth(payload.birth);
        const interpretation = payload.interpretation ?? 'astrovaish';
        if (!['astrovaish','claude'].includes(interpretation)) return send(res,400,{error:'Choose a report interpretation.'});
        if (interpretation === 'claude' && !meeraConfigured()) return send(res,503,{error:'Claude reports are temporarily unavailable.'});
        const now = new Date();
        const {natalPlanets,cycle,dasha}=await rahuKetuCalculations(currentUser.id,birth,now);
        const transitPlanets=[cycle.selected.rahu,cycle.selected.ketu];
        const source='Verified Vedic calculations';
        const analysis = analyseRahuKetu({ natalPlanets, transitPlanets, cycle, dasha, source, asOf:now.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'}) });
        const name = typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim().slice(0,80) : 'Astrovaish Client';
        const language=payload.language==='ta'?'ta':'en';
        await saveBirthProfile(currentUser.id,{name,gender:payload.gender||'',birth});
        let claude = null;
        if (interpretation === 'claude') {
          const key = `rahu-claude-v4|${currentUser.id}|${cacheKey(birth)}|${language}|${cycle.selected.start}|${cycle.selected.end}`;
          try {
            ({data:claude} = await cachedSavedForecast(key, () => writeClaudeRahuKetuReading(analysis,language)));
          } catch(error) {
            return send(res,503,{error:error.message});
          }
        }
        const pdf = await buildRahuKetuPdf({name,birth,analysis,language,claude});
        const suffix=`rahu-ketu${language==='ta'?'-tamil':''}${claude?'-claude':''}-report`;
        res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':pdf.length,'Content-Disposition':`attachment; filename="astrovaish-${safeFilename(name)}-${suffix}.pdf"`,'Cache-Control':'no-store'}); res.end(pdf); return;
      } catch (error) {
        if(error instanceof TransitProviderUnavailable) return send(res,503,
          {error:'Transit calculations are temporarily unavailable. Please try again later.'},
          {'Retry-After':String(error.retryAfter)});
        return send(res,400,{error:error instanceof SyntaxError?'Invalid Rahu–Ketu request.':error.message});
      }
    }
    if (req.method === 'POST' && pathname === '/api/wealth-report') {
      try {
        const { language = 'en', requestId } = await readJson(req);
        if (!['en','ta','hi'].includes(language)) return send(res,400,{error:'Choose English, Tamil or Hindi.'});
        if (!divineWealthConfigured()) return send(res,503,{error:'The Wealth Report service is not configured yet.'});
        const profile = await loadBirthProfile(currentUser.id);
        if (!profile?.birth) return send(res,409,{error:'Enter and save your birth details to create this report.',code:'birth_profile_required'});
        const birth = validateBirth(profile.birth);
        if (!birth.place || !['male','female'].includes(profile.gender)) {
          return send(res,409,{error:'Save your birthplace and gender to create the Wealth Report.',code:'birth_profile_required'});
        }
        const name = profile.name || currentUser.name || 'Astrovaish reader';
        const key = JSON.stringify(['divine-wealth',currentUser.id,cacheKey(birth),birth.place,name,profile.gender,language]);
        if (requestId !== undefined) {
          const cached = wealthReportCache.get(key);
          if (!cached || Date.now() - cached.createdAt >= FORECAST_TTL || (await cached.result).id !== requestId) {
            return send(res,409,{error:'This report request expired or your birth profile changed. Start again from the Wealth tab.'});
          }
        }
        const { data:entry, cacheHit } = await cachedSavedForecast(key,async () => {
          const job = await startDivineWealth({birth,name,gender:profile.gender,language});
          await rememberProcessorReference(currentUser.id,'divineapi-pdf',job.statusUrl || job.pdfUrl);
          return {id:randomUUID(),job,statusRequest:null};
        },wealthReportCache);
        if (cacheHit && entry.job.statusUrl) {
          entry.statusRequest ??= refreshDivineWealth(entry.job)
            .then(job => { entry.job=job; })
            .finally(() => { entry.statusRequest=null; });
          await entry.statusRequest;
        }
        if (entry.job.failed) return send(res,502,{error:'The report provider could not finish your Wealth Report.'});
        if (!entry.job.pdfUrl) return send(res,202,{status:'processing',requestId:entry.id},{'Retry-After':'3'});
        const pdf = await downloadDivineWealth(entry.job);
        res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="astrovaish-wealth-report.pdf"','Cache-Control':'no-store'});
        return res.end(pdf);
      } catch (error) {
        if (error instanceof SyntaxError) return send(res,400,{error:'Invalid wealth report data.'});
        if (error instanceof TypeError || ['TimeoutError','AbortError'].includes(error.name)) {
          return send(res,503,{error:'The Wealth Report service is temporarily unavailable. Please try again.'});
        }
        return send(res,502,{error:error.message});
      }
    }
    if (req.method === 'POST' && pathname === '/api/forecast') {
      try {
        const payload = await readJson(req);
        const type = String(payload.type||'').toLowerCase();
        if (type === 'personal' || type === 'numerology') {
          const profile = await loadBirthProfile(currentUser.id);
          if (!profile?.birth) return send(res,409,{error:'Enter and save your birth details to see this reading.',code:'birth_profile_required'});
          const birth = validateBirth(profile.birth);
          const userKey = `${currentUser.id}|${cacheKey(birth)}`;
          if (type === 'numerology') {
            const name = (profile.name || currentUser.name || '').trim();
            if (!name) return send(res,409,{error:'Add your name to your saved birth details to see your numerology.'});
            const { day, month, year } = birth;
            const result = await cachedSavedForecast(`numerology|${userKey}|${name}`, async () => {
              await consumeUsage(currentUser.id,'horoscope',20);
              const data = await forecastProviderCall('numero_table',{day,month,year,name});
              return numerologySummary(data);
            });
            return send(res,200,{type,...result});
          }
          const window = forecastWindow(payload.period,payload.timeZone);
          const forecastKey = `personal|${userKey}|${window.period}|${window.start.toISOString()}|${window.timeZone}`;
          const result = await cachedSavedForecast(forecastKey, async () => {
            await consumeUsage(currentUser.id,'horoscope',20);
            return chartForecastFor(currentUser.id,birth,window,profile.gender);
          });
          if (result.data.checkpoints.length < result.data.plannedCheckpoints) savedForecastCache.delete(forecastKey);
          return send(res,200,{type,...result});
        }
        await consumeUsage(currentUser.id,'horoscope',20);
        if (type === 'vedic') {
          const savedBirth = payload.birth ?? (await loadBirthProfile(currentUser.id))?.birth;
          if (!savedBirth) return send(res,409,{error:'Enter and save your birth details to see this reading.',code:'birth_profile_required'});
          const birth = validateBirth(savedBirth);
          const key = `vedic|${currentUser.id}|${cacheKey(birth)}|${new Date().toISOString().slice(0,10)}`;
          const data = await cachedSavedForecast(key, () => forecastProviderCall('daily_nakshatra_prediction',birth), forecastCache);
          return send(res,200,{type,...data});
        }
        const sign = String(payload.sign||'').toLowerCase();
        if (!SIGNS.includes(sign) || !['daily','weekly','monthly'].includes(type)) throw new Error('Choose a valid sign and forecast period.');
        const endpoints = {daily:`sun_sign_prediction/daily/${sign}`,weekly:`horoscope_prediction/weekly/${sign}`,monthly:`horoscope_prediction/monthly/${sign}`};
        const key = `${type}|${sign}|${new Date().toISOString().slice(0,10)}`;
        const cached = forecastCache.get(key); if (cached && Date.now()-cached.createdAt<FORECAST_TTL) return send(res,200,{type,sign,data:cached.data,cacheHit:true});
        const data = await forecastProviderCall(endpoints[type],{timezone:5.5}); forecastCache.set(key,{createdAt:Date.now(),data}); return send(res,200,{type,sign,data,cacheHit:false});
      } catch (error) { return send(res,400,{error:error instanceof SyntaxError?'Invalid forecast request.':error.message}); }
    }
    const premiumDownload = pathname.match(/^\/api\/premium-report\/([0-9a-f-]+)$/i);
    if (req.method === 'GET' && premiumDownload) {
      const report = premiumReportCache.get(premiumDownload[1]);
      if (!report || Date.now() - report.createdAt > CACHE_TTL) {
        premiumReportCache.delete(premiumDownload[1]);
        return send(res, 410, { error: 'This report link expired. Generate the Kundli again.' });
      }
      if (report.userId !== currentUser.id) return send(res, 404, { error:'Report not found.' });
      try {
        const response = await fetch(report.pdfUrl, { signal: AbortSignal.timeout(120000) });
        if (!response.ok) return send(res, 502, { error: 'The completed PDF is temporarily unavailable.' });
        const pdf = Buffer.from(await response.arrayBuffer());
        if (pdf.subarray(0, 5).toString() !== '%PDF-') return send(res, 502, { error: 'The provider did not return a valid PDF.' });
        res.writeHead(200, {
          'Content-Type': 'application/pdf', 'Content-Length': pdf.length,
          'Content-Disposition': `attachment; filename="astrovaish-${report.safeName}-premium-kundli.pdf"`,
          'Cache-Control': 'no-store'
        });
        res.end(pdf);
        return;
      } catch {
        return send(res, 502, { error: 'The completed PDF could not be downloaded.' });
      }
    }
    if (req.method === 'POST' && pathname === '/api/chart') {
      if (!process.env.ASTROLOGY_ACCESS_TOKEN && !(process.env.ASTROLOGY_USER_ID && process.env.ASTROLOGY_API_KEY)) return send(res, 503, { error: 'Add AstrologyAPI credentials to .env, then restart the server.' });
      try {
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 4096) return send(res, 413, { error: 'Request is too large.' });
        }
        const birth = validateBirth(JSON.parse(raw));
        const cached = cachedChart(birth);
        if (cached) return send(res, 200, { ...cached, birth, cacheHit: true });
        const results = {};
        for (let start = 0; start < endpointNames.length; start += 4) {
          const batch = endpointNames.slice(start, start + 4);
          await Promise.all(batch.map(async endpoint => {
            try { results[endpoint] = await providerCall(endpoint, birth); }
            catch { results[endpoint] = { ok: false, error: 'Could not reach AstrologyAPI. Check the connection and try again.' }; }
          }));
        }
        const value = { birth, results };
        chartCache.set(cacheKey(birth), { createdAt: Date.now(), value });
        return send(res, 200, { ...value, cacheHit: false });
      } catch (error) {
        return send(res, 400, { error: error instanceof SyntaxError ? 'Invalid JSON request.' : error.message });
      }
    }
    if (req.method === 'POST' && pathname === '/api/report') {
      try {
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 2_000_000) return send(res, 413, { error: 'Report data is too large.' });
        }
        const payload = JSON.parse(raw);
        const birth = validateBirth(payload.birth);
        const chart = cachedChart(birth);
        const suppliedResults = payload.results && typeof payload.results === 'object' && !Array.isArray(payload.results) ? payload.results : null;
        const results = chart?.results || suppliedResults;
        if (!results) return send(res, 409, { error: 'Run the chart calculation first. The PDF uses the displayed result and will not spend extra API credits.' });
        const name = typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim().slice(0, 80) : 'Astrovaish Client';
        const pdf = await buildKundliPdf({ name, birth, results });
        const safeName = name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'kundli';
        res.writeHead(200, {
          'Content-Type': 'application/pdf',
          'Content-Length': pdf.length,
          'Content-Disposition': `attachment; filename="astrovaish-${safeName}-kundli.pdf"`,
          'Cache-Control': 'no-store'
        });
        res.end(pdf);
        return;
      } catch (error) {
        return send(res, 400, { error: error instanceof SyntaxError ? 'Invalid JSON request.' : 'Could not generate the Kundli report.' });
      }
    }
    if (req.method === 'GET' && pathname === '/assets/report/ganesha-cover.png') {
      try {
        const data = await readFile(path.join(root, 'assets', 'report', 'ganesha-cover.png'));
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' });
        res.end(data);
      } catch { send(res, 404, { error: 'Not found.' }); }
      return;
    }
    const isArtwork = siteArtwork.has(pathname);
    if (req.method !== 'GET' || (!isArtwork && !['/', '/index.html', '/privacy', '/delete-account', '/reply-report.js', '/app.js', '/app-otp.js', '/styles.css', '/otp.css', '/site.css', '/tarot', '/tarot.js', '/tarot.css', '/tarot-deck.js'].includes(pathname))) return send(res, 404, { error: 'Not found.' });
    const pageFiles = { '/':'index.html', '/tarot':'tarot.html', '/privacy':'privacy.html', '/delete-account':'delete-account.html' };
    const filename = pageFiles[pathname] ?? pathname.slice(1);
    try {
      const data = await readFile(path.join(root, 'public', filename));
      res.writeHead(200, { 'Content-Type': assetTypes[path.extname(filename)], 'Cache-Control': isArtwork ? 'public, max-age=86400' : 'no-store' });
      res.end(data);
    } catch { send(res, 404, { error: 'Not found.' }); }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await loadEnv();
  await initialiseAccounts();
  await initialiseOtpAccounts();
  await initialiseAiChat();
  const port = Number(process.env.PORT) || 3000;
  if (process.env.RAILWAY_ENVIRONMENT && !process.env.DATABASE_URL) {
    throw new Error('Connect a PostgreSQL database before enabling Astrovaish customer accounts.');
  }
  const host = process.env.RAILWAY_ENVIRONMENT ? '0.0.0.0' : '127.0.0.1';
  createServer().listen(port, host, () => console.log(`AstroVaish test page listening on ${host}:${port}`));
}
