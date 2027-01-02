import {familyCharts,accountStorageHealthy} from './auth.mjs';
import {publicTextResponse} from './static-response.mjs';
import {reportNatalRows,reportDashaFacts,divineDashaConfigured} from './shared-report-chart.mjs';
import {renderLaunchPage,sitemap,purchaseReceipt} from './launch-seo.mjs';
import {cleanFunnelEvent,createRateGate,logFunnel} from './launch-ops.mjs';
import {crisisReply} from './chat-safety.mjs';
import {effectivePrice,bundleReports,reportBonusMinutes} from './launch-catalog.mjs';
import {reportEditions} from './report-editions.mjs';
import { bhavaHoroscopeConfigured } from './bhava-horoscope.mjs';
import { astrologerVoiceAvailable, astrologerVoiceKey, meeraVoiceLanguages, speakAstrologerReply, transcribeMeeraAudio } from './meera-voice.mjs';
import http from 'node:http';
import {byKundliJobId,cancelKundliJobs,findKundliJob,kundliIdentity,startKundliJob} from './kundli-jobs.mjs';
import {createProkeralaTamilKundli} from './prokerala-kundli.mjs';
import { vedicChartLayouts } from './vedic-chart-addon.mjs';
import { basicReportUpgrades } from './basic-report-reading.mjs';
import { birthReportTypes, createIllustratedReport, supportsBirthReportLanguage } from './illustrated-reports.mjs';
import { readPages } from './divine-life-report.mjs';
import { annualReport, annualUnavailable, annualHoroscopeEnabled } from './annual-horoscope.mjs';
import { doshaReportType } from './dosha-remedies.mjs';
import { doshaChatReply, doshaCheckEndpoint, doshaCheckStatus, doshaLocationReply, doshaLocationTurn, doshaRemedyRequest, isDoshaLocationPrompt } from './dosha-chat.mjs';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { buildKundliPdf } from './plain-report.mjs';
import { analyseRahuKetu, buildRahuKetuPdf } from './rahu-ketu-report.mjs';
import { writeClaudeRahuKetuReading } from './claude-rahu-ketu.mjs';
import { clearSessionCookie, consumeUsage, createSession, deleteAccount, deleteSession, initialiseAccounts, loadBirthProfile, loadKundli, loadPreferences, saveKundli, registerUser, rememberProcessorReference, saveBirthProfile, saveOnboarding, savePreferences, saveReplyReport, sessionCookie, userFromRequest, usingPersistentAccounts, verifyUser } from './auth.mjs';
import { appDisplayLanguages, loadDoshaScreening, loadPrices, reportPurchases, walletStore, saveDoshaScreening, savePrice } from './auth.mjs';
import { listProfileReports, loadProfileReport, saveProfileReport, saveProfileReportSummary } from './auth.mjs';
import { applyReportPayment, checkoutSamplePdf, openReportPurchase } from './report-checkout.mjs';
import { applyWalletPayment, walletActive, walletId, walletPacks, walletRequest, walletSessionResponse } from './wallet.mjs';
import { checkoutForBrowser, fetchCheckoutPayment, findOrderPayment, paymentMatches, razorpayLiveConfig, razorpayTestConfig, validRazorpaySignature, verifyCheckoutSignature } from './razorpay.mjs';
import { forgetOtpAccount, initialiseOtpAccounts, requestContactChangeCode, requestDeletionCode, requestOtp, verifyContactChange, verifyDeletionCode, verifyOtp } from './otp-auth.mjs';
import { asksForDashaTiming, astrovaishAstrologers, isAiSpecialist, isAstrovaishAstrologer, businessTimelinePrompt, businessTimelineQuestion, chartContext, chatLanguage, childChartRequest, childQuestionScope, childReadingPrompt, cleanAiQuestion, createAstroChatReply, createMeeraFollowups, createMeeraReply, createRishiReply, currentTransitBirth, ensureChatLanguage, forgetAiAccount, forecastAntardashas, forecastTransitDates, initialiseAiChat, isMeeraVoiceAstrology, isTempleVisitQuestion, loadAiHistory, loadAiProfile, meeraConfigured, meeraYearWindow, parentingReadingPrompt, personalRelationshipReply, rahuKetuRequest, saveAiMessage, saveAiProfile, verifiedMeanNodeCycle } from './ai-chat.mjs';
import { prokeralaBirthParams, prokeralaConfigured, prokeralaGet, prokeralaNodeCycle, prokeralaPlanetRows, TransitProviderUnavailable } from './prokerala.mjs';
import { dashaForRahuKetuStart, fallbackNatalRows, fallbackRahuKetuCycle } from './rahu-ketu-calculations.mjs';
import { dashaDate, explainSavedReport, meeraCalendarDay, saveReportChatTurn } from './ai-chat.mjs';
import { personalizedPredictionCopy, predictionDetails, predictionTimings, predictionPanchang, predictionWindow, southIndianDayPeriods, timingsOnLocalDate } from './daily-predictions.mjs';
import { buildChartForecast, checkedForecastSummary, completeAnnualSections, forecastInterpretationPrompt, forecastTransitInput, forecastWindow, numerologySummary } from './chart-forecast.mjs';
import { divineWealthConfigured, downloadDivineWealth, refreshDivineWealth, startDivineWealth } from './wealth-report.mjs';
import { divineMatchingConfigured, matchingPeople } from './divine-matching.mjs';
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
const assetTypes = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp':'image/webp', '.jpg':'image/jpeg', '.png':'image/png', '.mp3':'audio/mpeg', '.wav':'audio/wav', '.svg':'image/svg+xml', '.json':'application/json; charset=utf-8', '.woff2':'font/woff2' };
const templePhotos = new Set(["/temples/tirumala.jpg", "/temples/arunachala.jpg", "/temples/mookambika.jpg", "/temples/rameswaram.jpg", "/temples/guruvayur.jpg", "/temples/kashi.jpg", "/temples/ayodhya.jpg", "/temples/kedarnath.jpg", "/temples/siddhivinayak.jpg", "/temples/vaishnodevi.jpg"]);
const siteFonts = new Set(['DMSans','DMSans-Italic','NotoSansTamil-Regular','NotoSansTamil-Medium','NotoSansTamil-Bold','NotoSansDevanagari','Manjari-Regular','Manjari-Bold','HindGuntur-Medium','HindGuntur-Bold'].map(name=>`/fonts/${name}.woff2`));
const siteArtwork = new Set(['/basic-vedic-chart.svg','/basic-matching-charts.svg','/astrovaish-deepam-logo.webp','/astrovaish-deepam-favicon.png','/astrovaish-apple-touch-icon.png','/astrovaish-checkout-logo.png','/astrovaish-mark.svg','/site-celestial-atlas.webp','/site-sage.webp','/site-rishi-hero.webp','/site-ganesha.webp','/site-shiva.webp','/site-forecasts.webp','/site-tarot.webp','/site-rishi.webp','/site-meera.webp','/site-arjun.webp','/site-lakshmi.webp','/site-ananya.webp']);
const sitePages = new Map([
  ...['/', '/index.html', '/onboarding', '/reports', '/chat', '/predictions', '/profile', '/settings'].map(route => [route, 'index.html']),
  ...['privacy', 'support', 'delete-account', 'about', 'terms', 'refund-policy', 'disclaimer', 'faq', 'payment-status'].map(page => [`/${page}`, `${page}.html`])
]);
const publicReportPreviews = new Set([
  '/report-previews/manifest.json',
  '/report-previews/full-horoscope-en.webp','/report-previews/detailed-kundli-matching-en.webp',
  ...['basic-horoscope','basic-horoscope-matching','full-horoscope','horoscope-2027','detailed-kundli-matching','wealth-finance','marriage-family','doshas-remedies'].flatMap(slug=>
    ['en','ta','hi','ml','te'].flatMap(language=>['pdf','png'].map(extension=>`/report-previews/${slug}-${language}.${extension}`)))
]);
for(const entries of Object.values(JSON.parse(await readFile(path.join(root,'public/responsive/manifest.json'),'utf8'))))for(const image of entries)siteArtwork.add(image.src);
for(const language of ['en','ta','hi','ml','te'])for(const page of [2,3,25])publicReportPreviews.add(`/report-previews/horoscope-2027-${language}-page-${page}.webp`);
for (const asset of ['/site-home-armillary.webp', '/site-perumal-banner.webp', '/site-perumal-portrait.webp', '/site-rishi-avatar.webp',
  '/site-ganesha-colour.webp', '/site-arunachaleswarar.webp', '/site-full-horoscope.webp', '/site-wealth-perumal.webp', '/site-kundli-matching.webp']) {
  siteArtwork.add(asset);
}
const speechAssets = new Map([['/vendor/fvad.js','text/javascript; charset=utf-8'],['/vendor/fvad.wasm','application/wasm'],['/vendor/fvad-LICENSE.txt','text/plain; charset=utf-8']]);
const chartCache = new Map();
const premiumReportCache = new Map();
const kundliSources = new Map();
const providerReportSources = new Map();
const forecastCache = new Map();
const savedForecastCache = new Map();
const wealthReportCache = new Map();
const gowriTimingCache = new Map();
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

function callFirstName(...values) {
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const tokens = value.normalize('NFKC').trim().split(/\s+/).map(token=>token.replace(/[^\p{L}\p{M}'’.-]/gu,''));
    const name = tokens.find(token=>(token.match(/\p{L}/gu)?.length ?? 0) >= 2);
    if (name) return name.slice(0,40);
  }
  return '';
}

async function readJson(req, limit = 16_384) {
  const raw = await readBody(req,limit);
  return JSON.parse(raw.toString('utf8') || '{}');
}

async function readBody(req,limit) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    const buffer = Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes > limit) throw new Error('Request is too large.');
    chunks.push(buffer);
  }
  return Buffer.concat(chunks,bytes);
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
  if (!match || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    const error = new Error('That place could not be found. Add the district, state or country and try again.');
    error.code = 'PLACE_NOT_FOUND';
    throw error;
  }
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

