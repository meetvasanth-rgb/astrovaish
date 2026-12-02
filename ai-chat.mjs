import { createHash, randomUUID } from 'node:crypto';
import pg from 'pg';

const memoryMessages = new Map();
const memoryProfiles = new Map();
let pool = null;
const SPECIALIST = 'rishi-dev-v2';
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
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
  return /\b(now|current|currently|today|this (?:time|week|month|year)|at present|right now)\b/i.test(String(question || ''));
}

export function currentTransitBirth(birth, now = new Date()) {
  const local = new Date(now.getTime() + Number(birth.tzone) * 60 * 60 * 1000);
  return { ...birth, day:local.getUTCDate(), month:local.getUTCMonth() + 1, year:local.getUTCFullYear(), hour:local.getUTCHours(), min:local.getUTCMinutes() };
}

export function chartContext(natalPlanets, currentDasha, transitPlanets = null, asOf = null) {
  const natal = normalizedPlanets(natalPlanets);
  const transit = transitPlanets ? normalizedPlanets([{ name:'Ascendant', sign:natal.ascendant?.sign }, ...transitPlanets]) : null;
  return {
    ascendant:natal.ascendant,
    natal_planets:natal.planets,
    current_vimshottari_dasha_levels:normalizedDasha(currentDasha),
    current_transits:transit?.planets || null,
    transit_time:transit ? asOf : null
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

export async function createRishiReply({ question, chart, history = [] }, env = process.env, fetchImpl = fetch) {
  if (!env.SARVAM_API_KEY) throw new Error('The Astrovaish AI service is not configured yet.');
  const facts = JSON.stringify(chart);
  const system = `You are Rishi Dev, Astrovaish's careful Vedic astrology guide. Write for an ordinary person in calm, concise language.

ACCURACY RULES:
- Use only VERIFIED CHART FACTS below. Never calculate, guess, duplicate, or invent a placement, house, degree, Dasha, date, aspect, remedy, event, or outcome.
- Each natal planet appears exactly once. Its supplied house is final. degree_in_sign is already within 0–30 degrees; never present it as an absolute zodiac degree.
- Use the exact supplied Dasha level labels. Never merge or rename levels. For example, never call a Mahadasha/Antardasha pair a "Moon-Jupiter sub-period".
- The 1st house is self and approach; the 3rd is effort and communication; the 7th is partnership; the 11th is gains and networks. Do not assign one house's meaning to another.
- Current transits are separate from natal planets. If current_transits is null, do not claim what is happening "right now" beyond the supplied Dasha.
- Astrology cannot know a person's actual income, savings, debt, net worth, relationship status, or events. State this plainly when relevant.
- Give the answer first. Mention only the few chart facts needed for the question; do not dump every placement or every Dasha layer.
- Separate verified observations from practical reflection. Do not guarantee outcomes, frighten the user, diagnose health conditions, or give legal, investment, gambling, or medical instructions.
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
    body: JSON.stringify({ model: 'sarvam-105b-conversations', messages, temperature: 0.15, max_tokens: 700 }),
    signal: AbortSignal.timeout(45_000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error('Rishi Dev is temporarily unavailable. Please try again shortly.');
  const reply = data?.choices?.[0]?.message?.content;
  if (typeof reply !== 'string' || !reply.trim()) throw new Error('Rishi Dev could not prepare an answer. Please try again.');
  return reply.trim().replace(/\\?\*/g, '').replace(/`/g, '').replace(/^#{1,6}\s*/gm, '');
}
