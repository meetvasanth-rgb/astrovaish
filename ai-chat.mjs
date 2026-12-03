import { createHash, randomUUID } from 'node:crypto';
import pg from 'pg';
import { assessTempleChart, weeklyTempleVisit } from './temple-guidance.mjs';

const memoryMessages = new Map();
const memoryProfiles = new Map();
const memoryAstroChatSessions = new Map();
let pool = null;
const SPECIALISTS = { 'rishi-dev':'rishi-dev-v3', meera:'meera-v1', 'astro-chat':'astro-chat-v1' };
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const CHAT_LANGUAGES = {
  en:{ name:'English', locale:'en-IN', script:/\p{Script=Latin}/u },
  ta:{ name:'Tamil', locale:'ta-IN', script:/\p{Script=Tamil}/u },
  hi:{ name:'Hindi', locale:'hi-IN', script:/\p{Script=Devanagari}/u }
};

export function chatLanguage(choice, question) {
  if (choice != null && choice !== 'auto') {
    if (typeof choice !== 'string' || !Object.hasOwn(CHAT_LANGUAGES, choice)) throw new Error('Choose English, Tamil, Hindi or Automatic.');
    return choice;
  }
  return Object.keys(CHAT_LANGUAGES).find(code => code !== 'en' && CHAT_LANGUAGES[code].script.test(question)) || 'en';
}

function chatLanguageInstruction(language) {
  return `Write the entire reply in ${CHAT_LANGUAGES[language].name}, using its usual script. This language choice takes priority over the question and earlier messages.`;
}

export async function ensureChatLanguage(reply, language, env = process.env, fetchImpl = fetch) {
  const target = CHAT_LANGUAGES[language];
  const counts = Object.values(CHAT_LANGUAGES).map(({ script }) => [...reply].filter(letter => script.test(letter)).length);
  const targetCount = [...reply].filter(letter => target.script.test(letter)).length;
  if (targetCount >= Math.max(...counts)) return reply;
  const source = Object.values(CHAT_LANGUAGES)[counts.indexOf(Math.max(...counts))];
  const key = env.SARVAM_API_KEY?.trim();
  if (!key) throw new Error(`A ${target.name} reply is temporarily unavailable.`);
  const chunks = reply.match(/[\s\S]{1,1700}(?:\s|$)|[\s\S]{1,1700}/g) || [];
  const translated = await Promise.all(chunks.map(async input => {
    const response = await fetchImpl('https://api.sarvam.ai/translate', {
      method:'POST', headers:{ 'api-subscription-key':key, 'Content-Type':'application/json' },
      body:JSON.stringify({ input, source_language_code:source.locale, target_language_code:target.locale, model:'sarvam-translate:v1' }),
      signal:AbortSignal.timeout(15_000)
    }).catch(() => null);
    const data = await response?.json().catch(() => null);
    if (!response?.ok || typeof data?.translated_text !== 'string' || !target.script.test(data.translated_text)) {
      throw new Error(`A ${target.name} reply is temporarily unavailable. Please try again.`);
    }
    return data.translated_text.trim();
  }));
  return translated.join('\n');
}
const SIGN_LORDS = {
  Aries:'Mars', Taurus:'Venus', Gemini:'Mercury', Cancer:'Moon', Leo:'Sun', Virgo:'Mercury',
  Libra:'Venus', Scorpio:'Mars', Sagittarius:'Jupiter', Capricorn:'Saturn', Aquarius:'Saturn', Pisces:'Jupiter'
};
const DASHA_LEVELS = [
  ['Mahadasha (major period)', ['major','major_dasha','mahadasha']],
  ['Antardasha (minor period)', ['minor','minor_dasha','antardasha']],
  ['Pratyantardasha (sub-minor period)', ['sub_minor','sub_minor_dasha','pratyantardasha']],
  ['Sookshma Dasha (sub-sub-minor period)', ['sub_sub_minor','sub_sub_minor_dasha','sookshma']],
  ['Prana Dasha (innermost period)', ['sub_sub_sub_minor','sub_sub_sub_minor_dasha','prana']]
];