export async function createPremiumReport({ name, gender, birth, language = 'en', chartLayout = 'south' }, fetchImpl = fetch, env = process.env) {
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
    language, place: details.place, chart_style: validatedChartLayout(chartLayout)==='north' ? 'NORTH_INDIAN' : 'SOUTH_INDIAN',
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

async function chatDoshaStatuses(userId,birth,keys,checkedOn) {
  const saved = await loadDoshaScreening(userId,birth).catch(()=>null);
  const results = await Promise.all(keys.map(async key=>{
    const savedStatus = saved?.statuses?.[key];
    if (savedStatus && (key!=='sadeSati' || saved.checkedOn===checkedOn)) return [key,savedStatus];
    const status = await cachedSavedForecast(`chat-dosha|${userId}|${cacheKey(birth)}|${key}|${key==='sadeSati' ? checkedOn : ''}`,async () => {
      if (!process.env.ASTROLOGY_ACCESS_TOKEN && !(process.env.ASTROLOGY_USER_ID && process.env.ASTROLOGY_API_KEY)) throw new Error('Dosha calculation unavailable.');
      const result = await providerCall(doshaCheckEndpoint(key),birth,
        (url,options)=>fetch(url,{...options,signal:AbortSignal.timeout(6000)}));
      const checked = result.ok && doshaCheckStatus(key,result.data,checkedOn);
      if (!checked) throw new Error('Dosha calculation unavailable.');
      return checked;
    }).then(({data})=>data).catch(()=>null);
    return [key,status];
  }));
  return Object.fromEntries(results);
}

function predictionLocation(requested, saved) {
  const birthplaceZone = saved?.timeZone || (/(?:^|,\s*)India$/i.test(saved?.place || '') ? 'Asia/Kolkata' : null);
  const location = requested ?? (birthplaceZone ? {...saved,timeZone:birthplaceZone}
    : {place:'Chennai, India',lat:13.08,lon:80.27,timeZone:'Asia/Kolkata'});
  if (!Number.isFinite(location.lat) || Math.abs(location.lat) > 90 ||
      !Number.isFinite(location.lon) || Math.abs(location.lon) > 180 ||
      (requested && (typeof location.place !== 'string' || !location.place.trim() || location.place.length > 160))) {
    throw new Error('Choose a city from the place suggestions.');
  }
  return location;
}

async function savedNatalChart(userId, birth, {reportSource=false}={}) {
  const result = await cachedSavedForecast(`natal-report-lahiri-v1|${reportSource}|${userId}|${cacheKey(birth)}`, async () => {
    if(reportSource&&prokeralaConfigured()){
      const rows=await reportNatalRows(birth);
      await saveAiProfile(userId,birth,rows);
      return rows;
    }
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

async function rahuKetuCalculations(userId,birth,now,includeBhukti=false) {
  const profileKey=`${userId}|${cacheKey(birth)}`;
  let primaryUnavailable;
  if (process.env.ASTROVAISH_RAHU_KETU_PROVIDER === 'prokerala' && prokeralaConfigured()) {
    try {
      const params=prokeralaBirthParams(birth);
      const {data:natalPlanets}=await cachedSavedForecast(`rahu-primary-natal|${profileKey}`,async ()=>
        prokeralaPlanetRows(await prokeralaGet('astrology/planet-position',params)));
      const [cycle,{data:dasha}]=await Promise.all([
        prokeralaNodeCycle({birth,referenceDate:now}),
        includeBhukti
          ? cachedSavedForecast(`rahu-primary-bhukti|${profileKey}`,()=>prokeralaGet('astrology/dasa-periods',{...params,antardasha:'all'}))
          : cachedSavedForecast(`rahu-primary-dasha|${profileKey}`,()=>prokeralaGet('astrology/dasha-periods',params))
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
      cachedSavedForecast(`rahu-astrologyapi-cycle-v2|${now.toISOString().slice(0,10)}|${birth.tzone}|${cyclePhase}`,()=>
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
    if(!includeBhukti||!dasha?.data?.dasha_periods?.[0]?.antardasha?.length) return {natalPlanets,cycle,dasha};
    const {data:schedule}=await cachedSavedForecast(`rahu-backup-bhukti|${profileKey}|${start}`,async ()=>{
      const {data:major}=await providerCall('major_vdasha',birth);
      if(!Array.isArray(major))throw new Error('Dasha schedule unavailable.');
      const overlapping=major.filter(row=>dashaDate(row.end)>Date.parse(start)&&dashaDate(row.start)<Date.parse(cycle.selected.end));
      const dasha_periods=await Promise.all(overlapping.map(async row=>{
        const result=await providerCall(`sub_vdasha/${row.planet.toLowerCase()}`,birth);
        if(!result.ok||!Array.isArray(result.data))throw new Error('Bhukti schedule unavailable.');
        return {name:row.planet,start:row.start,end:row.end,antardasha:result.data.map(minor=>({...minor,name:minor.planet}))};
      }));
      return {data:{dasha_periods}};
    }).catch(()=>({data:null}));
    return {natalPlanets,cycle,dasha,schedule};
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

function reportFilename(name, title) {
  const subject = [...String(name ?? '').normalize('NFC').toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu,'-').replace(/^[\p{M}-]+|-+$/gu,'')].slice(0,50).join('').replace(/-+$/u,'');
  return `${subject || 'client'}-astrovaish-${safeFilename(title.replaceAll('&',' and '))}.pdf`;
}

function reportDisposition(name, title) {
  const filename = reportFilename(name,title);
  const ascii = reportFilename(safeFilename(String(name ?? '').normalize('NFKD').replace(/\p{M}/gu,'')),title);
  const fallback = `attachment; filename="${ascii}"`;
  return filename === ascii ? fallback : `${fallback}; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

function catalogReportTitle(report) {
  return report === 'vedic-life' ? 'full-astrology-report' : savedReportTitle(report);
}

function savedReportTitle(type) {
  const titles = {'premium-kundli':'Premium Kundli','rahu-ketu':'Rahu–Ketu Report',kundli:'Kundli'};
  return birthReportTypes[type]?.titles?.[0] ?? titles[type] ?? 'Astrology Report';
}

function savedReportSpecialist(type) {
  return ({marriage:'ananya',matching:'ananya','basic-matching':'ananya',wealth:'lakshmi','rahu-ketu':'rishi',[doshaReportType]:'rishi'})[type] ?? 'meera';
}

function reportSummaryMetadata({id,type,language,subjectName,pages,createdAt}) {
  return {id,type,language,subjectName,pages,createdAt,title:savedReportTitle(type),
    specialist:savedReportSpecialist(type),download:`/api/birth-reports/${id}/download`};
}

function reportTextPages(rows) {
  return rows.map((page,index)=>({page:index+1,text:page.map(row=>row.text).join('\n').trim()}))
    .filter(page=>page.text.length>=40);
}

async function reportExcerpts(pdf, question, history) {
  const rows = await readPages(pdf,AbortSignal.timeout(25_000));
  return selectReportExcerpts(reportTextPages(rows),question,history);
}

function selectReportExcerpts(textPages,question,history) {
  const words = text => text.toLowerCase().match(/\p{L}[\p{L}\p{M}\p{N}]{2,}|\p{N}{2,}/gu) ?? [];
  const terms = new Set(words(question+' '+(history.findLast(turn=>turn.role==='user')?.content ?? '')));
  const pages = textPages.map(page=>{
    const tokens=new Set(words(page.text));
    return {...page,relevance:[...terms].filter(term=>tokens.has(term)).length};
  });
  const relevant = [...pages].sort((a,b)=>b.relevance-a.relevance).filter(page=>page.relevance).slice(0,10);
  const step = Math.max(1,Math.floor(pages.length/22));
  const spread = pages.filter((_,index)=>index%step===0 || index===pages.length-1);
  let remaining = 78_000;
  const selected = [];
  for (const page of new Set([...relevant,...spread,...pages])) {
    if (remaining<=0) break;
    const text = page.text.slice(0,Math.min(4300,remaining));
    remaining -= text.length;
    selected.push({page:page.page,text});
  }
  return selected.sort((a,b)=>a.page-b.page);
}

function purgeAccountCaches(userId) {
  for (const cache of [savedForecastCache, forecastCache]) {
    for (const key of cache.keys()) if (key.split('|')[1] === userId) cache.delete(key);
  }
  for (const key of wealthReportCache.keys()) if (JSON.parse(key)[1] === userId) wealthReportCache.delete(key);
  for (const key of providerReportSources.keys()) if (key.startsWith(`${userId}|`)) providerReportSources.delete(key);
  cancelKundliJobs(userId);
  for (const [key, report] of premiumReportCache) if (report.userId === userId) premiumReportCache.delete(key);
}

const reportSources = new Set(['rishi-dev','meera','astro-chat','astrovaish','tarot']);
const reportReasons = new Set(['harmful','harassment','misleading','privacy','other']);
const isJson = req => /^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type'] ?? '');

const catalogReports = {...birthReportTypes,kundli:{titles:['Classic Premium Kundli']}};
const pricedReports = Object.fromEntries(Object.entries(catalogReports).filter(([,report])=>!report.free));
const pricedAstrologerSessions = Object.fromEntries(Object.entries(astrovaishAstrologers).flatMap(([id,{name}]) => [
  [`chat:${id}`,{title:`${name} · Text chat`,unit:'minute'}],
  [`call:${id}`,{title:`${name} · Voice call`,unit:'minute'}]
]));
const pricingItems = {
  ...Object.fromEntries(Object.entries(pricedReports).map(([report,{titles}]) => [report,{title:titles[0],unit:'report'}])),
  ...pricedAstrologerSessions
};
const testPricingItems = Object.fromEntries(Object.entries(birthReportTypes).filter(([,report])=>!report.free).map(([report,{titles}])=>[
  `test:${report}`,{title:titles[0],unit:'test-report'}
]));
const maxPricePaise = 2_147_483_647;
const inr = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'});
const checkoutUnavailable = 'Online purchase is not available for this report yet.';

function itemPrice(item,saved) { return effectivePrice(item,saved); }

async function requiresReportPayment(report) {
  const {regularPaise,offerPaise} = itemPrice(report,await loadPrices(report));
  return (offerPaise ?? regularPaise) > 0;
}

function catalogOffer(report, saved) {
  if (report===annualReport && !annualHoroscopeEnabled()) return {available:false,label:'Temporarily unavailable'};
  const {free,paid,languages:offeredLanguages} = catalogReports[report];
  if ((free || report===doshaReportType) && !reportCalculationsAvailable(report)) {
    return {available:false,label:'Temporarily unavailable'};
  }
  if (free) return {amount:0,currency:'INR',label:'Free',languages:offeredLanguages};
  const translated = ['horoscope-2027','matching','vedic-life','wealth','marriage'].includes(report);
  const supported = translated && !process.env.SARVAM_API_KEY?.trim()
    ? offeredLanguages.filter(language=>language==='en') : offeredLanguages;
  const languages = supported ? {languages:supported} : {};
  const {regularPaise,offerPaise} = itemPrice(report,saved);
  const amount = (offerPaise ?? regularPaise) / 100;
  const payment = paid ? {requiresPayment:true,...(!reportCalculationsAvailable(report) ? {available:false} : {})} : {};
  if (paid && !amount) return {amount:null,currency:'INR',label:'Paid',...languages,...payment};
  return {amount,currency:'INR',label:amount ? inr.format(amount) : 'Free',taxInclusive:true,delivery:{download:true,library:true,email:false,estimateMinutes:[5,15]},bonusMinutes:bundleReports.has(report)?reportBonusMinutes:0,...languages,...payment,
    ...(offerPaise === null || !(process.env.ASTROVAISH_VERIFIED_REPORT_OFFERS ?? '').split(',').some(item=>item.trim()===`${report}:${regularPaise}`)
      ? {} : {originalLabel:inr.format(regularPaise / 100)})};
}

function validatedChartLayout(value) {
  const layout = value == null || value === '' ? 'south' : value;
  if (!vedicChartLayouts.includes(layout)) throw new Error('Choose a North or South Indian chart layout.');
  return layout;
}

function matchingTranslationsNeeded(language) {
  return language!=='en';
}

function reportCalculationsAvailable(report) {
  if (report===annualReport) return annualHoroscopeEnabled();
  if (report===doshaReportType) return divineWealthConfigured();
  if (report==='matching') return divineMatchingConfigured();
  if (report==='basic-horoscope') return prokeralaConfigured() && bhavaHoroscopeConfigured();
  if (report==='basic-matching') return prokeralaConfigured() && Boolean(process.env.ASTROLOGY_ACCESS_TOKEN ||
    (process.env.ASTROLOGY_USER_ID && process.env.ASTROLOGY_API_KEY));
  return prokeralaConfigured() && divineWealthConfigured() && Boolean(process.env.CLAUDE_API_KEY?.trim()||process.env.ANTHROPIC_API_KEY?.trim());
}

function illustratedProfile(input, type) {
  function person(details) {
    if (typeof details?.name !== 'string' || !details.name.trim() || details.name.length > 80 ||
        !['male','female'].includes(details.gender)) throw new Error('Enter the name and gender for each person.');
    return {name:details.name.trim(),gender:details.gender,birth:birthWithLocalTime(details.birth)};
  }
  const profile = person(input);
  profile.chartLayout = validatedChartLayout(input.chartLayout);
  if (type==='matching' || type==='basic-matching') {
    profile.partner = person(input.partner);
    if(profile.gender===profile.partner.gender) throw new Error('Tamil Porutham needs one bride and one groom.');
  }
  return profile;
}

function basicMatch([groom,bride], request) {
  const fields = (person,prefix) => Object.entries(providerBirthFields(person.birth))
    .map(([key,value])=>[prefix+'_'+key,value]);
  const payload = Object.fromEntries([...fields(groom,'m'),...fields(bride,'f')]);
  return forecastProviderCall('match_dashakoot_points',payload,request);
}

async function beginIllustratedReport(owner, report, language, profile, {onSource}={}) {
  const edition = 'illustrated-' + report;
  const upgrade = basicReportUpgrades[report];
  const upgradePrice = upgrade ? itemPrice(upgrade,await loadPrices(upgrade)) : undefined;
  const prior = findKundliJob(owner,language,kundliIdentity(profile,language,edition,upgradePrice));
  if(prior?.edition===edition && prior.status!=='failed')return prior;
  if(!reportCalculationsAvailable(report)) throw new Error('The report service is temporarily unavailable.');
  if(findKundliJob(owner,language)?.status==='running') throw new Error('A report is already being prepared in this language.');
  return startKundliJob(owner,language,profile,{
    edition,
    upgradePrice,
    archive:onSource ? result=>saveProfileReport(owner,{...result,type:report,language}) : undefined,
    generate:async signal=>{
      const matchingSource = report==='matching' ? start=>cachedReportSource(owner,report,profile,start) : undefined;
      const annualSource = report===annualReport ? start=>cachedReportSource(owner,report,profile,start) : undefined;
      const vedicSource=['vedic-life','wealth','marriage'].includes(report)?start=>cachedReportSource(owner,report,profile,start):undefined;
      const result = await createIllustratedReport(report,profile,language,{signal,onSource,matchingSource,annualSource,vedicSource,basicMatch,upgradePrice});
      signal.throwIfAborted();
      if (result.doshaStatuses && onSource) {
        const saved = await loadBirthProfile(owner).catch(()=>null);
        if (saved?.birth && cacheKey(saved.birth)===cacheKey(profile.birth)) {
          await saveDoshaScreening(owner,profile.birth,result.doshaStatuses,meeraCalendarDay(new Date())).catch(()=>{});
        }
      }
      return result;
    }
  });
}

function cachedReportSource(owner, report, profile, start) {
  const [person,partner] = report==='matching' ? matchingPeople(profile) : [profile];
  const identity = kundliIdentity({name:person.name,gender:person.gender,birth:person.birth,
    ...(partner ? {partner:{name:partner.name,gender:partner.gender,birth:partner.birth}} : {})},'en');
  const key = `${owner}|${report}|${identity}`;
  const prior = providerReportSources.get(key);
  if (prior) return prior;
  const operation = start().catch(error=>{
    if (providerReportSources.get(key)===operation) providerReportSources.delete(key);
    throw error;
  });
  providerReportSources.set(key,operation);
  const expiry = setTimeout(()=>{
    if (providerReportSources.get(key)===operation) providerReportSources.delete(key);
  }, 60*60_000);
  expiry.unref();
  return operation;
}

function sendIllustratedJob(res, job, download=false) {
  if (!job?.edition?.startsWith('illustrated-') || (download && job.status!=='ready')) {
    return send(res,404,{error:'Report unavailable. Start a new report.'});
  }
  if (!download) return send(res,200,{id:job.id,status:job.status,error:job.error,pages:job.pages});
  const report=job.edition.slice('illustrated-'.length);
  res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':job.pdf.length,'Cache-Control':'no-store',
    'Content-Disposition':reportDisposition(job.subjectName,catalogReportTitle(report))});
  return res.end(job.pdf);
}

const reportFulfillments = new Map();

function preparePurchasedReport(purchase) {
  if (!purchase?.paymentId || purchase.refunded || purchase.fulfilledAt ||
      reportFulfillments.has(purchase.id) || reportFulfillments.size>=3) return;
  const operation = (async()=>{
    const profile = await reportPurchases.claimFulfillment(purchase.id);
    if (!profile) return;
    try {
      const extended = purchase.language!=='en';
      const signal = AbortSignal.timeout((extended ? 25 : 12)*60_000);
      const matchingSource = purchase.report==='matching'
        ? start=>reportPurchases.source(purchase.id,start) : undefined;
      const annualSource = purchase.report===annualReport ? start=>reportPurchases.source(purchase.id,start) : undefined;
      const onSource = url=>rememberProcessorReference(purchase.userId,'divineapi-pdf',url);
      const canonicalReading=reportEditions[purchase.report]?{
        load:()=>reportPurchases.loadCanonical(purchase.id),save:value=>reportPurchases.saveCanonical(purchase.id,value)
      }:undefined;
      const vedicSource=['vedic-life','wealth','marriage'].includes(purchase.report)?start=>reportPurchases.source(purchase.id,start):undefined;
      const result = await createIllustratedReport(purchase.report,profile,purchase.language,{signal,matchingSource,annualSource,vedicSource,onSource,canonicalReading});
      signal.throwIfAborted();
      await reportPurchases.finishFulfillment(purchase.id,{...result,subjectName:profile.name},saveProfileReport);
    } catch (error) {
      console.error('Paid report generation failed:',purchase.id,error.name);
      await reportPurchases.finishFulfillment(purchase.id,null);
    }
  })().catch(error=>console.error('Paid report queue failed:',purchase.id,error.name))
    .finally(()=>reportFulfillments.delete(purchase.id));
  reportFulfillments.set(purchase.id,operation);
}

const reportPurchasePath = id=>'/api/birth-reports/purchases/'+id;

function sendReportPurchase(res,purchase,live) {
  const headers = {'Cache-Control':'no-store'};
  if (purchase.refunded) return send(res,409,{error:live ? 'This payment was refunded.' : 'This test payment was refunded.'},headers);
  if (purchase.paymentId) {
    if (!live) return send(res,200,{status:'ready',download:reportPurchasePath(purchase.id)+'/download'},headers);
    if (purchase.fulfilledAt) return send(res,200,{status:'ready',id:purchase.id},headers);
    preparePurchasedReport(purchase);
    return send(res,202,{status:'report_pending',purchaseId:purchase.id},headers);
  }
  if (!purchase.orderId || purchase.paymentPending) return send(res,202,{status:'payment_pending',purchaseId:purchase.id},headers);
  return send(res,200,{status:'checkout',purchaseId:purchase.id,keyId:purchase.keyId,orderId:purchase.orderId,
    amount:purchase.amount,currency:'INR',title:birthReportTypes[purchase.report].titles[0],testMode:!live},headers);
}

async function serveRazorpayWebhook(req,res,config,live) {
  if (!config?.webhookSecret) return send(res,404,{error:'Not found.'});
  let event;
  try {
    const body = await readBody(req,128_000);
    if (!validRazorpaySignature(config.webhookSecret,body,req.headers?.['x-razorpay-signature'])) {
      return send(res,401,{error:'Invalid webhook signature.'});
    }
    event = JSON.parse(body);
  } catch {
    return send(res,400,{error:'Invalid webhook payload.'});
  }
  if (['payment.captured','order.paid','refund.processed'].includes(event?.event)) {
    let payment = event?.payload?.payment?.entity;
    if (event.event==='refund.processed') {
      const paymentId = event?.payload?.refund?.entity?.payment_id ?? payment?.id;
      if (/^pay_[a-z0-9]{1,64}$/i.test(paymentId ?? '')) payment = await fetchCheckoutPayment(config,paymentId);
    }
    if (payment?.order_id) {
      const prior = await reportPurchases.forOrder(payment.order_id,config.keyId);
      if (prior) {
        const purchase = await applyReportPayment(prior,payment);
        if (live) preparePurchasedReport(purchase);
      } else if (live && usingPersistentAccounts()) {
        const topup = await walletStore.topupForOrder(payment.order_id,config.keyId);
        if (topup) await applyWalletPayment(walletStore,topup,payment);
      }
    }
  }
  return send(res,200,{received:true});
}

const adminReportReviews=new Map();
const adminReportReviewPath='/admin/kundli/report-review';
const adminReportPdfLimit=12*1024*1024;

async function serveAdminReportReview(req,res,id,headers) {
  if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin') {
    return send(res,403,{error:'Open the Astrovaish admin page to review a report.'},headers);
  }
  if (!id && req.method==='POST') {
    if (!/^application\/pdf(?:\s*;|$)/i.test(req.headers['content-type']??'')) {
      return send(res,415,{error:'Choose a PDF report.'},headers);
    }
    if (Number(req.headers['content-length'])>adminReportPdfLimit) {
      return send(res,413,{error:'Choose a PDF up to 12 MB.'},headers);
    }
    let pdf;
    try { pdf=await readBody(req,adminReportPdfLimit); }
    catch { return send(res,413,{error:'Choose a PDF up to 12 MB.'},headers); }
    if (pdf.subarray(0,5).toString()!=='%PDF-') {
      return send(res,422,{error:'Choose a valid PDF report.'},headers);
    }
    let rows;
    try { rows=await readPages(pdf,AbortSignal.timeout(25_000),{maxPages:160}); }
    catch(error) {
      const message=error instanceof RangeError && error.message==='Use a PDF with 160 pages or fewer.'
        ? error.message:'This PDF could not be read. Try a text-based, unlocked PDF.';
      return send(res,422,{error:message},headers);
    }
    const pages=reportTextPages(rows).map(({page,text})=>({page,text:text.slice(0,6500)}));
    if (!pages.length) return send(res,422,{error:'This PDF has no readable text. Upload a text-based PDF.'},headers);
    if (adminReportReviews.size>=6) {
      const oldest=adminReportReviews.keys().next().value;
      clearTimeout(adminReportReviews.get(oldest).expiry);
      adminReportReviews.delete(oldest);
    }
    const reviewId=randomUUID();
    const expiry=setTimeout(()=>adminReportReviews.delete(reviewId),30*60_000);
    expiry.unref();
    adminReportReviews.set(reviewId,{pages,history:[],busy:false,expiry});
    return send(res,201,{id:reviewId,pages:rows.length},headers);
  }

  const review=adminReportReviews.get(id);
  if (!review) return send(res,404,{error:'This review has expired. Upload the PDF again.'},headers);
  if (req.method==='DELETE') {
    clearTimeout(review.expiry);
    adminReportReviews.delete(id);
    return send(res,200,{closed:true},headers);
  }
  if (req.method!=='POST' || !isJson(req)) {
    return send(res,415,{error:'Send a question as JSON.'},headers);
  }
  let question,language;
  try {
    const input=await readJson(req,4096);
    question=cleanAiQuestion(input.question);
    language=chatLanguage(input.language,question,true);
  } catch {
    return send(res,400,{error:'Enter a question of 3 to 600 characters and choose a reply language.'},headers);
  }
  if (!meeraConfigured()) return send(res,503,{error:'Meera is temporarily unavailable.'},headers);
  if (review.busy) return send(res,409,{error:'Wait for Meera’s current reply.'},headers);
  review.busy=true;
  try {
    const pages=selectReportExcerpts(review.pages,question,review.history);
    const reply=await explainSavedReport({question,language,specialist:'meera',title:'uploaded astrology',pages,history:review.history});
    review.history=[...review.history,{role:'user',content:question},{role:'assistant',content:reply}].slice(-8);
    return send(res,200,{reply},headers);
  } catch {
    return send(res,503,{error:'Meera could not review this report. Try again.'},headers);
  } finally {
    review.busy=false;
  }
}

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

  const assets = {
    '/admin/kundli':'admin-kundli.html','/admin/kundli.js':'admin-kundli.js','/admin/kundli.css':'admin-kundli.css',
    '/admin/report-pricing':'admin-report-pricing.html','/admin/report-pricing.js':'admin-report-pricing.js'
  };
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

  if (pathname === '/admin/report-pricing/catalog' && req.method === 'GET') {
    const saved = await loadPrices();
    return send(res,200,{items:Object.entries({...pricingItems,...testPricingItems}).map(([item,{title,unit}]) => ({
      item,title,unit,...itemPrice(item,saved[item])
    }))},headers);
  }
  if (pathname === '/admin/report-pricing/catalog' && req.method === 'PUT') {
    if (!isJson(req)) return send(res,415,{error:'Submit prices as JSON.'},headers);
    if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') {
      return send(res,403,{error:'Open the Astrovaish admin page to save prices.'},headers);
    }
    const {item,regularPaise,offerPaise} = await readJson(req,1024) ?? {};
    if (typeof item !== 'string' || (!Object.hasOwn(pricingItems,item) && !Object.hasOwn(testPricingItems,item))) {
      return send(res,400,{error:'Choose a report or an astrologer service.'},headers);
    }
    if (!Number.isInteger(regularPaise) || regularPaise < 0 || regularPaise > maxPricePaise) {
      return send(res,400,{error:'Enter a valid regular price in rupees and paise.'},headers);
    }
    if (offerPaise !== null && (!Number.isInteger(offerPaise) || offerPaise < 0 || offerPaise >= regularPaise)) {
      return send(res,400,{error:'The offer price must be lower than the regular price.'},headers);
    }
    if (pricedReports[item]?.paid && (offerPaise ?? regularPaise) === 0) {
      return send(res,400,{error:'Set a price above zero for the detailed report.'},headers);
    }
    await savePrice(item,{regularPaise,offerPaise});
    return send(res,200,{item,regularPaise,offerPaise},headers);
  }

  const review=pathname.match(/^\/admin\/kundli\/report-review\/([a-f0-9-]{36})$/);
  if (pathname===adminReportReviewPath || review) return serveAdminReportReview(req,res,review?.[1],headers);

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
    const {name,gender,language,birth:details,partner,chartLayout,report='kundli'} = (await readJson(req,4096)) ?? {};
    if (typeof name !== 'string' || !name.trim() || name.length > 80 || !['male','female'].includes(gender)) {
      return send(res,400,{error:'Enter the person’s name and gender.'});
    }
    if (report==='kundli' && !['en','ta','hi'].includes(language)) {
      return send(res,400,{error:'Select English, Tamil or Hindi.'});
    }
    if (Object.hasOwn(birthReportTypes,report)) {
      if (!supportsBirthReportLanguage(report,language)) return send(res,400,{error:'Choose a report and a supported language.'});
      if (report===annualReport && !annualHoroscopeEnabled()) return send(res,503,{error:annualUnavailable});
      if (['horoscope-2027','matching','vedic-life','wealth','marriage'].includes(report) && language!=='en' && !process.env.SARVAM_API_KEY?.trim()) {
        return send(res,503,{error:'Report translation is temporarily unavailable.'});
      }
      if (!reportCalculationsAvailable(report)) {
        const error = report==='matching'
          ? 'Kundli Matching needs the configured DivineAPI PDF Reports credentials and billing contact number.'
          : 'The report service is temporarily unavailable.';
        return send(res,503,{error});
      }
      const profile = illustratedProfile({name,gender,birth:details,partner,chartLayout},report);
      const job = await beginIllustratedReport(owner,report,language,profile);
      return send(res,job.status==='ready'?200:202,{id:job.id,status:job.status,pages:job.pages});
    }
    if (report!=='kundli') return send(res,400,{error:'Select a report type.'});
    const prokerala = language === 'ta';
    if (prokerala && !prokeralaConfigured())
      return send(res,503,{error:'Tamil Kundli generation is temporarily unavailable.'});
    const profile = {name:name.trim(),gender,birth:birthWithLocalTime(details),chartLayout:validatedChartLayout(chartLayout)};
    const edition = prokerala ? 'prokerala-premium' : undefined;
    const prior = findKundliJob(owner,language,kundliIdentity(profile,language,edition));
    if (prior && prior.status !== 'failed') {
      return send(res,prior.status === 'ready' ? 200 : 202,{id:prior.id,status:prior.status,pages:prior.pages});
    }
    const job = startKundliJob(owner,language,profile,prokerala?{
      edition,
      generate:signal=>createProkeralaTamilKundli(profile,{
        signal,numerology:(payload,request)=>forecastProviderCall('numero_table',payload,request)
      })
    }:{
      provider:providerCall,
      source:async signal => (await downloadPremiumSource(profile,language === 'hi' ? 'hi' : 'en',signal)).pdf
    });
    return send(res,202,{id:job.id,status:job.status});
  }

  const route = pathname.match(/^\/admin\/kundli\/jobs\/([a-f0-9-]{36})(\/download)?$/);
  if (req.method === 'GET' && route) {
    const [,id,download] = route;
    const job = byKundliJobId(owner,id);
    if(job?.edition?.startsWith('illustrated-')) return sendIllustratedJob(res,job,download);
    if (!job || (download && job.status !== 'ready')) return send(res,404,{error:'Report unavailable. Generate a new Kundli.'});
    if (!download) return send(res,200,{status:job.status,pages:job.pages,error:job.error});
    res.writeHead(200,{
      ...headers, 'Content-Type':'application/pdf','Content-Length':job.pdf.length,'Cache-Control':'no-store',
      'Content-Disposition':reportDisposition(job.subjectName,job.edition==='divine-vedic-life'?'full-astrology-report':
        `test-kundli-${job.language}${job.edition==='prokerala-premium'?'-prokerala-premium':job.chapterOnly?'-chapter-1':''}`)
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

async function streamMantra(req, res, pathname) {
  const file = path.join(root,'public',pathname.slice(1));
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return send(res,404,{error:'Not found.'});
  const {size} = info;
  const headers = {
    'Content-Type':'audio/mpeg',
    'Accept-Ranges':'bytes',
    'Cache-Control':'public, max-age=86400'
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  let start = 0;
  let end = size - 1;
  if (range && (range[1] || range[2])) {
    start = range[1] ? Number(range[1]) : Math.max(0,size-Number(range[2]));
    if (range[1] && range[2]) end = Math.min(end,Number(range[2]));
    if (start >= size || start > end) {
      res.writeHead(416,{...headers,'Content-Range':`bytes */${size}`});
      return res.end();
    }
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  res.writeHead(headers['Content-Range'] ? 206 : 200,{...headers,'Content-Length':end-start+1});
  if (req.method === 'HEAD') return res.end();
  await pipeline(createReadStream(file,{start,end}),res).catch(() => res.destroy());
}

export function createServer({liveConfig=()=>usingPersistentAccounts() ? razorpayLiveConfig() : null}={}) {
  const tarotRequests = new Map();
  const replyReportRequests = new Map();
  const reportSummaries = new Map();
  const guestTimingRequests = new Map();
  const rateGate=createRateGate();
  let guestTimingActive = 0;
  let activeTarotReplies = 0;
  return http.createServer(async (req, res) => {
    const requestUrl = new URL(req.url, 'http://localhost');
    const pathname = requestUrl.pathname;
    res.setHeader?.('X-Content-Type-Options','nosniff');
    res.setHeader?.('Referrer-Policy','strict-origin-when-cross-origin');
    res.setHeader?.('Permissions-Policy','camera=(), geolocation=(self), microphone=(self)');
    if(req.method==='GET'&&pathname==='/healthz'){const healthy=await accountStorageHealthy();return send(res,healthy?200:503,{status:healthy?'ok':'unavailable'},{'Cache-Control':'no-store'});}
    if(req.method==='GET'&&pathname==='/robots.txt'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nDisallow: /profile\nDisallow: /settings\nDisallow: /payment-status\nSitemap: https://astrovaish.com/sitemap.xml\n');}
    if(req.method==='GET'&&pathname==='/sitemap.xml'){res.writeHead(200,{'Content-Type':'application/xml; charset=utf-8'});return res.end(sitemap());}
    if(req.method==='POST'&&pathname==='/api/events'){
      if(!isJson(req)||req.headers['sec-fetch-site']==='cross-site')return send(res,400,{error:'Invalid event.'});
      if(!rateGate('event:'+ (req.socket?.remoteAddress??'local'),{limit:240}))return send(res,429,{error:'Please try later.'},{'Retry-After':'60'});
      try{const event=cleanFunnelEvent(await readJson(req,2048));if(!event)return send(res,400,{error:'Invalid event.'});if(req.headers.dnt!=='1')logFunnel(event);return send(res,202,{accepted:true});}catch{return send(res,400,{error:'Invalid event.'});}
    }
    if(req.method==='POST'&&pathname.startsWith('/api/auth/')&&!rateGate('auth:'+ (req.socket?.remoteAddress??'local'),{limit:30,windowMs:900000}))return send(res,429,{error:'Too many verification attempts. Please wait before trying again.'},{'Retry-After':'900'});
    if (pathname === '/admin/kundli' || pathname.startsWith('/admin/kundli/') ||
        pathname === '/admin/kundli.js' || pathname === '/admin/kundli.css' ||
        pathname === '/admin/report-pricing' || pathname === '/admin/report-pricing.js' ||
        pathname === '/admin/report-pricing/catalog') {
      try { return await serveAdminKundli(req,res,requestUrl); }
      catch (error) {
        if (pathname.startsWith('/admin/report-pricing')) return send(res,error instanceof SyntaxError ? 400 : 503,
          {error:error instanceof SyntaxError ? 'Invalid pricing request.' : 'Pricing is temporarily unavailable. Try again.'});
        return send(res,400,{error:error instanceof SyntaxError ? 'Invalid Kundli request.' : error.message});
      }
    }
    if (req.method==='POST' && ['/api/razorpay/test-webhook','/api/razorpay/webhook'].includes(pathname)) {
      const live = pathname==='/api/razorpay/webhook';
      try { return await serveRazorpayWebhook(req,res,live ? liveConfig() : razorpayTestConfig(),live); }
      catch { return send(res,503,{error:'Payment processing is temporarily unavailable.'}); }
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
        const userAgent = req.headers['user-agent'] ?? '';
        const user = await verifyOtp(await readJson(req),process.env,fetch,{
          existingEmailOnly:/\b(?:AstrovaishAndroid\/[5-9]\d*|AstrovaishIOS\/\d+)\b/.test(userAgent)
        });
        const preferences = await loadPreferences(user.id);
        const session = await createSession(user.id);
        return send(res, 200, { user, preferences }, { 'Set-Cookie':sessionCookie(session.token, session.expiresAt, Boolean(process.env.RAILWAY_ENVIRONMENT)) });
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
      const preferences = await loadPreferences(id).catch(()=>null);
      return send(res, 200, { user:{ id, name, email, phone }, ...(preferences ? {preferences} : {}) });
    }
    const protectedApi = ['/api/birth-reports','/api/kundli-edition','/api/premium-report','/api/rahu-ketu-report','/api/wealth-report','/api/forecast','/api/predictions','/api/ai-chat','/api/birth-profile','/api/account','/api/wallet','/api/family-charts'].some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`));
    const guestTimingsRoute = req.method === 'POST' && pathname === '/api/predictions/timings';
    const currentUser = protectedApi ? await userFromRequest(req) : null;
    if (protectedApi && !currentUser && !guestTimingsRoute) return send(res, 401, { error:'Sign in to use Astrovaish reports and forecasts.' });
    if(pathname==='/api/family-charts'||pathname.startsWith('/api/family-charts/')){
      const headers={'Cache-Control':'no-store'};
      try{
        if(pathname==='/api/family-charts'&&req.method==='GET')return send(res,200,{profiles:await familyCharts.list(currentUser.id)},headers);
        if(pathname==='/api/family-charts'&&req.method==='POST'){
          if(!isJson(req)||req.headers['sec-fetch-site']==='cross-site')return send(res,403,{error:'Open Astrovaish to save a birth profile.'},headers);
          const input=await readJson(req,4096);if(input?.hasPermission!==true)return send(res,400,{error:'Confirm you have permission to save these birth details.'},headers);
          const profile=illustratedProfile(input,'basic-horoscope');delete profile.partner;
          return send(res,201,{profile:await familyCharts.save(currentUser.id,profile)},headers);
        }
        const match=pathname.match(/^\/api\/family-charts\/([a-f0-9-]{36})$/i);
        if(match&&req.method==='DELETE'&&req.headers['sec-fetch-site']!=='cross-site')return send(res,await familyCharts.remove(currentUser.id,match[1])?200:404,{deleted:true},headers);
        return send(res,404,{error:'Saved birth profile unavailable.'},headers);
      }catch(error){return send(res,400,{error:error instanceof SyntaxError?'Invalid birth profile.':error.message},headers);}
    }
    const walletAvailable = () => walletActive(process.env) && usingPersistentAccounts();
    const walletEnabled = () => walletAvailable() &&
      !/\bAstrovaish(?:Android|IOS)\//i.test(req.headers['user-agent'] ?? '');
    const walletCallsActive = () => process.env.ASTROVAISH_WALLET_CALLS_ENABLED==='true';
    const topupReceipt=pathname.match(/^\/api\/wallet\/topups\/([a-f0-9-]{36})\/receipt$/i);
    if(topupReceipt&&req.method==='GET'){
      if(!walletEnabled())return send(res,404,{error:'Receipt unavailable.'});
      const topup=await walletStore.findTopup(topupReceipt[1],currentUser.id);
      if(!topup?.paymentId||topup.refunded>=topup.amount)return send(res,404,{error:'Receipt unavailable.'});
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex,nofollow'});return res.end(purchaseReceipt({...topup,title:'Wallet top-up'}));
    }
    if (pathname==='/api/wallet' || pathname.startsWith('/api/wallet/')) {
      if (!walletEnabled()) return send(res,404,{error:'Website wallet unavailable.'});
      try {
        const result = await walletRequest({req,path:pathname,user:currentUser,config:liveConfig(),store:walletStore,
          readJson,searchParams:requestUrl.searchParams,pricesFor:loadPrices,isAstrologer:isAstrovaishAstrologer,
          canStart:(kind,specialist)=>meeraConfigured() &&
            (kind==='chat' || (walletCallsActive() && astrologerVoiceAvailable(currentUser.id,specialist)))});
        return send(res,result.status,result.body,{'Cache-Control':'no-store'});
      } catch (error) {
        console.error('Wallet request failed:',error.code ?? error.name);
        return send(res,error instanceof SyntaxError ? 400 : 503,{error:'The wallet request could not be completed. Try again.'});
      }
    }
    async function authorizeWalletUse(specialist,kind) {
      if (!walletEnabled() || (kind==='call' && !walletCallsActive())) return true;
      const id = req.headers['x-astrovaish-session'];
      if (!walletId(id)) {
        send(res,402,{error:'Confirm the wallet rate to start a session.'});
        return false;
      }
      try {
        const metered = await walletStore.meter({userId:currentUser.id,id,specialist,kind,renew:true});
        if (metered.status==='active') return true;
        const result = walletSessionResponse(metered);
        send(res,result.status,result.body,{'Cache-Control':'no-store'});
      } catch {
        send(res,503,{error:'Could not verify your wallet session. Try again.'});
      }
      return false;
    }

    if (req.method === 'PUT' && pathname === '/api/account/onboarding') {
      if (!currentUser.phone) return send(res,403,{error:'Verify your mobile number to set up your account.'});
      if (!isJson(req)) return send(res,415,{error:'Submit the setup form again.'});
      try {
        const {name,gender,birth:details,chartLayout,language} = await readJson(req,4096) ?? {};
        if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80 || !['male','female'].includes(gender)) {
          return send(res,400,{error:'Enter your name and select a gender.'});
        }
        if (!vedicChartLayouts.includes(chartLayout) || !appDisplayLanguages.includes(language)) {
          return send(res,400,{error:'Choose a chart style and display language.'});
        }
        const birth = {...birthWithLocalTime(details),timeZone:details.timeZone};
        const preferences = {chartLayout,language};
        await saveOnboarding(currentUser.id,{name:name.trim(),gender,birth},preferences);
        return send(res,200,{preferences});
      } catch (error) {
        return send(res,400,{error:error instanceof SyntaxError ? 'Invalid setup details.' : error.message});
      }
    }
    if (req.method === 'PUT' && pathname === '/api/account/preferences') {
      try {
        const {chartLayout,language} = await readJson(req,1024);
        if (!vedicChartLayouts.includes(chartLayout) || !appDisplayLanguages.includes(language)) {
          return send(res,400,{error:'Choose a chart style and display language.'});
        }
        return send(res,200,{preferences:await savePreferences(currentUser.id,{chartLayout,language})});
      } catch {
        return send(res,503,{error:'Your preferences could not be saved. Try again.'});
      }
    }
    if (req.method === 'GET' && pathname === '/api/account/preferences') {
      return send(res,200,{preferences:await loadPreferences(currentUser.id)});
    }
    if (req.method === 'POST' && pathname === '/api/account/contact-code') {
      if (!isJson(req)) return send(res,415,{error:'Send the verification request as JSON.'});
      try {
        const {challengeId,destination} = await requestContactChangeCode(currentUser, await readJson(req,1024) ?? {});
        return send(res,200,{challengeId,destination});
      } catch (error) {
        return send(res,400,{error:error instanceof SyntaxError ? 'Invalid verification request.' : error.message});
      }
    }
    if (req.method === 'PUT' && pathname === '/api/account/contact') {
      if (!isJson(req)) return send(res,415,{error:'Send the verification request as JSON.'});
      try {
        const user = await verifyContactChange(currentUser, await readJson(req,1024) ?? {});
        return send(res,200,{user});
      } catch (error) {
        return send(res,400,{error:error instanceof SyntaxError ? 'Invalid verification request.' : error.message});
      }
    }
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
        const birth=payload.birth?.timeZone
          ? {...birthWithLocalTime(payload.birth),timeZone:payload.birth.timeZone}
          : validateBirth(payload.birth);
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
    if (pathname === '/api/ai-chat/voice' || pathname.startsWith('/api/ai-chat/voice/')) {
      const specialist = requestUrl.searchParams.get('specialist') ?? 'meera';
      if (!isAstrovaishAstrologer(specialist)) return send(res,400,{error:'Choose an astrologer.'});
      const {name} = astrovaishAstrologers[specialist];
      const enabled = astrologerVoiceAvailable(currentUser.id,specialist) && meeraConfigured();
      const unavailable = {error:`${name}’s voice is temporarily unavailable. You can continue in text.`};
      if (req.method === 'GET' && pathname === '/api/ai-chat/voice') return send(res,200,{enabled});
      const sendAudio = (audio, cache = 'no-store') => {
        res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':audio.length,'Cache-Control':cache});
        return res.end(audio);
      };
      if (req.method === 'GET' && ['/api/ai-chat/voice/greeting','/api/ai-chat/voice/checking','/api/ai-chat/voice/hold'].includes(pathname)) {
        if (!enabled) return send(res,503,unavailable);
        const requestedLanguage = requestUrl.searchParams.get('language');
        const language = Object.hasOwn(meeraVoiceLanguages,requestedLanguage) ? requestedLanguage : 'ta';
        const line = pathname.split('/').at(-1);
        try {
          const reportId = requestUrl.searchParams.get('report');
          const inReport = reportId !== null && line !== 'hold';
          if (inReport) {
            const report = /^[a-f0-9-]{36}$/i.test(reportId) && await loadProfileReport(currentUser.id,reportId);
            if (!report || savedReportSpecialist(report.type)!==specialist) return send(res,404,{error:'Saved report unavailable.'});
          }
          const profile = line === 'greeting' ? await loadBirthProfile(currentUser.id).catch(()=>null) : null;
          const callerName = line === 'greeting' ? callFirstName(profile?.name,currentUser.name) : '';
          if (!inReport && specialist === 'meera' && ['en','ta'].includes(language) && line !== 'hold' && !callerName) {
            const audio = await readFile(path.join(root,'public','audio',`meera-${line}-${language}.mp3`));
            return sendAudio(audio,'private, max-age=3600');
          }
          const tamilName = {meera:'மீரா',arjun:'அர்ஜுன்',lakshmi:'லட்சுமி',ananya:'மோனிகா',rishi:'ரிஷி'}[specialist];
          const hindiName = {meera:'मीरा',arjun:'अर्जुन',lakshmi:'लक्ष्मी',ananya:'मोनिका',rishi:'ऋषि'}[specialist];
          const malayalamName = {meera:'മീര',arjun:'അർജുൻ',lakshmi:'ലക്ഷ്മി',ananya:'മോണിക്ക',rishi:'ഋഷി'}[specialist];
          const teluguName = {meera:'మీరా',arjun:'అర్జున్',lakshmi:'లక్ష్మి',ananya:'మోనిక',rishi:'ఋషి'}[specialist];
          const hold = {en:'One moment, please.',ta:'ஒரு நொடி, சொல்லறேன்.',hi:'बस एक पल।',ml:'ഒരു നിമിഷം, പറയാം.',te:'ఒక్క క్షణం, చెబుతాను.'};
          const chartLines = {
            en:{checking:'Give me a moment to check your birth chart.',greeting:`Hello${callerName ? `, ${callerName}` : ''}. I’m ${name}. What would you like to explore in your birth chart?`},
            ta:{checking:'ஒரு நிமிஷம், உங்க ஜாதகத்தைப் பாத்துட்டு சொல்றேன்.',greeting:specialist === 'meera'
              ? `ஹாய்${callerName ? ` ${callerName}` : ''}! நான் மீரா, Astrovaish-ல உங்க AI astrologer. எப்படி இருக்கீங்க? இன்னைக்கு எதைப் பத்தி பேசலாம்?`
              : `வணக்கம்${callerName ? ` ${callerName}` : ''}, நான் ${tamilName}. உங்க ஜாதகத்தைப் பற்றி என்ன தெரிஞ்சுக்கணும்?`},
            hi:{checking:'एक पल रुकिए, ज़रा आपकी कुंडली देख लूँ।',greeting:`नमस्ते${callerName ? ` ${callerName}` : ''}, मैं ${hindiName} हूँ। आप अपनी कुंडली के बारे में क्या जानना चाहेंगे?`},
            ml:{checking:'ഒരു നിമിഷം, നിങ്ങളുടെ ജാതകം നോക്കി പറയാം.',greeting:`നമസ്കാരം${callerName ? ` ${callerName}` : ''}, ഞാൻ ${malayalamName}. നിങ്ങളുടെ ജാതകത്തെക്കുറിച്ച് എന്താണ് അറിയേണ്ടത്?`},
            te:{checking:'ఒక్క క్షణం, మీ జాతకం చూసి చెబుతాను.',greeting:`నమస్కారం${callerName ? ` ${callerName}` : ''}, నేను ${teluguName}. మీ జాతకం గురించి ఏం తెలుసుకోవాలనుకుంటున్నారు?`}
          };
          const reportLines = {
            en:{checking:'Give me a moment to look at the report.',greeting:`Hi${callerName ? ` ${callerName}` : ''}, I’m ${name}. I have the report open. What would you like to talk about?`},
            ta:{checking:'ஒரு நிமிஷம், அறிக்கையைப் பாத்துட்டு சொல்றேன்.',greeting:`ஹாய்${callerName ? ` ${callerName}` : ''}! நான் ${tamilName}. அறிக்கை என் முன்னாடி இருக்கு. எதைப் பத்தி பேசலாம்?`},
            hi:{checking:'एक पल दीजिए, मैं रिपोर्ट देख लूँ।',greeting:`नमस्ते, मैं ${hindiName} हूँ। रिपोर्ट मेरे सामने है। आप इसके बारे में क्या जानना चाहेंगे?`},
            ml:{checking:'ഒരു നിമിഷം, റിപ്പോർട്ട് നോക്കട്ടെ.',greeting:`നമസ്കാരം, ഞാൻ ${malayalamName}. റിപ്പോർട്ട് എന്റെ മുന്നിലുണ്ട്. അതിനെക്കുറിച്ച് എന്താണ് അറിയേണ്ടത്?`},
            te:{checking:'ఒక్క క్షణం, రిపోర్టు చూసి చెబుతాను.',greeting:`నమస్కారం, నేను ${teluguName}. రిపోర్టు నా ముందే ఉంది. దాని గురించి ఏం తెలుసుకోవాలనుకుంటున్నారు?`}
          };
          const text = (inReport ? reportLines : chartLines)[language][line] ?? hold[language];
          const {data:audio} = await cachedSavedForecast(`astrologer-opening-v3|${specialist}|${language}|${astrologerVoiceKey(specialist,language)}|${line}|${callerName}${specialist === 'ananya' && line === 'greeting' ? '|Monica' : ''}${inReport ? '|report' : ''}`,
            () => speakAstrologerReply(text,specialist,process.env,fetch,language));
          return sendAudio(audio,callerName ? 'no-store' : 'private, max-age=3600');
        } catch {
          return send(res,503,unavailable);
        }
      }
      if (req.method === 'POST' && pathname === '/api/ai-chat/voice/transcribe') {
        if (!enabled) return send(res,503,unavailable);
        if (!await authorizeWalletUse(specialist,'call')) return;
        try {
          return send(res,200,{question:cleanAiQuestion(await transcribeMeeraAudio(req),2)});
        } catch (error) {
          return send(res,400,{error:error instanceof TypeError ? 'Couldn’t process the recording. Please try again.' : error.message});
        }
      }
      if (req.method === 'POST' && pathname === '/api/ai-chat/voice/reply') {
        if (!enabled) return send(res,503,unavailable);
        if (!isJson(req)) return send(res,415,{error:'Send the reply request as JSON.'});
        if (!await authorizeWalletUse(specialist,'call')) return;
        try {
          const {question,reply,language,reportId} = await readJson(req,16_384);
          const voiceLanguage = Object.hasOwn(meeraVoiceLanguages,language) ? language : 'ta';
          if (reportId != null) {
            const report = typeof reportId==='string' && /^[a-f0-9-]{36}$/i.test(reportId) &&
              await loadProfileReport(currentUser.id,reportId);
            if (!report || savedReportSpecialist(report.type)!==specialist) return send(res,404,{error:'Saved report unavailable.'});
          }
          const [previous,last] = await loadAiHistory(currentUser.id,2,specialist,{raw:true,reportId});
          if (last?.role !== 'assistant' || previous?.role !== 'user' || last.content !== reply || previous.content !== question) {
            return send(res,409,{error:'Only the latest reply from this astrologer can be played.'});
          }
          const {data:audio} = await cachedSavedForecast(`astrologer-voice|${specialist}|${currentUser.id}|${JSON.stringify([voiceLanguage,astrologerVoiceKey(specialist,voiceLanguage),question,reply,...(reportId ? [reportId] : [])])}`,
            () => speakAstrologerReply(last.content,specialist,process.env,fetch,voiceLanguage));
          return sendAudio(audio);
        } catch {
          return send(res,503,unavailable);
        }
      }
    }
    if (req.method === 'GET' && pathname === '/api/ai-chat/followups') {
      try {
        const specialist = requestUrl.searchParams.get('specialist') ?? 'meera';
        if (!isAstrovaishAstrologer(specialist)) return send(res,400,{error:'Choose an astrologer.'});
        const history = await loadAiHistory(currentUser.id, 6, specialist);
        const reply = history.at(-1);
        const question = history.at(-2);
        if (question?.role !== 'user' || reply?.role !== 'assistant') return send(res,200,{ questions:[] });
        if (isDoshaLocationPrompt(reply.content)) return send(res,200,{questions:[]});
        if (childQuestionScope(question.content)==='child') return send(res,200,{questions:[]});
        const language = chatLanguage(requestUrl.searchParams.get('language'), question.content,true);
        const mode = requestUrl.searchParams.get('mode') === 'general' ? 'general' : 'astrological';
        const asOf = new Date();
        const key = `astrologer-followups-v5|${specialist}|${currentUser.id}|${language}|${mode}|${meeraCalendarDay(asOf)}|${JSON.stringify(history.map(item=>item.content))}`;
        const {data:questions} = await cachedSavedForecast(key, async () => {
          const result = await createMeeraFollowups({
            question:question.content,
            reply:reply.content.slice(0,3000),
            context:history.slice(0,-2).map(({role,content})=>({role,content:content.slice(0,900)})),
            language,
            asOf,
            specialist,
            mode
          });
          if (!result.length) throw new Error('No follow-up suggestions available.');
          return result;
        });
        return send(res,200,{ question:question.content, questions });
      } catch {
        return send(res,200,{ questions:[] });
      }
    }
    if (req.method === 'GET' && pathname === '/api/ai-chat/history') {
      const specialist = requestUrl.searchParams.get('specialist') ?? 'rishi-dev';
      if (!isAiSpecialist(specialist)) return send(res, 400, { error:'Choose an astrologer.' });
      try {
        return send(res, 200, { specialist, messages:await loadAiHistory(currentUser.id, 10, specialist) });
      } catch {
        return send(res, 503, { error:'Your conversation is temporarily unavailable.' });
      }
    }
    if (req.method === 'POST' && pathname === '/api/ai-chat') {
      let voiceStage;
      let trial;
      const sendReply = async (specialist,reply,delivered=true) => {
        if (trial) {
          if (!await walletStore.finishChatTrial(currentUser.id,trial,delivered)) {
            return send(res,409,{error:'This free chat attempt expired. Please try again.'});
          }
          trial = null;
        }
        return send(res,200,{specialist,reply});
      };
      try {
        const payload = await readJson(req, 24_000);
        const specialist = payload.specialist ?? 'rishi-dev';
        if (specialist !== 'compare' && !isAiSpecialist(specialist)) return send(res,400,{error:'Choose an astrologer.'});
        const sharedAstrologer = isAstrovaishAstrologer(specialist);
        const voice = sharedAstrologer && payload.voice === true;
        const question = cleanAiQuestion(payload.question,voice ? 2 : 3);
        const language = chatLanguage(payload.language, question,sharedAstrologer);
        const urgentReply=crisisReply(question,language);
        if(urgentReply)return send(res,200,{specialist,reply:urgentReply});
        if(!rateGate('chat:'+currentUser.id,{limit:30}))return send(res,429,{error:'Please wait a moment before sending more questions.'},{'Retry-After':'60'});
        const mode = payload.mode === 'general' ? 'general' : 'astrological';
        const fixedCopyLanguage = ['ml','te'].includes(language) ? 'en' : language;
        const spokenTamil = voice && language === 'ta';
        const userId = currentUser.id;
        const remedyRequest = doshaRemedyRequest(question);
        if (sharedAstrologer && payload.childBirth) {
          return send(res,400,{error:'This conversation uses your own birth chart. Reopen Chat to continue.'});
        }
        if (sharedAstrologer && walletEnabled() && !voice) {
          if (!meeraConfigured()) return send(res,503,{error:'This astrologer is temporarily unavailable.'});
          if (payload.birth) validateBirth(payload.birth);
        }
        if (req.headers['x-astrovaish-chat-trial']==='true') {
          if (!sharedAstrologer || voice || !walletEnabled() || !checkoutForBrowser(req,currentUser,liveConfig()) ||
              !isJson(req) || req.headers['sec-fetch-site']==='cross-site') {
            return send(res,403,{error:'The first-answer offer is available for verified website text chats.'});
          }
          const attempt = randomUUID();
          if (!await walletStore.claimChatTrial(userId,attempt)) {
            return send(res,409,{error:'The free answer is in progress or has already been used. No payment was taken.'});
          }
          trial = attempt;
        } else if (sharedAstrologer && !await authorizeWalletUse(specialist,voice ? 'call' : 'chat')) return;
        const recent = specialist==='compare' ? [] : await loadAiHistory(userId,10,specialist);
        const remedyLocation = remedyRequest ? null : doshaLocationTurn(question,recent);
        let voiceHistory;
        let voiceRapportName = '';
        if (voice) {
          voiceStage = 'scope';
          if (!astrologerVoiceAvailable(currentUser.id,specialist) || !meeraConfigured()) {
            return send(res,503,{error:'This astrologer’s voice is temporarily unavailable.'});
          }
          if (!Object.hasOwn(meeraVoiceLanguages,language)) {
            return send(res,400,{error:'Choose English, Tamil, Hindi, Malayalam or Telugu for voice chat.'});
          }
          voiceHistory = recent;
          const profile = await loadBirthProfile(userId).catch(()=>null);
          const callerName = callFirstName(profile?.name,currentUser.name);
          const assistantTurns = voiceHistory.filter(item=>item?.role==='assistant').length;
          if (callerName && assistantTurns % 3 === 1) voiceRapportName = callerName;
          if (!remedyRequest && !remedyLocation && !await isMeeraVoiceAstrology(question,voiceHistory)) {
            const reply = {
              en:'I’m here for astrology. What would you like to explore in your birth chart?',
              ta:'நான் ஜோதிடம் பற்றி பேசத்தான் இங்க இருக்கேன். உங்கள் ஜாதகத்தில எதைப் பத்தித் தெரிஞ்சுக்கணும்?',
              hi:'मैं यहाँ ज्योतिष पर बात करने के लिए हूँ। आप अपनी कुंडली के बारे में क्या जानना चाहेंगे?',
              ml:'ജ്യോതിഷത്തെക്കുറിച്ച് സംസാരിക്കാം. നിങ്ങളുടെ ജാതകത്തെക്കുറിച്ച് എന്താണ് അറിയേണ്ടത്?',
              te:'జ్యోతిష్యం గురించి మాట్లాడుకుందాం. మీ జాతకం గురించి ఏం తెలుసుకోవాలనుకుంటున్నారు?'
            }[language];
            await saveAiMessage(currentUser.id,'user',question,specialist);
            await saveAiMessage(currentUser.id,'assistant',reply,specialist);
            return send(res,200,{specialist,reply});
          }
          voiceStage = 'chart preparation';
        }
        const astrologers = ['rishi-dev', 'meera', 'astro-chat'];
        const practicalCopy = voice ? null : practicalRelationshipReply(question, fixedCopyLanguage);
        const practicalReply = practicalCopy ? await ensureChatLanguage(practicalCopy,language) : null;
        if (practicalReply) {
          if (specialist === 'compare') return send(res, 200, { specialist, answers:[{ specialist:'astrovaish', reply:practicalReply }] });
          await saveAiMessage(currentUser.id, 'user', question, specialist);
          await saveAiMessage(currentUser.id, 'assistant', practicalReply, specialist);
          return await sendReply(specialist,practicalReply);
        }
        const childScope = childQuestionScope(question);
        if (sharedAstrologer && childScope==='child') {
          const reply = {
            en:'I can use your chart to discuss your role as a parent and your relationship with your child. What would you like to explore about that?',
            ta:'உங்க ஜாதகத்தை வைத்து, பெற்றோராக உங்க பங்கையும் குழந்தையோட உங்க உறவையும் பற்றிப் பேசலாம். அதில் என்ன தெரிஞ்சுக்கணும்?',
            hi:'मैं आपकी कुंडली के आधार पर माता-पिता के रूप में आपकी भूमिका और बच्चे के साथ आपके रिश्ते पर बात कर सकती हूँ। आप किस बारे में जानना चाहेंगे?',
            ml:'നിങ്ങളുടെ ജാതകം നോക്കി, ഒരു രക്ഷിതാവെന്ന നിലയിലെ നിങ്ങളുടെ പങ്കിനെക്കുറിച്ചും കുട്ടിയുമായുള്ള ബന്ധത്തെക്കുറിച്ചും സംസാരിക്കാം. എന്താണ് അറിയേണ്ടത്?',
            te:'మీ జాతకం ఆధారంగా తల్లిదండ్రిగా మీ పాత్ర గురించి, మీ పిల్లలతో మీ అనుబంధం గురించి మాట్లాడవచ్చు. ఏం తెలుసుకోవాలనుకుంటున్నారు?'
          }[language];
          await saveAiMessage(currentUser.id,'user',question,specialist);
          await saveAiMessage(currentUser.id,'assistant',reply,specialist);
          return await sendReply(specialist,reply,false);
        }
        if (childScope === 'child' && !payload.childBirth) {
          const reply = childChartRequest(language);
          if (voice) {
            await saveAiMessage(currentUser.id,'user',question,specialist);
            await saveAiMessage(currentUser.id,'assistant',reply,specialist);
          }
          return send(res, 200, { specialist, needsChildChart:true, reply,
            ...(specialist === 'compare' ? { answers:[{ specialist:'rishi-dev', reply }] } : {}) });
        }
        if (!payload.childBirth && !childScope && (remedyRequest || remedyLocation)) {
          const profile = await loadBirthProfile(userId);
          let reply;
          let remedyAnswered = false;
          if (!profile?.birth && !payload.birth) {
            reply = doshaLocationReply('birth',language);
          } else if (!remedyLocation) {
            reply = doshaLocationReply(specialist==='compare' ? 'compare' : 'ask',language);
          } else {
            const birth = validateBirth(profile?.birth ?? payload.birth);
            const location = await geocodePlace(remedyLocation.place,
              (url,options)=>fetch(url,{...options,signal:AbortSignal.timeout(5500)})).catch(error=>error);
            if (location instanceof Error) {
              reply = doshaLocationReply(location.code==='PLACE_NOT_FOUND' ? 'again' : 'locationDown',language);
            } else {
              const keys = remedyLocation.keys;
              const statuses = await chatDoshaStatuses(userId,birth,keys,meeraCalendarDay(new Date()));
              reply = await ensureChatLanguage(doshaChatReply({keys,statuses,location,language:fixedCopyLanguage,voice}),language);
              remedyAnswered = true;
            }
          }
          if (specialist==='compare') return send(res,200,{specialist,answers:[{specialist:'astrovaish',reply}]});
          await saveAiMessage(userId,'user',question,specialist);
          await saveAiMessage(userId,'assistant',reply,specialist);
          return await sendReply(specialist,reply,remedyAnswered);
        }
        const templeVisit = isTempleVisitQuestion(question);
        if (sharedAstrologer && !meeraConfigured()) throw new Error(`${astrovaishAstrologers[specialist].name} is temporarily unavailable.`);
        const configuredLimit = Number(process.env.ASTROVAISH_AI_DAILY_LIMIT);
        const limit = Number.isSafeInteger(configuredLimit) && configuredLimit > 0 ? configuredLimit : null;
        if (limit && !voice) await consumeUsage(userId, 'AI astrologer questions', limit);
        if (payload.childBirth || childScope === 'parent') {
          const birth = payload.childBirth ? birthWithLocalTime(payload.childBirth) : validateBirth(payload.birth);
          const now = new Date();
          const readingPrompt = payload.childBirth ? childReadingPrompt : parentingReadingPrompt;
          const chart = payload.childBirth
            ? await childReadingChart(birth, question, now)
            : chartContext(await savedNatalChart(userId, birth));
          const input = { question, chart, history:voiceHistory, language, asOf:now, readingPrompt, spokenTamil, voice, callerName:voiceRapportName, mode };
          const read = name => {
            if (name === 'rishi-dev') return createRishiReply(input);
            if (isAstrovaishAstrologer(name)) return createMeeraReply({...input,specialist:name});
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
          return await sendReply(specialist,reply);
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
          const gemInput = { question, language, gemstoneOptions, mode, voice, callerName:voiceRapportName };
          const readGemstones = async name => {
            if (!gemstoneOptions.length) return ensureChatLanguage(gemstoneReply(null,gemstoneOptions,fixedCopyLanguage),language);
            if (name === 'rishi-dev') return gemstoneReply(rishiGemstoneChoice(gemstoneOptions,question),gemstoneOptions,language);
            if (isAstrovaishAstrologer(name)) return createMeeraReply({...gemInput,specialist:name});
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
          return await sendReply(specialist,reply);
        }
        const now = new Date();
        const nodeRequest = templeVisit ? null : rahuKetuRequest(question, now);
        const yearWindow = sharedAstrologer && !nodeRequest && !templeVisit ? meeraYearWindow(question, now) : null;
        const businessTimeline = !nodeRequest && !templeVisit && businessTimelineQuestion(question);
        const dashaTiming = !nodeRequest && !templeVisit && asksForDashaTiming(question);
        const relationshipReading = !nodeRequest && !templeVisit && !businessTimeline && isRelationshipReading(question);
        const meanNodeCycle = verifiedMeanNodeCycle(nodeRequest);
        const astroInput = { question, birth, gender:payload.gender, meanNodeCycle, language };
        const history = voiceHistory ?? (specialist === 'compare' || specialist === 'astro-chat' || templeVisit ? [] : recent);
        const personalReply = voice || meanNodeCycle || templeVisit || businessTimeline ? null : personalRelationshipReply(question, history);
        const reportDasha = ()=>cachedSavedForecast(`report-dasha-v1|${userId}|${cacheKey(birth)}|${meeraCalendarDay(now)}`,()=>reportDashaFacts({birth,name:currentUser.name,gender:payload.gender},now)).then(({data})=>data);
        const loadYearSchedule = async () => {
          if(divineDashaConfigured()){
            const verified=await reportDasha();
            const periods=verified.rows.filter(row=>Date.parse(row.start)<+yearWindow.end&&Date.parse(row.end)>+yearWindow.start);
            if(!periods.length)throw new Error('The yearly report Dasha schedule is unavailable.');
            return periods;
          }
          const major = await providerCall('major_vdasha', birth).catch(() => null);
          const overlapping = forecastAntardashas(major?.ok ? major.data : [], yearWindow.start, yearWindow.end)
            .filter(period => /^(sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu)$/i.test(period.planet) &&
              dashaDate(period.end) > +yearWindow.start);
          const schedules = await Promise.all(overlapping.map(async period => {
            const response = await providerCall(`sub_vdasha/${period.planet.toLowerCase()}`, birth);
            if (!response.ok || !Array.isArray(response.data)) throw new Error('The yearly Dasha schedule is unavailable.');
            return forecastAntardashas(response.data, yearWindow.start, yearWindow.end)
              .filter(row => dashaDate(row.start) >= dashaDate(period.start) && dashaDate(row.end) <= dashaDate(period.end) &&
                dashaDate(row.end) > +yearWindow.start)
              .map(row => ({...row,major:period.planet}));
          }));
          const periods = schedules.flat();
          if (!periods.length) throw new Error('The yearly Dasha schedule is unavailable.');
          return periods;
        };
        const buildChart = async () => {
          if (personalReply) return null;
          const needsNodeCalculation = nodeRequest && !meanNodeCycle;
          if (needsNodeCalculation && !prokeralaConfigured()) throw new Error('Rahu–Ketu transit calculations are temporarily unavailable.');
          const savedNatal = templeVisit || prokeralaConfigured() ? null : await loadAiProfile(userId, birth);
          const outlookDates = nodeRequest || templeVisit ? [] : forecastTransitDates(question, now);
          const usesDashaSchedule = dashaTiming && !/\btransits?\b|கோச்சாரம்|பெயர்ச்சி|गोचर/iu.test(question);
          const transitDates = yearWindow && !usesDashaSchedule && /\btransits?\b|கோச்சாரம்|பெயர்ச்சி|गोचर/iu.test(question)
            ? [yearWindow.start, new Date(Date.UTC(yearWindow.year,6,1)), yearWindow.end]
            : yearWindow || businessTimeline || usesDashaSchedule ? [] : outlookDates;
          const requiresDasha = !nodeRequest && !templeVisit;
          const canUseDasha = meanNodeCycle || (templeVisit && specialist !== 'rishi-dev');
          const currentDasha = () => divineDashaConfigured()?reportDasha().then(value=>({ok:true,data:value.current})):providerCall('current_vdasha', birth);
          const dashaRequest = requiresDasha ? (voice
            ? cachedSavedForecast(`meera-current-dasha|${userId}|${cacheKey(birth)}|${meeraCalendarDay(now)}`,async () => {
              const dasha = await currentDasha();
              if (!dasha.ok) throw new Error(dasha.error);
              return dasha;
            }).then(({data})=>data)
            : currentDasha())
            : canUseDasha ? currentDasha().catch(() => null) : null;
          const [planets, dasha, transitResults, nodeCycle, yearSchedule] = await Promise.all([
            templeVisit || prokeralaConfigured() ? savedNatalChart(userId, birth,{reportSource:true}).then(data => ({ ok:true, data }))
              : savedNatal ? { ok:true, data:savedNatal } : providerCall('planets', birth),
            dashaRequest,
            Promise.all(transitDates.map(date => providerCall('planets', currentTransitBirth(birth, date)))),
            needsNodeCalculation ? prokeralaNodeCycle({ birth, ...nodeRequest }) : null,
            yearWindow ? cachedSavedForecast(`meera-year|${userId}|${cacheKey(birth)}|${yearWindow.year}`,loadYearSchedule)
              .then(({data})=>data).catch(()=>[]) : null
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
          if (yearWindow) {
            chart.forecast_antardashas = yearSchedule;
          } else if (meanNodeCycle || dashaTiming || outlookDates.length > 1) {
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
        if (voice) voiceStage = 'answer';
        const replyInput = { question, chart, history, language, asOf:now, spokenTamil, voice, yearWindow, specialist, callerName:voiceRapportName, mode };
        const reply = specialist === 'rishi-dev'
          ? await createRishiReply(replyInput)
          : await createMeeraReply({ ...replyInput, readingPrompt:interpretationPrompt(chart) });
        await saveAiMessage(currentUser.id, 'user', question, specialist);
        await saveAiMessage(currentUser.id, 'assistant', reply, specialist);
        return await sendReply(specialist,reply);
      } catch (error) {
        if (voiceStage) console.warn('Astrologer call failed',{stage:voiceStage});
        if (trial && await walletStore.finishChatTrial(currentUser.id,trial,false).catch(()=>false)) trial = null;
        return send(res, 400, { error:error instanceof SyntaxError ? 'Invalid AI astrologer request.' : error.message });
      } finally {
        if (trial) await walletStore.finishChatTrial(currentUser.id,trial,false).catch(()=>{});
      }
    }
    if (req.method==='GET' && pathname==='/api/astrologer-rates') {
      const headers = {'Cache-Control':'no-store'};
      try {
        const prices = await loadPrices();
        const rate = price => price?.offerPaise ?? price?.regularPaise ?? null;
        const rates = Object.fromEntries(Object.keys(astrovaishAstrologers).map(id=>[
          id,{chatPaise:rate(prices['chat:'+id]),callPaise:rate(prices['call:'+id])}
        ]));
        return send(res,200,{rates,minimumTopUpPaise:walletPacks[0],billingActive:walletEnabled() && Boolean(liveConfig()),
          callsBilled:walletEnabled() && walletCallsActive(),appFree:walletAvailable() && !walletEnabled()},headers);
      } catch {
        return send(res,503,{error:'Astrologer rates are temporarily unavailable.'},headers);
      }
    }
    if(req.method==='GET' && pathname==='/api/report-catalog') {
      try {
        const saved = await loadPrices();
        const catalog = Object.fromEntries(Object.keys(catalogReports).map(report=>[report,catalogOffer(report,saved[report])]));
        const config = razorpayTestConfig();
        const account = requestUrl.searchParams.has('public') ? null : await userFromRequest(req);
        const live = liveConfig();
        if (!requestUrl.searchParams.has('public') && live) {
          const webCheckout = checkoutForBrowser(req,account ?? {},live);
          const androidApp = /\bAstrovaishAndroid\//i.test(req.headers['user-agent'] ?? '');
          for (const [report,offer] of Object.entries(catalog)) {
            if (Object.hasOwn(birthReportTypes,report) && offer.available!==false && offer.amount>0) {
              if (webCheckout) catalog[report] = {...offer,liveCheckout:true};
              else if (androidApp) catalog[report] = {...offer,websiteCheckoutOnly:true};
            }
          }
        }
        if (checkoutForBrowser(req,account,config)) {
          for (const item of Object.keys(testPricingItems)) {
            const report = item.slice(5);
            if (catalog[report].liveCheckout) continue;
            const test = saved['test:'+report] ?? itemPrice('test:'+report);
            const hasTestPrice = test.regularPaise>0 || saved['test:'+report];
            const amount = (test.offerPaise ?? test.regularPaise)/100;
            if (hasTestPrice && amount>0) {
              catalog[report] = {amount,currency:'INR',label:inr.format(amount),testCheckout:true,
                ...(test.offerPaise===null ? {} : {originalLabel:inr.format(test.regularPaise/100)})};
            } else if (catalog[report].amount>0 && !hasTestPrice) {
              catalog[report] = {...catalog[report],testCheckout:true};
            }
          }
        }
        return send(res,200,catalog,{'Cache-Control':'no-store'});
      } catch {
        return send(res,503,{error:'Report prices are temporarily unavailable.'});
      }
    }
    if (req.method==='POST' && pathname==='/api/birth-reports') {
      if (!isJson(req)) return send(res,415,{error:'Send the report request as JSON.'});
      try {
        const input=await readJson(req,4096);
        const preferences=await loadPreferences(currentUser.id);
        const report=input?.report;
        const language=input?.language ?? preferences?.language ?? 'en';
        if (!supportsBirthReportLanguage(report,language)) {
          return send(res,400,{error:'Choose a report and a supported language.'});
        }
        if (report===annualReport && !annualHoroscopeEnabled()) return send(res,503,{error:annualUnavailable});
        const chartLayout = input.chartLayout === '' ? preferences?.chartLayout : input.chartLayout ?? preferences?.chartLayout;
        const profile=illustratedProfile({...input,chartLayout},report);
        const {free,paid} = birthReportTypes[report];
        if (free && input.testCheckout) return send(res,400,{error:'This report is free. Generate it without checkout.'});
        const identity = kundliIdentity(profile,language,'illustrated-'+report);
        const {regularPaise,offerPaise} = free ? {regularPaise:0,offerPaise:null} : itemPrice(report,await loadPrices(report));
        let amount = offerPaise ?? regularPaise;
        if (input.testCheckout) {
          const config = razorpayTestConfig();
          if (!checkoutForBrowser(req,currentUser,config) || req.headers?.['sec-fetch-site']==='cross-site') {
            return send(res,403,{error:'Test checkout is available only to authorised website test accounts.'});
          }
          const savedTestPrice = await loadPrices('test:'+report);
          const testPrice = itemPrice('test:'+report,savedTestPrice);
          if (savedTestPrice || testPrice.regularPaise>0) amount = testPrice.offerPaise ?? testPrice.regularPaise;
          if (!amount) return send(res,409,{error:'The report price changed. Refresh the page to continue.'});
        if(input.expectedAmountPaise!==undefined && (!Number.isInteger(input.expectedAmountPaise)||input.expectedAmountPaise!==amount))
          return send(res,409,{error:'The price changed. Review the updated total before paying.'});

          try {
            const purchase = await openReportPurchase(config,{userId:currentUser.id,report,language,amount,
              chartLayout:profile.chartLayout,identity});
            return sendReportPurchase(res,purchase,false);
          } catch (error) {
            console.error('Report test order failed:',error.name);
            return send(res,503,{error:'Test checkout could not load. Try again to resume the same order.'});
          }
        }
        if(input.expectedAmountPaise!==undefined && (!Number.isInteger(input.expectedAmountPaise)||input.expectedAmountPaise!==amount))
          return send(res,409,{error:'The price changed. Review the updated total before paying.'});
        const config = liveConfig();
        if ((paid || amount>0) && (!amount || !checkoutForBrowser(req,currentUser,config))) {
          return send(res,402,{error:checkoutUnavailable});
        }
        if(!reportCalculationsAvailable(report))return send(res,503,{error:'The report service is temporarily unavailable.'});
        if (['horoscope-2027','matching','vedic-life','wealth','marriage'].includes(report) && language!=='en' && !process.env.SARVAM_API_KEY?.trim()) {
          return send(res,503,{error:'Report translation is temporarily unavailable.'});
        }
        if (amount>0) {
          if (req.headers?.['sec-fetch-site']==='cross-site') return send(res,403,{error:'Open Astrovaish to pay for a report.'});
          try {
            const purchase = await openReportPurchase(config,{userId:currentUser.id,report,language,amount,
              chartLayout:profile.chartLayout,identity,profile});
            return sendReportPurchase(res,purchase,true);
          } catch (error) {
            console.error('Report order failed:',error.name);
            return send(res,503,{error:'Checkout could not load. Try again to resume the same order.'});
          }
        }
        const job=await beginIllustratedReport(currentUser.id,report,language,profile,{
          onSource:url=>rememberProcessorReference(currentUser.id,'divineapi-pdf',url)
        });
        return send(res,job.status==='ready'?200:202,{id:job.id,status:job.status});
      } catch(error) {
        return send(res,400,{error:error instanceof SyntaxError?'Invalid report request.':error.message});
      }
    }
    const receiptPath=pathname.match(/^\/api\/birth-reports\/purchases\/([a-f0-9-]{36})\/receipt$/i);
    if(receiptPath&&req.method==='GET'){
      const purchase=await reportPurchases.owned(receiptPath[1],currentUser.id);
      if(!purchase?.paymentId||purchase.refunded)return send(res,404,{error:'Payment receipt unavailable.'});
      const html=purchaseReceipt(purchase);res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex,nofollow'});return res.end(html);
    }
    const purchasePath = pathname.match(/^\/api\/birth-reports\/purchases\/([a-f0-9-]{36})(\/download)?$/i);
    if (purchasePath && ['GET','POST'].includes(req.method)) {
      if (req.headers?.['sec-fetch-site']==='cross-site') return send(res,404,{error:'Report purchase unavailable.'});
      try {
        let purchase = await reportPurchases.owned(purchasePath[1],currentUser.id);
        const live = purchase?.keyId.startsWith('rzp_live_');
        const config = live ? liveConfig() : razorpayTestConfig();
        if (!checkoutForBrowser(req,currentUser,config) || purchase?.keyId!==config.keyId) {
          return send(res,404,{error:'Report purchase unavailable.'});
        }
        if (purchasePath[2]) {
          if (live || req.method!=='GET' || !purchase.paymentId || purchase.refunded) {
            return send(res,404,{error:'Report purchase unavailable.'});
          }
          const pdf = await reportPurchases.loadPdf(purchase.id,currentUser.id) ??
            await reportPurchases.savePdf(purchase.id,currentUser.id,await checkoutSamplePdf(purchase,birthReportTypes[purchase.report].titles[0]));
          if (!pdf) return send(res,404,{error:'Report purchase unavailable.'});
          res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':pdf.length,'Cache-Control':'no-store',
            'Content-Disposition':reportDisposition(currentUser.name,`test-${catalogReportTitle(purchase.report)}`)});
          return res.end(pdf);
        }
        if (req.method==='POST') {
          if (!isJson(req)) return send(res,415,{error:'Send the payment result as JSON.'});
          const paymentResult = await readJson(req,2048);
          if (!verifyCheckoutSignature(config,purchase,paymentResult)) return send(res,400,{error:'The payment signature could not be verified.'});
          const payment = await fetchCheckoutPayment(config,paymentResult.razorpay_payment_id);
          if (payment.id!==paymentResult.razorpay_payment_id || !paymentMatches(purchase,payment)) {
            return send(res,409,{error:'The payment could not be matched to this report.'});
          }
          purchase = await applyReportPayment(purchase,payment);
        } else if (purchase.orderId && !purchase.paymentId && !purchase.refunded) {
          const payment = await findOrderPayment(config,purchase);
          if (payment) purchase = await applyReportPayment(purchase,payment);
        }
        return sendReportPurchase(res,purchase,live);
      } catch (error) {
        return send(res,error instanceof SyntaxError ? 400 : 503,{error:'Payment status could not be checked. Try again to resume the same order.'});
      }
    }
    if (req.method==='GET' && pathname==='/api/birth-reports/library') {
      try {
        const reports = await listProfileReports(currentUser.id);
        return send(res,200,{reports:reports.map(reportSummaryMetadata)},{'Cache-Control':'no-store'});
      } catch {
        return send(res,503,{error:'Your saved reports are temporarily unavailable.'});
      }
    }
    const reportSummary = pathname.match(/^\/api\/birth-reports\/([a-f0-9-]{36})\/summary$/i);
    if (reportSummary && ['GET','POST'].includes(req.method)) {
      try {
        const userId = currentUser.id;
        const id = reportSummary[1];
        const report = await loadProfileReport(userId,id);
        if (!report) return send(res,404,{error:'Saved report unavailable.'});
        const findings = report.type==='basic-horoscope' ? report.findings : null;
        const data = {report:reportSummaryMetadata(report),summary:report.summary ?? null,summaryAvailable:meeraConfigured()};
        if (findings) {
          data.findings = findings;
          const sections = findings.sections.map(({label,title,reading,basis,reason})=>
            `## ${label}\n${title}\n\n${reading}\n\n${basis}${reason ? ' '+reason : ''}`);
          if (findings.timing) {
            const {label,dates,reading,basis} = findings.timing;
            sections.push(`## ${label}\n${dates}\n\n${reading}\n\n${basis}`);
          }
          data.summary = sections.join('\n\n');
          data.upgrade = await loadPrices('vedic-life').then(price=>catalogOffer('vedic-life',price)).catch(()=>null);
        }
        if (req.method==='GET' || data.summary) return send(res,200,data,{'Cache-Control':'no-store'});
        if (req.headers['sec-fetch-site']==='cross-site' || !isJson(req)) return send(res,403,{error:'Open the report in Astrovaish to summarize it.'});
        if (!data.summaryAvailable) return send(res,503,{error:'Your report summary is temporarily unavailable.'});
        const key = userId+'|'+id;
        let pending = reportSummaries.get(key);
        if (!pending) {
          pending = (async()=>{
            const saved = await loadProfileReport(userId,id,{includePdf:true});
            if (!saved) return null;
            if (saved.summary) return saved.summary;
            const question = 'Summarize this exact report in up to three brief sections, each with a short Markdown level-two heading and a short paragraph. Include useful timing or dates only if explicitly stated in the report, and flag conflicting findings clearly.';
            const pages = await reportExcerpts(saved.pdf,question,[]);
            if (!pages.length) return null;
            const summary = await explainSavedReport({question,language:report.language,specialist:data.report.specialist,title:data.report.title,pages,history:[]});
            return saveProfileReportSummary(userId,id,summary);
          })().finally(()=>reportSummaries.delete(key));
          reportSummaries.set(key,pending);
        }
        data.summary = await pending;
        if (!data.summary) return send(res,422,{error:'This PDF has no readable report text.'});
        return send(res,200,data);
      } catch {
        return send(res,503,{error:'Your report summary is temporarily unavailable.'});
      }
    }
    const reportChat = pathname.match(/^\/api\/birth-reports\/([a-f0-9-]{36})\/chat$/i);
    if (reportChat && ['GET','POST'].includes(req.method)) {
      try {
        const userId = currentUser.id;
        const report = await loadProfileReport(userId,reportChat[1],{includePdf:req.method==='POST'});
        if (!report) return send(res,404,{error:'Saved report unavailable.'});
        const specialist = savedReportSpecialist(report.type);
        const history = await loadAiHistory(userId,10,specialist,{raw:true,reportId:report.id});
        if (req.method==='GET') return send(res,200,{report:reportSummaryMetadata(report),messages:history},{'Cache-Control':'no-store'});
        if (!isJson(req)) return send(res,415,{error:'Send the question as JSON.'});
        let question,language,voice;
        try {
          const input = await readJson(req,4096);
          voice = input.voice===true;
          question = cleanAiQuestion(input.question,voice ? 2 : 3);
          language = chatLanguage(input.language ?? report.language,question,true);
        } catch(error) {
          return send(res,400,{error:error instanceof SyntaxError ? 'Invalid question.' : error.message});
        }
        if (!meeraConfigured()) return send(res,503,{error:'Report chat is temporarily unavailable.'});
        if (voice && !astrologerVoiceAvailable(userId,specialist)) {
          return send(res,503,{error:'This astrologer’s voice is temporarily unavailable.'});
        }
        const limit = Number(process.env.ASTROVAISH_AI_DAILY_LIMIT);
        if (Number.isSafeInteger(limit) && limit > 0) {
          try { await consumeUsage(userId,'AI astrologer questions',limit); }
          catch(error) { return send(res,429,{error:error.message}); }
        }
        const pages = await reportExcerpts(report.pdf,question,history);
        if (!pages.length) return send(res,422,{error:'This PDF has no readable report text.'});
        if (!await authorizeWalletUse(specialist,voice ? 'call' : 'chat')) return;
        const reply = await explainSavedReport({question,language,specialist,title:savedReportTitle(report.type),pages,history,voice});
        await saveReportChatTurn(userId,report.id,specialist,question,reply);
        return send(res,200,{reply},{'Cache-Control':'no-store'});
      } catch {
        return send(res,503,{error:'The report explanation is temporarily unavailable. Please try again.'});
      }
    }
    const birthReportDownload=pathname.match(/^\/api\/birth-reports\/([a-f0-9-]{36})(\/download)?$/i);
    if(req.method==='GET' && birthReportDownload){
      const [,id,download] = birthReportDownload;
      const job = byKundliJobId(currentUser.id,id);
      if (job?.edition?.startsWith('illustrated-')) return sendIllustratedJob(res,job,download);
      try {
        const report = await loadProfileReport(currentUser.id,id,{includePdf:Boolean(download)});
        if (!report) return send(res,404,{error:'Report unavailable. Start a new report.'});
        if (!download) return send(res,200,{id,status:'ready',pages:report.pages});
        res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':report.pdf.length,'Cache-Control':'no-store',
          'Content-Disposition':reportDisposition(report.subjectName,catalogReportTitle(report.type))});
        return res.end(report.pdf);
      } catch {
        return send(res,503,{error:'Your saved report is temporarily unavailable.'});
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
        const preferences=await loadPreferences(currentUser.id);
        const chartLayout=validatedChartLayout(payload.chartLayout ?? preferences?.chartLayout);
        const profile={name:String(input.name||currentUser.name).trim().slice(0,80)||'Astrovaish Client',gender:input.gender,birth,chartLayout};
        const identity=kundliIdentity(profile,language);
        const completed=await loadKundli(currentUser.id,language,{identity,metadata:true});
        if(completed)return send(res,200,{id:completed.id,status:'ready',pages:completed.pages});
        const pending=findKundliJob(currentUser.id,language,identity);
        if(pending?.status==='running')return send(res,202,{id:pending.id,status:pending.status});
        if (await requiresReportPayment('kundli')) return send(res,402,{error:checkoutUnavailable});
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
          archive:result=>saveProfileReport(currentUser.id,{...result,type:'premium-kundli',language}),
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
        'Content-Disposition':reportDisposition(entry.subjectName || currentUser.name,'premium-kundli'),'Cache-Control':'no-store'});
      res.end(entry.pdf);
      return;
    }
    if (req.method === 'POST' && pathname === '/api/premium-report') {
      try {
        if (await requiresReportPayment('kundli')) return send(res,402,{error:checkoutUnavailable});
        await consumeUsage(currentUser.id,'Premium Kundli',2);
        const payload = await readJson(req);
        const birth=validateBirth(payload.birth);
        await saveBirthProfile(currentUser.id,{name:payload.name||currentUser.name,gender:payload.gender||'',birth});
        payload.birth=birth;
        const preferences = await loadPreferences(currentUser.id);
        const chartLayout = validatedChartLayout(payload.chartLayout ?? preferences?.chartLayout);
        const report = await createPremiumReport({...payload,chartLayout});
        const id = randomUUID();
        if (!(await userFromRequest(req))) return send(res,401,{error:'Sign in to continue.'});
        await rememberProcessorReference(currentUser.id,'astrologyapi-pdf',report.pdfUrl);
        premiumReportCache.set(id, { ...report, userId:currentUser.id, createdAt: Date.now() });
        return send(res, 200, { downloadUrl: `/api/premium-report/${id}`, filename:reportFilename(report.name,'premium-kundli'), pages: 150 });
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
        const language=payload.language==='ta'?'ta':'en';
        const {natalPlanets,cycle,dasha,schedule}=await rahuKetuCalculations(currentUser.id,birth,now,language==='ta');
        const transitPlanets=[cycle.selected.rahu,cycle.selected.ketu];
        const source='Verified Vedic calculations';
        const analysis = analyseRahuKetu({ natalPlanets, transitPlanets, cycle, dasha, schedule, source, asOf:now.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'}) });
        const name = typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim().slice(0,80) : 'Astrovaish Client';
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
        await saveProfileReport(currentUser.id,{id:randomUUID(),type:'rahu-ketu',language,subjectName:name,pdf});
        res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':pdf.length,'Content-Disposition':reportDisposition(name,suffix),'Cache-Control':'no-store'}); res.end(pdf); return;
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
        if (requestId === undefined && await requiresReportPayment('wealth')) {
          return send(res,402,{error:checkoutUnavailable});
        }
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
        await saveProfileReport(currentUser.id,{id:entry.id,type:'wealth',language,subjectName:name,pdf});
        res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':reportDisposition(name,'wealth-and-finance'),'Cache-Control':'no-store'});
        return res.end(pdf);
      } catch (error) {
        if (error instanceof SyntaxError) return send(res,400,{error:'Invalid wealth report data.'});
        if (error instanceof TypeError || ['TimeoutError','AbortError'].includes(error.name)) {
          return send(res,503,{error:'The Wealth Report service is temporarily unavailable. Please try again.'});
        }
        return send(res,502,{error:error.message});
      }
    }
    if (req.method === 'POST' && pathname === '/api/predictions/timings') {
      let window, location, system, includeSummary=false;
      try {
        const payload = await readJson(req,4096);
        includeSummary=payload.summary===true;
        const profile = currentUser && !payload.location ? await loadBirthProfile(currentUser.id) : null;
        const preferences = currentUser ? await loadPreferences(currentUser.id) : null;
        const layout = currentUser ? preferences?.chartLayout : payload.chartLayout;
        system = layout === 'north' ? 'choghadiya' : 'gowri-nalla-neram';
        location = predictionLocation(payload.location, profile?.birth);
        window = predictionWindow(location.timeZone);
      } catch {
        return send(res,400,{error:'Choose a valid city for local timings.'});
      }
      if (!currentUser) {
        const now = Date.now();
        const address = requestAddress(req);
        for (const [key,value] of guestTimingRequests) if (value.until<=now) guestTimingRequests.delete(key);
        const entry = guestTimingRequests.get(address) ?? {count:0,until:now+60_000};
        if (entry.count>=20 || guestTimingActive>=8 || (!entry.count && guestTimingRequests.size>=1024)) {
          return send(res,429,{error:'Too many timing requests. Try again shortly.'},{'Retry-After':'60'});
        }
        entry.count++;
        guestTimingRequests.set(address,entry);
        guestTimingActive++;
      }
      try {
        const readDay = start => cachedSavedForecast(
          JSON.stringify([system,start.toISOString(),window.timeZone,location.lat,location.lon]),
          async () => {
            if (currentUser) await consumeUsage(currentUser.id,'Timing calculations',40);
            return predictionTimings({...window,start},location,system);
          },gowriTimingCache).then(result => result.data);
        const [earlier, timings] = await Promise.all([
          readDay(new Date(+window.start - 86_400_000)).catch(() => []),
          readDay(window.start)
        ]);
        const date = window.start.toISOString().slice(0,10);
        const periods = timingsOnLocalDate(window,earlier,timings);
        if (!periods.length) throw new Error('Local timings are temporarily unavailable.');
        const dayPeriods = system === 'gowri-nalla-neram' ? southIndianDayPeriods(window,timings) : undefined;
        const panchang=includeSummary?await cachedSavedForecast(JSON.stringify(['public-panchang',date,window.timeZone,location.lat,location.lon]),()=>predictionPanchang(window,location),gowriTimingCache).then(result=>result.data).catch(()=>null):undefined;
        return send(res,200,{date,timeZone:window.timeZone,place:location.place || window.timeZone,timings:periods,system,dayPeriods,...(includeSummary?{panchang}: {})});
      } catch {
        return send(res,503,{error:'Local timings are temporarily unavailable.'});
      } finally {
        if (!currentUser) guestTimingActive--;
      }
    }
    if (req.method === 'POST' && pathname === '/api/predictions') {
      let payload, window, location;
      const profile = await loadBirthProfile(currentUser.id).catch(() => null);
      if (!profile?.birth) return send(res,409,{code:'birth_profile_required',error:'Save your birth details to see your personal predictions.'});
      const birth = validateBirth(profile.birth);
      try {
        payload = await readJson(req,4096);
        location = predictionLocation(payload.location, profile.birth);
        window = predictionWindow(location.timeZone);
      } catch (error) {
        return send(res,400,{error:error instanceof SyntaxError ? 'Choose a valid location.' : error.message});
      }
      const date = window.start.toISOString().slice(0,10);
      const { timeZone } = window;
      const forecastKey = `prediction|${currentUser.id}|${cacheKey(birth)}|${date}|${timeZone}`;
      const timingKey = `prediction-timings|${date}|${timeZone}|${location.lat.toFixed(2)}|${location.lon.toFixed(2)}`;
      try {
        const {data:daily} = await cachedSavedForecast(forecastKey, async () => {
          await consumeUsage(currentUser.id,'Daily Predictions',40).catch(error => {
            if (error.message.includes('Daily Predictions limit')) error.statusCode = 429;
            throw error;
          });
          const [natal, transit, dasha] = await Promise.all([
            savedNatalChart(currentUser.id,birth),
            cachedSavedForecast(`prediction-moon|${date}|${timeZone}`,async () => {
              const input = forecastTransitInput(window.start,timeZone);
              if (prokeralaConfigured()) {
                const rows = await prokeralaGet('astrology/planet-position',prokeralaBirthParams(input))
                  .then(prokeralaPlanetRows).catch(() => []);
                if (rows.some(row => row.name === 'Moon')) return rows;
              }
              const response = await providerCall('planets',input);
              if (!response.ok || !Array.isArray(response.data)) throw new Error('Daily planetary positions are temporarily unavailable.');
              return response.data;
            }),
            cachedSavedForecast(`prediction-dasha|${currentUser.id}|${cacheKey(birth)}|${date}`,
              () => providerCall('current_vdasha',birth)).then(result=>result.data).catch(()=>null)
          ]);
          const result = buildChartForecast({window,natal,dasha:null,schedule:[],samples:[{day:window.start,planets:transit.data}]});
          if (!result.moonSign || !result.checkpoints.length) throw new Error('Daily planetary positions are temporarily unavailable.');
          const details = predictionDetails(birth,window,result,transit.data,natal);
          const chart = chartContext(natal,dasha?.ok ? dasha.data : null);
          const dashaLevels = (chart.current_vimshottari_dasha_levels || []).map(period=>({
            level:period.level,planet:period.planet,start:period.start,end:period.end
          }));
          const personal = await personalizedPredictionCopy({
            date,place:location.place || timeZone,birthMoon:result.moonSign,birthNakshatra:result.birthNakshatra,
            natalContext:result.natalContext,today:details.lunar,currentDasha:dashaLevels,fallback:details
          }).catch(()=>null);
          if (!personal) return {forecast:result,...details};
          return {forecast:result,...details,...personal};
        });
        const reading = {date,timeZone,...daily};
        const language = payload.language;
        if (language !== 'en' && appDisplayLanguages.includes(language) && process.env.SARVAM_API_KEY?.trim()) {
          const translate = text => cachedSavedForecast(`prediction-copy|${language}|${text}`,
            () => ensureChatLanguage(text,language)).then(({data}) => data);
          const copy = [daily.headline,daily.guidance,daily.action,daily.caution];
          const translated = await Promise.all(copy.map(translate)).catch(() => null);
          if (translated) {
            const [headline,guidance,action,caution] = translated;
            Object.assign(reading,{headline,guidance,action,caution,readingLanguage:language});
          }
        }
        if (payload.includeTimings === false) return send(res,200,reading);
        const timings = await cachedSavedForecast(timingKey,() => predictionTimings(window,location))
          .then(result=>result.data).catch(()=>null);
        let currentWindow = null;
        const now = Date.now();
        if (timings?.length && now < Date.parse(timings[0].start)) {
          const yesterday = new Date(+window.start - 86_400_000);
          const previous = await cachedSavedForecast(timingKey.replace(date,yesterday.toISOString().slice(0,10)),
            () => predictionTimings({...window,start:yesterday},location)).then(result=>result.data).catch(()=>[]);
          currentWindow = previous.find(row => Date.parse(row.start) <= now && now < Date.parse(row.end)) ?? null;
        }
        const localTimings = timings?.length ? timingsOnLocalDate(window,currentWindow ? [currentWindow] : [],timings) : null;
        return send(res,200,{...reading,place:location.place ?? '',timings:localTimings,currentWindow:currentWindow ? localTimings?.[0] ?? null : null});
      } catch (error) {
        if (error.statusCode === 429) return send(res,429,{error:'You reached your daily prediction limit.'});
        return send(res,503,{error:'Your daily reading is temporarily unavailable. Please try again shortly.'});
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
        await saveProfileReport(currentUser.id,{id:premiumDownload[1],type:'premium-kundli',
          language:report.language || 'en',subjectName:report.name,pdf});
        res.writeHead(200, {
          'Content-Type': 'application/pdf', 'Content-Length': pdf.length,
          'Content-Disposition':reportDisposition(report.name,'premium-kundli'),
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
        res.writeHead(200, {
          'Content-Type': 'application/pdf',
          'Content-Length': pdf.length,
          'Content-Disposition':reportDisposition(name,'kundli'),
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
    const reportArtwork = pathname.match(/^\/report-art\/(temple-banner|wealth|wealth-stars|relationships|career-wealth)\.jpg$/);
    if (req.method==='GET' && reportArtwork) {
      try {
        const data=await readFile(path.join(root,'assets','report','vedic-life',reportArtwork[1]+'.jpg'));
        res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'public, max-age=86400'});
        return res.end(data);
      } catch {
        return send(res,404,{error:'Not found.'});
      }
    }
    if (req.method==='GET' && (pathname==='/tarot' || pathname==='/tarot/')) {
      res.writeHead(302,{'Location':'/','Cache-Control':'no-store'});
      return res.end();
    }
    if ((req.method === 'GET' || req.method === 'HEAD') && /^\/mantras\/[0-6]-108\.mp3$/.test(pathname)) {
      return streamMantra(req,res,pathname);
    }
    if ((req.method === 'GET' || req.method === 'HEAD') && publicReportPreviews.has(pathname)) {
      try {
        const data = await readFile(path.join(root,'public',pathname.slice(1)));
        const isPdf = pathname.endsWith('.pdf');
        res.writeHead(200,{
          'Content-Type':isPdf ? 'application/pdf' : assetTypes[path.extname(pathname)],
          'Content-Length':data.length,
          ...(isPdf ? {'Content-Disposition':`attachment; filename="astrovaish-sample-${path.basename(pathname)}"`} : {}),
          'Cache-Control':'public, max-age=3600'
        });
        return res.end(req.method === 'HEAD' ? undefined : data);
      } catch {
        return send(res,404,{error:'Report preview not found.'});
      }
    }
    const isArtwork = templePhotos.has(pathname) || ['/audio/meera-ringback.wav','/audio/meera-hold.wav','/audio/meera-hold.mp3','/audio/astrovaish-call-hold.mp3'].includes(pathname) || siteArtwork.has(pathname) || /^\/mantras\/[0-6]\.mp3$/.test(pathname);
    if (req.method !== 'GET' || (!sitePages.has(pathname) && !isArtwork && !siteFonts.has(pathname) && !speechAssets.has(pathname) && !['/payment-status.js', '/site-loading.js', '/family-charts.js', '/birth-reports-redesign.js', '/launch-readiness.js', '/launch-readiness.css', '/launch-content.json', '/temple-gallery.js', '/temple-gallery.css', '/temples.json', '/fonts.css', '/site-motion.js', '/site-motion.css', '/report-samples.js', '/app-language.js', '/report-view.js', '/predictions.js', '/predictions.css', '/reply-report.js', '/app-shell.js', '/home-gallery.js', '/app.js', '/app-otp.js', '/wallet.js', '/meera-voice.js', '/meera-interruption.js', '/styles.css', '/otp.css', '/site.css'].includes(pathname))) return send(res, 404, { error: 'Not found.' });
    const filename = sitePages.get(pathname) ?? pathname.slice(1);
    try {
      let data = await readFile(path.join(root, 'public', filename));
      if(filename==='index.html'){
        let prices;try{const saved=await loadPrices();prices=Object.fromEntries(Object.keys(catalogReports).map(report=>[report,catalogOffer(report,saved[report])]));}catch{prices=Object.fromEntries(Object.keys(catalogReports).map(report=>[report,{available:false,amount:null,label:'Prices temporarily unavailable'}]));console.error('Public pricing unavailable');}
        data=Buffer.from(renderLaunchPage(data.toString(),pathname,requestUrl.searchParams,prices));
      }
      const type=speechAssets.get(pathname) ?? assetTypes[path.extname(filename)];
      const cache=isArtwork||siteFonts.has(pathname)?'public, max-age=86400':/\.(?:js|css)$/.test(filename)?'public, max-age=300':'no-store';
      publicTextResponse(req,res,data,type,cache);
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
  if (usingPersistentAccounts()) {
    const resumePaidReports = ()=>reportPurchases.readyToFulfill()
      .then(purchases=>purchases.forEach(preparePurchasedReport))
      .catch(error=>console.error('Paid report queue unavailable:',error.name));
    resumePaidReports();
    setInterval(resumePaidReports,60_000).unref();
  }
  const host = process.env.RAILWAY_ENVIRONMENT ? '0.0.0.0' : '127.0.0.1';
  createServer().listen(port, host, () => console.log(`AstroVaish test page listening on ${host}:${port}`));
}
