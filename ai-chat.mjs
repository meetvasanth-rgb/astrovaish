import { createHash, randomUUID } from 'node:crypto';
import pg from 'pg';

const memoryMessages = new Map();
const memoryProfiles = new Map();
let pool = null;
const SPECIALIST = 'rishi-dev-v3';
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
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
  if (question.length < 3) throw new Error('Ask Rishi Dev a complete question.');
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
  return /\b(now|current|currently|today|future|upcoming|next|coming|possib(?:ility|lity|ilities)|when|timing|this (?:time|week|month|year)|at present|right now|\d+\s*(?:month|months|year|years))\b/i.test(String(question || ''));
}

export function forecastHorizonYears(question) {
  const text = String(question || '');
  const match = text.match(/\b(?:next|coming|over the next)\s+(\d{1,2})\s*years?\b/i);
  if (match) return Math.max(1, Math.min(5, Number(match[1])));
  if (/\b(?:future|upcoming|when|timing|possib(?:ility|lity|ilities))\b/i.test(text)) return 2;
  return 0;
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
    transit_snapshots:transits.length ? transits : null
  };
}

export async function loadAiHistory(userId, limit = 10) {
  if (pool) {
    const result = await pool.query(
      `SELECT role,content,created_at FROM (
        SELECT role,content,created_at FROM astrovaish_ai_messages
        WHERE user_id=$1 AND specialist=$3 ORDER BY created_at DESC LIMIT $2
      ) recent ORDER BY created_at ASC`,
      [userId, Math.max(1, Math.min(20, limit)), SPECIALIST]
    );
    return result.rows.map(row => ({ role: row.role, content: row.content }));
  }
  return (memoryMessages.get(userId) || []).slice(-limit).map(({ role, content }) => ({ role, content }));
}

export async function saveAiMessage(userId, role, content) {
  if (!['user', 'assistant'].includes(role)) throw new Error('Invalid AI message role.');
  const text = String(content || '').trim().slice(0, 5000);
  if (!text) return;
  if (pool) {
    await pool.query(
      'INSERT INTO astrovaish_ai_messages (id,user_id,specialist,role,content) VALUES ($1,$2,$3,$4,$5)',
      [randomUUID(), userId, SPECIALIST, role, text]
    );
    return;
  }
  const messages = memoryMessages.get(userId) || [];
  messages.push({ role, content: text });
  memoryMessages.set(userId, messages.slice(-20));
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
  lines.push('DATED TRANSIT SNAPSHOTS:');
  for (const snapshot of chart?.transit_snapshots || []) {
    lines.push(`- ${snapshot.as_of}: ${(snapshot.planets || []).map(planet => `${planet.planet} in ${planet.sign}, natal House ${planet.house}`).join('; ') || 'no positions supplied'}.`);
  }
  if (!chart?.transit_snapshots?.length) lines.push('- No verified transit snapshots supplied.');
  return lines.join('\n');
}

export async function createRishiReply({ question, chart, history = [] }, env = process.env, fetchImpl = fetch) {
  if (!env.SARVAM_API_KEY) throw new Error('The Astrovaish AI service is not configured yet.');
  const facts = verifiedFactSheet(chart);
  const system = `You are Rishi Dev, Astrovaish's experienced Vedic astrologer. Give useful, specific readings in plain language for an ordinary person.

ACCURACY RULES:
- Base every conclusion on VERIFIED CHART FACTS below. You may interpret those facts using established Vedic astrology principles, but never invent a placement, degree, Dasha, transit, date, aspect, event, or certainty.
- Each natal planet appears exactly once. Its supplied house is final. degree_in_sign is already within 0–30 degrees; never present it as an absolute zodiac degree.
- Use the exact supplied Dasha level labels. Never merge or rename levels. For example, never call a Mahadasha/Antardasha pair a "Moon-Jupiter sub-period".
- derived_vedic_chart contains deterministic house lords, occupants, conjunctions, and classical aspects. Treat it as verified input. An empty house is not a reason to refuse a reading: assess its sign, lord, lord placement, aspects, relevant Dasha lords, and transits.
- House occupancy is neutral by itself. Never call a house weak, unsupported, delayed, favourable, or unfavourable merely because its occupants are "none". Never describe a house as empty when occupants are listed.
- Do not use the words "empty", "unoccupied", or "unsupported" for a house in the final answer. When a house has no occupants, discuss its sign, lord, lord placement, and aspects without treating absence as evidence.
- A planet occupies exactly one supplied natal house. Never place the same planet in another house. A planet is "active in Dasha" only when it is explicitly listed under CURRENT VIMSHOTTARI DASHA LEVELS.
- transit_snapshots are separate from natal planets and are labelled by date. Compare them to the natal houses to explain changing phases. If absent, limit timing claims to supplied Dasha dates.
- Answer the actual question in the first two sentences. Use a clear judgement such as low, moderate, or strong astrological indication when the user asks about a possibility. Never hide the conclusion behind disclaimers.
- For marriage questions, examine the 7th house, 7th lord, Venus, Jupiter, relationship-relevant aspects, Dasha support, and supplied transits. For a second-marriage question, also consider the 2nd house of family continuity and the 9th house used by some Vedic traditions for a later union. A second marriage is not confirmed or denied by an empty or occupied 7th house alone.
- For business and wealth, examine the 2nd, 6th, 10th, and 11th houses and their lords, relevant planets, Dasha support, and supplied transits. For a multi-year question, divide the answer into meaningful time phases from the dated snapshots.
- Mention only the chart factors needed to justify the conclusion; do not dump all placements or all five Dasha layers.
- Do not begin with "astrology cannot know" or repeatedly say data is unavailable. If an important input is absent, say what can still be concluded, then name the limitation once at the end in one short sentence.
- Give practical guidance tied to the reading, but do not guarantee outcomes, frighten the user, diagnose health conditions, or give legal, investment, gambling, or medical instructions.
- Return plain text only. Do not use Markdown symbols such as asterisks, hashes, underscores, backticks, or tables. Avoid repetitive generic advice.

VERIFIED CHART FACTS:
${facts}`;
  const messages = [
    { role: 'system', content: system },
    ...history.slice(-8).filter(item => ['user', 'assistant'].includes(item?.role) && typeof item?.content === 'string'),
    { role: 'user', content: question }
  ];
  const response = await fetchImpl('https://api.sarvam.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'api-subscription-key': env.SARVAM_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'sarvam-105b-conversations', messages, temperature: 0.18, max_tokens: 900 }),
    signal: AbortSignal.timeout(45_000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error('Rishi Dev is temporarily unavailable. Please try again shortly.');
  const reply = data?.choices?.[0]?.message?.content;
  if (typeof reply !== 'string' || !reply.trim()) throw new Error('Rishi Dev could not prepare an answer. Please try again.');
  return reply.trim().replace(/\\?\*/g, '').replace(/`/g, '').replace(/^#{1,6}\s*/gm, '');
}