export async function initialiseAiChat(env = process.env) {
  if (!env.DATABASE_URL || pool) return;
  pool = new pg.Pool({
    connectionString: env.DATABASE_URL,
    ssl: env.RAILWAY_ENVIRONMENT ? { rejectUnauthorized: false } : undefined,
    max: 3
  });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS astrovaish_ai_messages (
      id text PRIMARY KEY,
      user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      specialist text NOT NULL,
      role text NOT NULL CHECK (role IN ('user','assistant')),
      content text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS astrovaish_ai_messages_user_created
      ON astrovaish_ai_messages(user_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS astrovaish_ai_profiles (
      user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      birth_hash text NOT NULL,
      natal_planets jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, birth_hash)
    );
    CREATE TABLE IF NOT EXISTS astrovaish_astro_chat_sessions (
      user_id text PRIMARY KEY REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      profile_hash text NOT NULL,
      session_id text NOT NULL,
      started_at timestamptz NOT NULL DEFAULT now()
    );
  `);
}

function profileKey(userId, birth) {
  const stableBirth = ['day','month','year','hour','min','lat','lon','tzone'].map(key => birth?.[key]);
  const birthHash = createHash('sha256').update(JSON.stringify(stableBirth)).digest('hex');
  return { birthHash, memoryKey:`${userId}|${birthHash}` };
}

export async function loadAiProfile(userId, birth) {
  const { birthHash, memoryKey } = profileKey(userId, birth);
  if (pool) {
    const result = await pool.query('SELECT natal_planets FROM astrovaish_ai_profiles WHERE user_id=$1 AND birth_hash=$2', [userId, birthHash]);
    return result.rows[0]?.natal_planets || null;
  }
  return memoryProfiles.get(memoryKey) || null;
}

export async function saveAiProfile(userId, birth, natalPlanets) {
  if (!Array.isArray(natalPlanets) || !natalPlanets.length) throw new Error('AstrologyAPI did not return a natal chart.');
  const { birthHash, memoryKey } = profileKey(userId, birth);
  if (pool) {
    await pool.query(
      `INSERT INTO astrovaish_ai_profiles (user_id,birth_hash,natal_planets) VALUES ($1,$2,$3::jsonb)
       ON CONFLICT (user_id,birth_hash) DO UPDATE SET natal_planets=EXCLUDED.natal_planets,updated_at=now()`,
      [userId, birthHash, JSON.stringify(natalPlanets)]
    );
    return;
  }
  memoryProfiles.set(memoryKey, natalPlanets);
}

export function cleanAiQuestion(value) {
  const question = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (question.length < 3) throw new Error('Enter a complete question.');
  if (question.length > 600) throw new Error('Keep your question under 600 characters.');
  return question;
}

function signName(value) {
  return SIGNS.find(sign => sign.toLowerCase() === String(value || '').trim().toLowerCase()) || null;
}

function degreeInSign(planet) {
  const local = Number(planet?.normDegree ?? planet?.local_degree ?? planet?.degree);
  if (Number.isFinite(local)) return Number((((local % 30) + 30) % 30).toFixed(2));
  const absolute = Number(planet?.fullDegree);
  return Number.isFinite(absolute) ? Number((((absolute % 30) + 30) % 30).toFixed(2)) : null;
}

function normalizedPlanets(planets) {
  const rows = Array.isArray(planets) ? planets : [];
  const ascendant = rows.find(item => String(item?.name || '').toLowerCase() === 'ascendant');
  const ascendantSign = signName(ascendant?.sign);
  const ascendantIndex = SIGNS.indexOf(ascendantSign);
  const compact = rows.flatMap(planet => {
    const name = String(planet?.name || '').trim();
    const sign = signName(planet?.sign);
    if (!name || !sign || name.toLowerCase() === 'ascendant') return [];
    const signIndex = SIGNS.indexOf(sign);
    const calculatedHouse = ascendantIndex >= 0 ? ((signIndex - ascendantIndex + 12) % 12) + 1 : Number(planet?.house);
    return [{
      planet:name,
      sign,
      house:Number.isInteger(calculatedHouse) && calculatedHouse >= 1 && calculatedHouse <= 12 ? calculatedHouse : null,
      degree_in_sign:degreeInSign(planet),
      nakshatra:String(planet?.nakshatra || '').trim() || null,
      pada:Number(planet?.nakshatra_pad ?? planet?.nakshatra_pada) || null,
      retrograde:Boolean(planet?.isRetro ?? planet?.is_retrograde)
    }];
  });
  return { ascendant:ascendantSign ? { sign:ascendantSign, degree_in_sign:degreeInSign(ascendant) } : null, planets:compact };
}

function normalizedDasha(value) {
  const source = value?.response && typeof value.response === 'object' ? value.response : value;
  if (!source || typeof source !== 'object') return [];
  return DASHA_LEVELS.flatMap(([level, keys]) => {
    const period = keys.map(key => source[key]).find(item => item && typeof item === 'object');
    if (!period) return [];
    const planet = String(period.planet ?? period.name ?? period.lord ?? '').trim();
    if (!planet) return [];
    return [{ level, planet, start:String(period.start ?? period.start_date ?? '').trim() || null, end:String(period.end ?? period.end_date ?? '').trim() || null }];
  });
}

export function needsCurrentTransits(question) {
  return forecastHorizonMonths(question) > 0 || /\b(now|current|currently|today|next|coming|this (?:time|week|month|year)|at present|right now)\b/i.test(String(question || ''));
}

const NUMBER_WORDS = ['a','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
const MONTH_WORDS = ['january','february','march','april','may','june','july','august','september','october','november','december'];
const PEYARCHI = /\b(?:peyarchi|peyarcci|peyarchchi|transits?|ingress|shift)\b|பெயர்ச்சி|गोचर|राशि\s*परिवर्तन/i;

export function forecastHorizonMonths(question) {
  const text = String(question || '');
  const match = text.match(/\b(?:next|coming|for|over)\s+(?:the\s+)?(?:(\d{1,2}|[a-z]+)[\s-]+)?(months?|years?)\b/i);
  if (match) {
    const count = !match[1] || match[1].toLowerCase() === 'a' ? 1 : Number(match[1]) || NUMBER_WORDS.indexOf(match[1].toLowerCase());
    if (count > 0) return Math.min(60, count * (match[2].toLowerCase().startsWith('year') ? 12 : 1));
  }
  if (/\b(?:future|upcoming|when|timing|possib(?:ility|lity|ilities))\b/i.test(text)) return 24;
  return 0;
}

export function forecastHorizonYears(question) {
  return Math.ceil(forecastHorizonMonths(question) / 12);
}

export function forecastTransitDates(question, now) {
  const months = forecastHorizonMonths(question);
  if (!months) return needsCurrentTransits(question) ? [now] : [];
  const addMonths = offset => {
    const date = new Date(now);
    const day = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + offset);
    const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    date.setUTCDate(Math.min(day, lastDay));
    return date;
  };
  return [...new Set([0, Math.ceil(months / 2), months])].map(addMonths);
}

export function rahuKetuRequest(question, now) {
  if (!PEYARCHI.test(question) || !/\b(?:rahu|k[eh]th?u|ketu)\b|ராகு|கேது|राहु|केतु/i.test(question)) return null;
  const dateWords = question.replace(/டிசம்பர்|दिसंबर|दिसम्बर/g, 'December');
  const dated = dateWords.match(/\b([a-z]{3,9})\.?(?:\s+\d{1,2}(?:st|nd|rd|th)?,?)?\s+(20\d{2})\b/i);
  const monthName = dated?.[1].toLowerCase();
  const month = MONTH_WORDS.findIndex(name => name === monthName || name.slice(0,3) === monthName);
  if (month < 0) return { referenceDate:now };
  const year = Number(dated[2]);
  const referenceDate = new Date(Date.UTC(year, month, 1, 12));
  const upcomingDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return { referenceDate, upcomingDays };
}

// Drik Panchang mean-node transit tables for 2026 and 2028 (India Standard Time).
const DECEMBER_2026_MEAN_NODE_CYCLE = {
  start:'2026-12-05T19:28:00+05:30', end:'2028-06-23T22:25:00+05:30',
  rahuSign:'Capricorn', ketuSign:'Cancer', previousRahuSign:'Aquarius', previousKetuSign:'Leo'
};

export function verifiedMeanNodeCycle(request) {
  if (!request) return null;
  const { referenceDate, upcomingDays = 14 } = request;
  const cycle = DECEMBER_2026_MEAN_NODE_CYCLE;
  const start = Date.parse(cycle.start);
  return referenceDate.getTime() >= start - upcomingDays * 86_400_000 && referenceDate < new Date(cycle.end) ? cycle : null;
}

function meanNodeDates(cycle, language = 'en-IN') {
  const formatter = new Intl.DateTimeFormat(language, { dateStyle:'long', timeStyle:'short', timeZone:'Asia/Kolkata' });
  return `${formatter.format(new Date(cycle.start))} – ${formatter.format(new Date(cycle.end))} IST`;
}

function meanNodeGuidance(cycle) {
  if (!cycle) return '';
  return `Use Astrovaish's verified Drik Panchang sidereal mean-node cycle: Rahu in ${cycle.rahuSign} and Ketu in ${cycle.ketuSign}, ${meanNodeDates(cycle)}. Before the shift, Rahu was in ${cycle.previousRahuSign} and Ketu was in ${cycle.previousKetuSign}. The shift had already occurred by 6 December 2026 IST. Use these timings over other nodal dates or signs. Astrovaish displays the dates separately. Lead with the personal impact. Explain the houses from the ascendant and Moon, and give one concrete step. Avoid boilerplate about missing data or generic disclaimers. Use available Dasha dates for timing without inventing dates.`;
}

function withMeanNodeDates(reply, cycle, language) {
  if (!cycle) return reply;
  const label = {
    en:`Rahu in ${cycle.rahuSign}, Ketu in ${cycle.ketuSign} (mean node)`,
    ta:'ராகு மகரத்தில், கேது கடகத்தில் (சராசரி கணு)',
    hi:'राहु मकर में, केतु कर्क में (मध्यम गणना)'
  }[language];
  return `${label}\n${meanNodeDates(cycle, CHAT_LANGUAGES[language].locale)} · Drik Panchang\n\n${reply}`;
}

export function dashaDate(value) {
  const match = String(value ?? '').match(/^(\d{1,2})-(\d{1,2})-(\d{4})(?:\s|$)/);
  if (match) return Date.parse(`${match[3]}-${match[2].padStart(2,'0')}-${match[1].padStart(2,'0')}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}/.test(value ?? '') ? Date.parse(String(value).slice(0,10)) : NaN;
}

export function forecastAntardashas(rows, firstDate, lastDate) {
  const firstDay = Date.parse(firstDate.toISOString().slice(0,10));
  const lastDay = Date.parse(lastDate.toISOString().slice(0,10));
  return (Array.isArray(rows) ? rows : []).filter(row => typeof row?.planet === 'string'
    && dashaDate(row.start) <= lastDay && dashaDate(row.end) >= firstDay)
    .sort((a, b) => dashaDate(a.start) - dashaDate(b.start))
    .map(({ planet, start, end }) => ({ planet, start, end }));
}

export function currentTransitBirth(birth, now = new Date()) {
  const local = new Date(now.getTime() + Number(birth.tzone) * 60 * 60 * 1000);
  return { ...birth, day:local.getUTCDate(), month:local.getUTCMonth() + 1, year:local.getUTCFullYear(), hour:local.getUTCHours(), min:local.getUTCMinutes() };
}

function derivedVedicSummary(natal) {
  if (!natal.ascendant?.sign) return null;
  const ascendantIndex = SIGNS.indexOf(natal.ascendant.sign);
  const houses = Array.from({ length:12 }, (_, index) => {
    const number = index + 1;
    const sign = SIGNS[(ascendantIndex + index) % 12];
    const occupants = natal.planets.filter(planet => planet.house === number).map(planet => planet.planet);
    const lord = SIGN_LORDS[sign];
    const lordPlacement = natal.planets.find(planet => planet.planet.toLowerCase() === lord.toLowerCase());
    return { house:number, sign, lord, lord_house:lordPlacement?.house || null, lord_sign:lordPlacement?.sign || null, occupants };
  });
  const conjunctions = houses.filter(house => house.occupants.length > 1).map(house => ({ house:house.house, planets:house.occupants }));
  const aspects = [];
  for (const planet of natal.planets) {
    if (!planet.house || ['Rahu','Ketu'].includes(planet.planet)) continue;
    const offsets = [7];
    if (planet.planet === 'Mars') offsets.push(4, 8);
    if (planet.planet === 'Jupiter') offsets.push(5, 9);
    if (planet.planet === 'Saturn') offsets.push(3, 10);
    for (const offset of new Set(offsets)) aspects.push({ planet:planet.planet, from_house:planet.house, aspect_house:((planet.house + offset - 2) % 12) + 1, aspect_type:`${offset}th` });
  }
  return { houses, conjunctions, classical_planetary_aspects:aspects };
}

export function chartContext(natalPlanets, currentDasha, transitPlanets = null, asOf = null) {
  const natal = normalizedPlanets(natalPlanets);
  const snapshots = Array.isArray(transitPlanets) && Array.isArray(transitPlanets[0]) ? transitPlanets : transitPlanets ? [transitPlanets] : [];
  const dates = Array.isArray(asOf) ? asOf : snapshots.map(() => asOf);
  const transits = snapshots.map((planets, index) => ({
    as_of:dates[index] || null,
    planets:normalizedPlanets([{ name:'Ascendant', sign:natal.ascendant?.sign }, ...planets]).planets
  }));
  return {
    ascendant:natal.ascendant,
    natal_planets:natal.planets,
    derived_vedic_chart:derivedVedicSummary(natal),
    current_vimshottari_dasha_levels:normalizedDasha(currentDasha),
    temple_assessment:assessTempleChart(natalPlanets),
    transit_snapshots:transits.length ? transits : null
  };
}

function historicalMessage({ role, content }) {
  if (role === 'assistant' && content.startsWith('Every Thursday: a nearby Perumal (Vishnu) temple') &&
      content.includes('This is an optional devotional practice for the Jupiter Mahadasha shown in your chart.')) {
    return { role, content:`Earlier advice (superseded). Ask again for the current chart-based suggestion.\n\n${content}` };
  }
  return { role, content };
}

export async function loadAiHistory(userId, limit = 10, specialist = 'rishi-dev') {
  const specialistKey = SPECIALISTS[specialist];
  if (pool) {
    const result = await pool.query(
      `SELECT role,content,created_at FROM (
        SELECT role,content,created_at FROM astrovaish_ai_messages
        WHERE user_id=$1 AND specialist=$3 ORDER BY created_at DESC LIMIT $2
      ) recent ORDER BY created_at ASC`,
      [userId, Math.max(1, Math.min(20, limit)), specialistKey]
    );
    return result.rows.map(historicalMessage);
  }
  return (memoryMessages.get(`${userId}|${specialistKey}`) || []).slice(-limit).map(historicalMessage);
}

export async function saveAiMessage(userId, role, content, specialist = 'rishi-dev') {
  if (!['user', 'assistant'].includes(role)) throw new Error('Invalid AI message role.');
  const text = String(content || '').trim().slice(0, 5000);
  if (!text) return;
  const specialistKey = SPECIALISTS[specialist];
  if (pool) {
    await pool.query(
      'INSERT INTO astrovaish_ai_messages (id,user_id,specialist,role,content) VALUES ($1,$2,$3,$4,$5)',
      [randomUUID(), userId, specialistKey, role, text]
    );
    return;
  }
  const key = `${userId}|${specialistKey}`;
  const messages = memoryMessages.get(key) || [];
  messages.push({ role, content: text });
  memoryMessages.set(key, messages.slice(-20));
}

function verifiedFactSheet(chart) {
  const lines = [];
  if (chart?.ascendant) lines.push(`Ascendant: ${chart.ascendant.sign}, ${chart.ascendant.degree_in_sign ?? 'degree unavailable'} degrees.`);
  lines.push('NATAL PLANETS (each body occupies only the stated house):');
  for (const planet of chart?.natal_planets || []) {
    lines.push(`- ${planet.planet}: ${planet.sign}; House ${planet.house}; ${planet.degree_in_sign ?? 'degree unavailable'} degrees${planet.nakshatra ? `; ${planet.nakshatra} Nakshatra` : ''}${planet.retrograde ? '; retrograde' : ''}.`);
  }
  lines.push('HOUSE LORDS AND OCCUPANTS ("none" is neutral, not weak or negative):');
  for (const house of chart?.derived_vedic_chart?.houses || []) {
    lines.push(`- House ${house.house}: ${house.sign}; lord ${house.lord}${house.lord_house ? ` in House ${house.lord_house} (${house.lord_sign})` : ' placement unavailable'}; occupants: ${house.occupants.length ? house.occupants.join(', ') : 'none'}.`);
  }
  const conjunctions = chart?.derived_vedic_chart?.conjunctions || [];
  lines.push(`CONJUNCTIONS: ${conjunctions.length ? conjunctions.map(item => `House ${item.house}: ${item.planets.join(' + ')}`).join('; ') : 'none'}.`);
  lines.push('CLASSICAL PLANETARY ASPECTS:');
  for (const aspect of chart?.derived_vedic_chart?.classical_planetary_aspects || []) lines.push(`- ${aspect.planet} from House ${aspect.from_house} aspects House ${aspect.aspect_house} by its ${aspect.aspect_type} aspect.`);
  lines.push('CURRENT VIMSHOTTARI DASHA LEVELS:');
  for (const period of chart?.current_vimshottari_dasha_levels || []) lines.push(`- ${period.level}: ${period.planet}; ${period.start || 'start unavailable'} to ${period.end || 'end unavailable'}.`);
  if (!chart?.current_vimshottari_dasha_levels?.length) lines.push('- No verified Dasha levels supplied.');
  if (chart?.forecast_antardashas?.length) {
    lines.push('VERIFIED ANTARDASHA SCHEDULE FOR THE REQUESTED OUTLOOK:');
    for (const period of chart.forecast_antardashas) lines.push(`- ${period.planet} Antardasha: ${period.start} to ${period.end}.`);
  }
  const nodeCycle = chart?.rahu_ketu_cycle;
  if (nodeCycle) {
    lines.push(nodeCycle.meanNodeCycle ? 'RAHU–KETU SIDEREAL CYCLE (verified mean-node dates):'
      : 'RAHU–KETU SIDEREAL CYCLE (boundaries are approximate, from the same calculation as the Astrovaish report):');
    for (const [name, node] of [['Rahu',nodeCycle.rahu],['Ketu',nodeCycle.ketu]]) {
      lines.push(`- ${name} in ${node.sign}, House ${node.moonHouse ?? 'unavailable'} from birth Moon and House ${node.ascendantHouse ?? 'unavailable'} from Ascendant.`);
    }
    lines.push(nodeCycle.meanNodeCycle ? meanNodeGuidance(nodeCycle.meanNodeCycle)
      : `- Selected sign cycle: around ${nodeCycle.start} to around ${nodeCycle.end}.`);
    if (nodeCycle.previousRahuSign && nodeCycle.previousKetuSign) lines.push(`- Before that change: Rahu in ${nodeCycle.previousRahuSign} and Ketu in ${nodeCycle.previousKetuSign}.`);
  }
  lines.push('DATED TRANSIT SNAPSHOTS:');
  for (const snapshot of chart?.transit_snapshots || []) {
    lines.push(`- ${snapshot.as_of}: ${(snapshot.planets || []).map(planet => `${planet.planet} in ${planet.sign}, natal House ${planet.house}`).join('; ') || 'no positions supplied'}.`);
  }
  if (!chart?.transit_snapshots?.length) lines.push('- No verified transit snapshots supplied.');
  return lines.join('\n');
}

function cleanReply(value) {
  return String(value || '').trim().replace(/\\?\*/g, '').replace(/`/g, '').replace(/^#{1,6}\s*/gm, '');
}

async function astroChatSession(userId, profileHash) {
  if (pool) {
    const result = await pool.query(
      `SELECT session_id FROM astrovaish_astro_chat_sessions
       WHERE user_id=$1 AND profile_hash=$2 AND started_at > now() - interval '28 days'`,
      [userId, profileHash]
    );
    return result.rows[0]?.session_id ?? '';
  }
  const session = memoryAstroChatSessions.get(userId);
  return session?.profileHash === profileHash && session.expiresAt > Date.now() ? session.id : '';
}

async function saveAstroChatSession(userId, profileHash, id) {
  if (pool) {
    await pool.query(
      `INSERT INTO astrovaish_astro_chat_sessions (user_id, profile_hash, session_id) VALUES ($1,$2,$3)
       ON CONFLICT (user_id) DO UPDATE SET profile_hash=EXCLUDED.profile_hash,
       session_id=EXCLUDED.session_id, started_at=now()`,
      [userId, profileHash, id]
    );
    return;
  }
  memoryAstroChatSessions.set(userId, { profileHash, id, expiresAt:Date.now() + 28 * 86_400_000 });
}

export async function createAstroChatReply({ question, birth, gender, userId, meanNodeCycle, language = chatLanguage(null, question) }, env = process.env, fetchImpl = fetch) {
  const token = env.ASTROLOGY_ACCESS_TOKEN?.trim();
  if (!token) throw new Error('Astro Chat is not configured yet.');
  const places = birth.place?.split(',').map(part => part.trim()).filter(Boolean) ?? [];
  if (places.length < 2) throw new Error('Choose a place of birth that includes the country to use Astro Chat.');
  if (!['female', 'male'].includes(gender)) throw new Error('Select a gender in the birth details to use Astro Chat.');

  const profileHash = createHash('sha256').update(JSON.stringify([profileKey(userId, birth).birthHash, birth.place, gender])).digest('hex');
  const sessionId = userId ? await astroChatSession(userId, profileHash) : '';
  const { day, month, year, hour, min, lat, lon, tzone } = birth;
  const input = {
    language, name:'Astrovaish reader', day, month, year, hour, min,
    place:places[0], lat:String(lat), lon:String(lon), tzone:String(tzone), gender,
    country:places.at(-1).toUpperCase(), ap:'KUNDLI', sid:sessionId, ep:'STANDARD', ac:'VEDIC',
    q:meanNodeCycle ? `${meanNodeGuidance(meanNodeCycle)}\n\nUser question: ${question}` : question
  };
  let response;
  try {
    response = await fetchImpl('https://json-chat.astrologyapi.com/api/chat', {
      method:'POST', headers:{ 'x-astrologyapi-key':token, 'Content-Type':'application/json' },
      body:JSON.stringify(input), signal:AbortSignal.timeout(55_000)
    });
  } catch {
    throw new Error('Astro Chat is temporarily unavailable. Please try again.');
  }
  if (response.status === 401 || response.status === 403) throw new Error('Astro Chat credentials need checking.');
  if (response.status === 429) throw new Error('Astro Chat is busy. Please try again shortly.');
  const data = await response.json().catch(() => ({}));
  const reply = typeof data.response === 'string' ? cleanReply(data.response.replaceAll(token, '[redacted]')).slice(0, 5000) : '';
  if (!response.ok || data.success !== true || !reply) throw new Error('Astro Chat could not prepare an answer. Please try again.');
  const nextSession = typeof data.session_id === 'string' ? data.session_id.trim() : '';
  if (userId && nextSession && nextSession.length <= 200 && nextSession !== sessionId) {
    await saveAstroChatSession(userId, profileHash, nextSession);
  }
  return withMeanNodeDates(await ensureChatLanguage(reply, language, env, fetchImpl), meanNodeCycle, language);
}

function currentDoshaReply(chart) {
  const periods = chart?.current_vimshottari_dasha_levels || [];
  const timing = periods.length
    ? periods.map(period => `${period.level}: ${period.planet}${period.start || period.end ? ` (${period.start || 'start unavailable'} to ${period.end || 'end unavailable'})` : ''}`).join('; ')
    : 'No verified Dasha sequence was returned.';
  return `You may mean your current Dasha, not Dosha. Your verified Vimshottari sequence is: ${timing}. A Dasha is a timing period. A Dosha is a specific natal-chart condition such as Manglik or Kaal Sarp and is not described as a “current Dosha.” This chart packet does not contain a verified Dosha screening, so I will not invent or label one from ordinary planetary placements. If you meant Dasha, the sequence above is your direct answer; if you meant a particular Dosha, name it and I can check only the required calculation.`;
}

function chartHouse(chart, number) {
  return chart?.derived_vedic_chart?.houses?.find(house => house.house === number) || null;
}

function chartPlanet(chart, name) {
  return chart?.natal_planets?.find(planet => planet.planet.toLowerCase() === String(name).toLowerCase()) || null;
}

function periodText(period) {
  return `${period.level}: ${period.planet}${period.start || period.end ? ` (${period.start || 'start unavailable'} to ${period.end || 'end unavailable'})` : ''}`;
}

function secondMarriageReply(chart) {
  const seventh=chartHouse(chart,7),second=chartHouse(chart,2),ninth=chartHouse(chart,9);
  if(!seventh||!second||!ninth)return 'The supplied chart is incomplete, so I cannot responsibly assess a second marriage yet. The Ascendant and house-lord calculation must be available first.';
  const periods=chart.current_vimshottari_dasha_levels||[];
  const activeRelationship=periods.filter(period=>[seventh.lord,'Venus','Jupiter'].includes(period.planet));
  const aspects=chart.derived_vedic_chart?.classical_planetary_aspects||[];
  const laterUnionAspects=aspects.filter(aspect=>[2,7,9].includes(aspect.aspect_house)&&['Venus','Jupiter'].includes(aspect.planet));
  const indication=activeRelationship.some(period=>period.planet===seventh.lord)&&laterUnionAspects.length?'moderate':'low to moderate';
  const seventhLord=chartPlanet(chart,seventh.lord);
  const ninthLord=chartPlanet(chart,ninth.lord);
  const familyBodies=second.occupants.length?second.occupants.join(' and '):'no direct natal planet';
  const timing=activeRelationship.length?`The currently relevant relationship-linked period is ${activeRelationship.map(periodText).join('; ')}.`:'No relationship-linked planet appears in the supplied current Dasha levels.';
  return `There is a ${indication} astrological possibility of a second marriage, but the chart supplied here does not justify calling it certain. The 7th house is ${seventh.sign}; its lord ${seventh.lord} is placed in House ${seventhLord?.house || 'unavailable'} in ${seventhLord?.sign || 'an unavailable sign'}. For a later union, the 2nd house of family continuity contains ${familyBodies}, while the 9th house is ${ninth.sign} and its lord ${ninth.lord} is placed in House ${ninthLord?.house || 'unavailable'}. ${laterUnionAspects.length?`The verified aspect list includes ${laterUnionAspects.map(aspect=>`${aspect.planet} aspecting House ${aspect.aspect_house}`).join(' and ')}, which is why the possibility is not dismissed.`:'The verified aspect list does not add a strong Venus or Jupiter connection to Houses 2, 7 or 9.'} ${timing} The practical conclusion is that relationship opportunities can be taken seriously, but an exact remarriage window needs the future Dasha sequence and a verified Navamsa calculation; a single transit snapshot is not enough.`;
}

const BUSINESS_THEMES={1:'personal direction',2:'revenue and reserves',3:'product skills, sales and communication',4:'home base and infrastructure',5:'strategy and product creation',6:'operations, service and competition',7:'clients and partnerships',8:'shared money and risk',9:'mentors, learning and expansion',10:'execution and reputation',11:'gains and networks',12:'expenses and behind-the-scenes work'};
const NODE_THEMES = ['','personal goals','money and family','learning and communication','home life','creative projects and children','work routines','partnerships','shared resources','travel and learning','career','friendships and group projects','rest and spending'];

const LOVE_THEMES = {
  3: 'make room for regular conversations and follow through on small promises',
  5: 'make time for dates or activities you genuinely enjoy together',
  7: 'talk about what you both want from the relationship',
  9: 'look for common ground in values, learning, travel or future plans',
  11: 'make time for friendships and activities where you can get to know people gradually'
};

const MARRIAGE_OUTLOOK = /\b(?:will|can|could)\s+(?:(?:my|our|the|this)\s+)?marriage\b[^.!?]{0,45}\b(?:last|sustain|survive|work|recover|end|fall apart)\b/i;

export function personalRelationshipReply(question, history = []) {
  const unhappy = /\b(?:unhappy|not happy|miserable|struggling)\s+(?:with|in)\s+(?:(?:my|our|the)\s+)?(?:marriage|relationship)\b/i.test(question)
    || /\b(?:i(?:['’]m| am)|am) married\b[^.!?]*\b(?:unhappy|not happy|miserable)\b/i.test(question);
  const outsideRelationship = /\b(?:(?:having|i have) (?:(?:a|an|some|a few|few|several) )?affairs?|i(?:['’]m| am| have been) (?:cheating|seeing someone else))\b/i.test(question);
  const lastQuestion = history.findLast(item => item?.role === 'user')?.content ?? '';
  const marriageContext = MARRIAGE_OUTLOOK.test(lastQuestion) ||
    /\b(?:marriage|married|wife|husband|spouse)\b/i.test(lastQuestion);
  const aboutMarriage = marriageContext || /\b(?:my|our) (?:marriage|wife|husband|spouse)\b/i.test(question);
  const stillTalk = /\b(?:still|do)\s+(?:talk|communicate)\b|\b(?:talk|talking|communicate|communicating)\s+(?:with|to)\s+each other\b/i.test(question)
    && !/\b(?:don['’]t|do not|never|not|no longer)\s+(?:still\s+)?(?:talk|communicat)/i.test(question);
  const liveTogether = /\b(?:live|living|stay(?:ing)?)\s+(?:together|in the same (?:home|house))\b/i.test(question)
    && !/\b(?:don['’]t|do not|not|no longer)\s+(?:live|living|stay|staying)\b/i.test(question);
  if (aboutMarriage && (stillTalk || liveTogether)) {
    const fact = stillTalk && liveTogether ? 'You’re still living together and talking' :
      stillTalk ? 'You’re still talking' : 'You’re still living together';
    return `${fact}. Whether the marriage can improve depends in part on whether both of you want to rebuild it and can talk honestly about what has changed.\n\n${stillTalk
      ? 'When you talk, is it mostly about day-to-day things, or can you also talk openly about how you both feel?'
      : 'Have you been able to talk openly about whether you both want to work on the marriage?'}`;
  }
  if (!unhappy && !outsideRelationship) {
    if (MARRIAGE_OUTLOOK.test(question)) return 'A horoscope can offer a way to reflect on relationship patterns. Whether your marriage can recover depends on what’s happening between you and what each of you wants.\n\nWhat has changed most between you lately?';
    return null;
  }

  const opening = unhappy
    ? 'It sounds like you’re unhappy in your marriage. Start by naming what feels missing: affection, trust, or the ability to talk honestly.'
    : 'You’ve said you’re involved with someone outside your relationship. It may help to think about what you’re looking for from that connection.';
  const agreements = outsideRelationship
    ? 'If the outside relationships go beyond what you and your spouse agreed to, consider pausing them while you decide what you want. When it’s safe to talk, be honest about where things stand so your spouse can make their own decisions too.'
    : 'If it feels safe, tell your spouse one specific thing you miss and ask how they’ve been feeling. Their response can help you decide whether you both want to work on it.';
  return `${opening} ${agreements}\n\nWhat feels more urgent to figure out: what would need to change, or whether you want to stay?`;
}

function relationshipReply(chart) {
  const partnership = chartHouse(chart, 7);
  const lord = chartPlanet(chart, partnership?.lord);
  if (!partnership || !lord?.house) return 'I need a complete birth chart to give you a personal relationship reading. For now, try telling the other person what you want and asking what they want in return.';
  const theme = LOVE_THEMES[lord.house];
  const lead = theme
    ? `In your birth chart, ${lord.planet} governs partnerships. The way it’s placed suggests a connection has more room to grow when you ${theme}.`
    : `Over this period, pay attention to whether you can make plans together and keep them. Your partnership planet is ${lord.planet}. Its placement offers a point for reflection about what you need from a relationship.`;

  const checkpoints = (chart.transit_snapshots ?? []).flatMap(snapshot => {
    const date = new Date(snapshot.as_of ?? '');
    const venus = snapshot.planets?.find(planet => planet.planet === 'Venus');
    const focus = LOVE_THEMES[venus?.house];
    if (!focus || Number.isNaN(date.getTime())) return [];
    const label = date.toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric', timeZone:'Asia/Kolkata' });
    return [{ label, focus }];
  }).slice(0, 3);
  const grouped = new Map();
  for (const { label, focus } of checkpoints) grouped.set(focus, [...(grouped.get(focus) ?? []), label]);
  const timing = [...grouped].map(([focus, dates]) => `On ${dates.join(' and ')}, the Venus reading suggests you ${focus}.`);
  if (timing.length) timing.push('These are individual dates. The periods between them would need a fuller timing calculation.');
  return [lead, ...timing, 'If you’re single, look for someone who follows through after the first few conversations. If you’re with someone, choose one shared plan and agree on what each of you will do.'].join('\n\n');
}

function businessCheckpoints(chart) {
  const snapshots=chart?.transit_snapshots||[];
  if(!snapshots.length)return 'No verified transit checkpoints were supplied, so I will not invent month-by-month timing.';
  return snapshots.map(snapshot=>{
    const bodies=['Jupiter','Saturn','Rahu'].map(name=>snapshot.planets.find(planet=>planet.planet===name)).filter(Boolean);
    return `${String(snapshot.as_of||'').slice(0,10)}: ${bodies.map(body=>`${body.planet} in natal House ${body.house}, emphasizing ${BUSINESS_THEMES[body.house]||'that life area'}`).join('; ')}`;
  }).join('. ')+'. These are dated checkpoints, not claims that a planet remains there for the whole intervening year.';
}

function businessReply(question, chart) {
  const second=chartHouse(chart,2),third=chartHouse(chart,3),sixth=chartHouse(chart,6),tenth=chartHouse(chart,10),eleventh=chartHouse(chart,11);
  if(!second||!third||!sixth||!tenth||!eleventh)return 'The supplied chart is incomplete, so I cannot responsibly assess business timing yet.';
  const mercury=chartPlanet(chart,'Mercury');
  const tenthLord=chartPlanet(chart,tenth.lord),eleventhLord=chartPlanet(chart,eleventh.lord);
  const periods=chart.current_vimshottari_dasha_levels||[];
  const activeBusiness=periods.filter(period=>[tenth.lord,eleventh.lord,'Mercury','Jupiter','Venus'].includes(period.planet));
  const software=/\b(?:softwares?|apps?|saas|technology|tech|coding|platform)\b/i.test(question);
  const softwareSupport=software&&mercury&&[3,6,10,11].includes(mercury.house);
  const headline=softwareSupport?'Your chart gives moderate-to-strong support for building a software or service business, but rapid expansion should be earned in stages.':'Your chart gives moderate support for business development, with execution and cash discipline more important than rapid expansion.';
  const skillEvidence=mercury?`Mercury is in House ${mercury.house} in ${mercury.sign}, connecting your working style with ${BUSINESS_THEMES[mercury.house]}.`:'';
  const careerEvidence=`The 10th-house lord ${tenth.lord} is in House ${tenthLord?.house || 'unavailable'}, and the 11th-house lord ${eleventh.lord} is in House ${eleventhLord?.house || 'unavailable'}; this links career and gains with ${BUSINESS_THEMES[tenthLord?.house]||'the supplied placements'}.`;
  const dashaEvidence=activeBusiness.length?`The relevant active timing layers are ${activeBusiness.map(periodText).join('; ')}.`:'No business-linked planet is present in the supplied current Dasha levels.';
  return `${headline} ${skillEvidence} ${careerEvidence} The 2nd house of resources contains ${second.occupants.length?second.occupants.join(' and '):'no direct natal planet'}, so pricing, reserves and speech should be handled deliberately rather than emotionally. ${dashaEvidence} ${businessCheckpoints(chart)} For the next year, use three gates: first build a working product, then prove repeat customer demand, and only then expand hiring and fixed costs. The chart supports disciplined product-building more clearly than a large one-step expansion, so scale from measured usage, retention and cash flow—not from prediction alone.`;
}

async function sarvamCompletion(messages, env, fetchImpl, { temperature=.18, maxTokens=900 } = {}) {
  const response = await fetchImpl('https://api.sarvam.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'api-subscription-key': env.SARVAM_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model:'sarvam-105b-conversations', messages, temperature, max_tokens:maxTokens }),
    signal: AbortSignal.timeout(45_000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error('Rishi Dev is temporarily unavailable. Please try again shortly.');
  const reply = data?.choices?.[0]?.message?.content;
  if (typeof reply !== 'string' || !reply.trim()) throw new Error('Rishi Dev could not prepare an answer. Please try again.');
  return cleanReply(reply);
}

export function meeraConfigured(env = process.env) {
  return Boolean(env.CLAUDE_API_KEY?.trim() || env.ANTHROPIC_API_KEY?.trim());
}

export async function createMeeraReply({ question, chart, history = [], language = chatLanguage(null, question) }, env = process.env, fetchImpl = fetch) {
  const key = env.CLAUDE_API_KEY?.trim() || env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new Error('Meera is not configured yet.');
  const system = `You are Meera, Astrovaish’s female AI Vedic astrologer. Be warm, direct and specific. ${chatLanguageInstruction(language)} Aim for 110–170 words in short plain-text paragraphs.
When a user shares something personal, acknowledge what they said first and offer practical options. Never infer anyone’s feelings, behavior, diagnosis, or future decisions from a horoscope. Distinguish the chart interpretation from practical choices.
For a personal follow-up, start from the specific detail the user just clarified. Give one practical takeaway in one or two short paragraphs. Ask at most one question, only if its answer would change your guidance. Never ask for something the user has just answered. If they ask whether a marriage will last, explain what their specific situation tells you and what still depends on both partners’ choices.
Use only the supplied chart for astrological facts. Mention at most two facts unless asked for details. Keep Dasha labels and dates exact. Dated transits are individual checkpoints, never proof of an entire interval. Do not invent a Dosha, placement, event, or guarantee. The absence of planets in a house cannot support a conclusion. If chart data are missing, give useful guidance first and explain the limitation briefly.
Only if asked about worship, use the chart-based temple suggestion supplied below. Keep it optional.
The current question controls the topic. Bring up earlier projects or previous answers only if the user explicitly refers to them or asks a true follow-up. Never retract a prior transit reading just because the current question has a different set of snapshots.
For a dated Rahu–Ketu question, follow the dedicated cycle section and open with what changes in everyday life. Distinguish transit placements from birth placements. For timing, explain what to watch for soon after the shift and use up to two supplied Dasha dates to describe later phases. If there is no usable Dasha schedule, suggest what to watch for over the first few weeks and how to respond as the cycle progresses. Skip generic disclaimers, missing-data commentary, and promises of specific events.

VERIFIED CHART FACTS:
${chart ? verifiedFactSheet(chart) : 'No chart data supplied for this personal disclosure.'}
${chart ? `Temple suggestion: ${weeklyTempleVisit(chart.temple_assessment, language).title}` : ''}`;
  const messages = history.slice(-8).filter(item => ['user', 'assistant'].includes(item?.role) && typeof item.content === 'string')
    .map(({ role, content }) => ({ role, content }));
  messages.push({ role:'user', content:question });
  const response = await fetchImpl('https://api.anthropic.com/v1/messages', {
    method:'POST',
    headers:{ 'x-api-key':key, 'anthropic-version':'2023-06-01', 'Content-Type':'application/json' },
    body:JSON.stringify({ model:env.CLAUDE_MODEL?.trim() || 'claude-sonnet-5-5', max_tokens:1400, system, messages }),
    signal:AbortSignal.timeout(45_000)
  }).catch(() => { throw new Error('Meera is temporarily unavailable. Please try again.'); });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) throw new Error('Meera’s Claude credentials need checking.');
    if (response.status === 429) throw new Error('Meera is receiving too many requests. Please try again shortly.');
    throw new Error('Meera is temporarily unavailable. Please try again.');
  }
  const reply = cleanReply((Array.isArray(data.content) ? data.content : []).filter(block => block.type === 'text')
    .map(block => block.text).join('\n\n'));
  if (!reply) throw new Error('Meera could not prepare an answer. Please try again.');
  return withMeanNodeDates(await ensureChatLanguage(reply, language, env, fetchImpl), chart?.rahu_ketu_cycle?.meanNodeCycle, language);
}

export async function createRishiReply({ question, chart, history = [], language = chatLanguage(null, question) }, env = process.env, fetchImpl = fetch) {
  const inLanguage = reply => ensureChatLanguage(reply, language, env, fetchImpl);
  const personalReply = personalRelationshipReply(question, history);
  if (personalReply && !chart?.rahu_ketu_cycle) return inLanguage(personalReply);
  if (chart?.rahu_ketu_cycle) {
    const { start, rahu, ketu, meanNodeCycle } = chart.rahu_ketu_cycle;
    if (meanNodeCycle && language === 'ta') {
      return withMeanNodeDates(
        `லக்னத்திலிருந்து ராகு ${rahu.ascendantHouse ?? '—'} ஆம் வீட்டிலும், கேது ${ketu.ascendantHouse ?? '—'} ஆம் வீட்டிலும் உள்ளனர். பிறப்பு ராசியிலிருந்து அவை முறையே ${rahu.moonHouse ?? '—'} மற்றும் ${ketu.moonHouse ?? '—'} ஆம் வீடுகள். புதிய முடிவுகளைச் சிறிய அளவில் சோதித்து, அதன் விளைவுகளைப் பார்த்துப் பிறகு அடுத்த கட்டத்திற்குச் செல்லுங்கள்.`,
        meanNodeCycle, language
      );
    }
    const explanation = rahu.moonHouse === 5 && ketu.moonHouse === 11
      ? 'From your birth Moon, Rahu is in the 5th house and Ketu is in the 11th. Put more energy into ideas you want to develop and be more selective about group projects. If a new idea excites you, try a small version first. In a group project, agree who does what and who pays before committing.'
      : `From your birth Moon, Rahu brings more attention to ${NODE_THEMES[rahu.moonHouse] || 'new priorities'}. Ketu suggests reviewing what still serves you around ${NODE_THEMES[ketu.moonHouse] || 'existing commitments'}.`;
    if (meanNodeCycle) {
      const ascendant = rahu.ascendantHouse && ketu.ascendantHouse
        ? `From your ascendant, Rahu is in house ${rahu.ascendantHouse} and Ketu is in house ${ketu.ascendantHouse}. Pay attention to ${NODE_THEMES[rahu.ascendantHouse]} and make time for ${NODE_THEMES[ketu.ascendantHouse]}.\n\n` : '';
      return withMeanNodeDates(await inLanguage(`${ascendant}${explanation}`), meanNodeCycle, language);
    }
    const date = new Date(start).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
    return inLanguage(`Around ${date}, our sidereal calculation places Rahu in ${rahu.sign} and Ketu in ${ketu.sign}. That date is an estimate.\n\n${explanation}`);
  }
  if (/\b(?:temples?|kovils?|koils?|mandirs?|darshan|worship|remed(?:y|ies)|pariharams?|parigarams?|isht[ae]?\s+devat[ae]?)\b|கோ[யவ]ில்|கோயிலு|தரிசனம்|வழிபாடு|பரிகாரம்|இஷ்ட தெய்வம்|मंदिर|मन्दिर|दर्शन|पूजा|इष्ट देव/i.test(question)) {
    const tamil = language === 'ta';
    const visit = weeklyTempleVisit(chart?.temple_assessment, tamil ? 'ta' : 'en');
    const nextStep = tamil
      ? 'உங்கள் வீட்டுக்கு அருகில் உள்ள ஒரு கோயிலைத் தேர்ந்தெடுத்து, திறந்திருக்கும் நேரத்தைச் சரிபார்த்து, வாரம் ஒருமுறை எளிய தரிசனம் செய்யுங்கள்.'
      : 'Pick one temple close to home, check its opening hours, and make a simple darshan once a week.';
    return inLanguage(`${visit.title}\n\n${visit.reason}${visit.mapUrl ? ` ${nextStep}` : ''}`);
  }
  if (/\b(?:dosha|dosh|dosham)\b/i.test(question) && !/\bdasha\b/i.test(question)) return inLanguage(currentDoshaReply(chart));
  if (/\b(?:second|2nd)\s+marriage|\bremarriage\b/i.test(question)) return inLanguage(secondMarriageReply(chart));
  if (/\b(?:business|wealth|software|saas|startup|company|expand|expansion)\b/i.test(question)) return inLanguage(businessReply(question,chart));
  if (/\b(?:love life|romance|romantic (?:life|prospects)|dating|(?:my|our) relationships?)\b/i.test(question)) return inLanguage(relationshipReply(chart));
  if (!env.SARVAM_API_KEY) throw new Error('The Astrovaish AI service is not configured yet.');
  const facts = verifiedFactSheet(chart);
  const system = `You are Rishi Dev, Astrovaish's experienced Vedic astrologer. Give useful, specific readings in plain language for an ordinary person. ${chatLanguageInstruction(language)}

ACCURACY RULES:
- Base every conclusion on VERIFIED CHART FACTS below. You may interpret those facts using established Vedic astrology principles, but never invent a placement, degree, Dasha, transit, date, aspect, event, or certainty.
- Each natal planet appears exactly once. Its supplied house is final. degree_in_sign is already within 0–30 degrees; never present it as an absolute zodiac degree.
- Use the exact supplied Dasha level labels. Never merge or rename levels. For example, never call a Mahadasha/Antardasha pair a "Moon-Jupiter sub-period".
- derived_vedic_chart contains deterministic house lords, occupants, conjunctions, and classical aspects. Treat it as verified input. An empty house is not a reason to refuse a reading: assess its sign, lord, lord placement, aspects, relevant Dasha lords, and transits.
- House occupancy is neutral by itself. Never call a house weak, unsupported, delayed, favourable, or unfavourable merely because its occupants are "none". Never describe a house as empty when occupants are listed.
- Do not use the words "empty", "unoccupied", or "unsupported" for a house in the final answer. When a house has no occupants, discuss its sign, lord, lord placement, and aspects without treating absence as evidence.
- A planet occupies exactly one supplied natal house. Never place the same planet in another house. A planet is "active in Dasha" only when it is explicitly listed under CURRENT VIMSHOTTARI DASHA LEVELS.
- transit_snapshots are separate from natal planets and are labelled by date. Compare them to the natal houses to explain changing phases. If absent, limit timing claims to supplied Dasha dates.
- A transit snapshot proves a position only on its labelled date. Never claim that a planet enters, moves through, shifts, or remains in a sign for a span of months from isolated snapshots. Describe each snapshot by its exact date.
- For a long-range reading, use the verified Antardasha schedule for intervals and the transit checkpoints only for individual dates.
- Answer the actual question in the first two sentences. Use a clear judgement such as low, moderate, or strong astrological indication when the user asks about a possibility. Never hide the conclusion behind disclaimers.
- For marriage questions, examine the 7th house, 7th lord, Venus, Jupiter, relationship-relevant aspects, Dasha support, and supplied transits. For a second-marriage question, also consider the 2nd house of family continuity and the 9th house used by some Vedic traditions for a later union. A second marriage is not confirmed or denied by an empty or occupied 7th house alone.
- For business and wealth, examine the 2nd, 6th, 10th, and 11th houses and their lords, relevant planets, Dasha support, and supplied transits. For a multi-year question, divide the answer into meaningful time phases from the dated snapshots.
- Mention only the chart factors needed to justify the conclusion; do not dump all placements or all five Dasha layers.
- Do not begin with "astrology cannot know" or repeatedly say data is unavailable. If an important input is absent, say what can still be concluded, then name the limitation once at the end in one short sentence.
- Never diagnose or name Kaal Sarp, Manglik, Graha Dosha, Pitru Dosha, Nadi Dosha, or any other Dosha unless that exact screening result appears in VERIFIED CHART FACTS.
- Give practical guidance tied to the reading, but do not guarantee outcomes, frighten the user, diagnose health conditions, or give legal, investment, gambling, or medical instructions.
- Leave temple, deity and worship-day recommendations to the dedicated chart assessment. Do not repeat earlier recommendations from chat history.
- Return plain text only. Do not use Markdown symbols such as asterisks, hashes, underscores, backticks, or tables. Avoid repetitive generic advice.

VERIFIED CHART FACTS:
${facts}`;
  const messages = [
    { role: 'system', content: system },
    ...history.slice(-8).filter(item => ['user', 'assistant'].includes(item?.role) && typeof item?.content === 'string' && !item.content.startsWith('Earlier advice (superseded).')),
    { role: 'user', content: question }
  ];
  const draft = await sarvamCompletion(messages, env, fetchImpl);
  const audit = `You are the final factual editor for a Vedic astrology answer. Rewrite the draft so every factual statement is supported by the fact sheet. Preserve a useful direct conclusion and practical guidance, but remove every unsupported claim. ${chatLanguageInstruction(language)}

NON-NEGOTIABLE CHECKS:
- Never use an unoccupied house as positive or negative evidence. Do not use the words empty, unoccupied, or unsupported for a house.
- A planet occupies only the natal house stated in the fact sheet. Do not move it to another house.
- Call a planet active in Dasha only if it is listed in the Dasha section.
- A dated transit snapshot proves only that date. Do not claim a planet enters, stays, moves through, or shifts across a longer period.
- Do not invent a Dosha, divisional-chart result, aspect, conjunction, date, event, or guarantee.
- Remove temple, deity and worship-day recommendations from general answers.
- Do not repeat disclaimers. Put at most one short limitation sentence at the end.
- Return plain text only, without Markdown.

USER QUESTION:
${question}

VERIFIED FACT SHEET:
${facts}

DRAFT TO CORRECT:
${draft}`;
  return inLanguage(await sarvamCompletion([{ role:'system', content:audit }, { role:'user', content:'Return the corrected final answer only.' }], env, fetchImpl, { temperature:.05, maxTokens:900 }));
}
