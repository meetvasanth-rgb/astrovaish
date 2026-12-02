import { randomUUID } from 'node:crypto';
import pg from 'pg';

const memoryMessages = new Map();
let pool = null;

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
  `);
}

export function cleanAiQuestion(value) {
  const question = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (question.length < 3) throw new Error('Ask Rishi Dev a complete question.');
  if (question.length > 600) throw new Error('Keep your question under 600 characters.');
  return question;
}

function compactPlanet(planet) {
  const allowed = ['name', 'sign', 'house', 'fullDegree', 'normDegree', 'nakshatra', 'nakshatra_lord', 'nakshatra_pad', 'isRetro'];
  return Object.fromEntries(allowed.flatMap(key => planet?.[key] === undefined ? [] : [[key, planet[key]]]));
}

export function chartContext(natalPlanets, currentDasha) {
  return {
    natal_planets: Array.isArray(natalPlanets) ? natalPlanets.map(compactPlanet) : [],
    current_vimshottari_dasha: currentDasha && typeof currentDasha === 'object' ? currentDasha : null
  };
}

export async function loadAiHistory(userId, limit = 10) {
  if (pool) {
    const result = await pool.query(
      `SELECT role,content,created_at FROM (
        SELECT role,content,created_at FROM astrovaish_ai_messages
        WHERE user_id=$1 AND specialist='rishi-dev' ORDER BY created_at DESC LIMIT $2
      ) recent ORDER BY created_at ASC`,
      [userId, Math.max(1, Math.min(20, limit))]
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
      [randomUUID(), userId, 'rishi-dev', role, text]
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
  const system = `You are Rishi Dev, Astrovaish's Vedic astrology guide. Explain in clear, calm language for an ordinary person. Every astrological claim must be supported by the VERIFIED CHART FACTS below. Never calculate, guess, or invent a planet, house, nakshatra, degree, Dasha, date, remedy, or future event. If the facts do not support an answer, say what additional calculation is needed. Separate what the chart shows from practical reflection. Do not guarantee outcomes, frighten the user, diagnose health conditions, or provide legal, investment, gambling, or medical instructions. Keep the answer focused and avoid repeating generic advice.\n\nVERIFIED CHART FACTS:\n${facts}`;
  const messages = [
    { role: 'system', content: system },
    ...history.slice(-8).filter(item => ['user', 'assistant'].includes(item?.role) && typeof item?.content === 'string'),
    { role: 'user', content: question }
  ];
  const response = await fetchImpl('https://api.sarvam.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'api-subscription-key': env.SARVAM_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'sarvam-105b-conversations', messages, temperature: 0.35, max_tokens: 900 }),
    signal: AbortSignal.timeout(45_000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error('Rishi Dev is temporarily unavailable. Please try again shortly.');
  const reply = data?.choices?.[0]?.message?.content;
  if (typeof reply !== 'string' || !reply.trim()) throw new Error('Rishi Dev could not prepare an answer. Please try again.');
  return reply.trim();
}
