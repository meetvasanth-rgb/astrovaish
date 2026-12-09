import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import pg from 'pg';

const scrypt = promisify(scryptCallback);
const SESSION_DAYS = 30;
const memoryUsers = new Map();
const memorySessions = new Map();
const memoryUsage = new Map();
const memoryBirthProfiles = new Map();
const memoryKundlis = new Map();
const memoryReplyReports = new Map();
let pool = null;

export function rememberPasswordlessUser(user) {
  const stored = { ...user, passwordHash: null, passwordSalt: null };
  memoryUsers.set(stored.email || `phone:${stored.phone}`, stored);
  return stored;
}

function normaliseEmail(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180) throw new Error('Enter a valid email address.');
  return email;
}

function cleanName(value) {
  const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 2 || name.length > 80) throw new Error('Enter your name.');
  return name;
}

async function passwordRecord(password, salt = randomBytes(16).toString('hex')) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) throw new Error('Use a password with at least 8 characters.');
  const hash = await scrypt(password, salt, 64);
  return { salt, hash: Buffer.from(hash).toString('hex') };
}

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

export async function initialiseAccounts(env = process.env) {
  if (!env.DATABASE_URL || pool) return;
  pool = new pg.Pool({ connectionString: env.DATABASE_URL, ssl: env.RAILWAY_ENVIRONMENT ? { rejectUnauthorized: false } : undefined, max: 5 });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS astrovaish_users (
      id text PRIMARY KEY,
      name text NOT NULL,
      email text UNIQUE NOT NULL,
      password_hash text NOT NULL,
      password_salt text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS astrovaish_sessions (
      token_hash text PRIMARY KEY,
      user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      expires_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS astrovaish_sessions_user_id ON astrovaish_sessions(user_id);
    CREATE TABLE IF NOT EXISTS astrovaish_usage (
      user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      feature text NOT NULL,
      usage_date date NOT NULL,
      count integer NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, feature, usage_date)
    );
    CREATE TABLE IF NOT EXISTS astrovaish_birth_profiles (
      user_id text PRIMARY KEY REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      profile jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS astrovaish_kundlis (
      user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      language text NOT NULL CHECK(language IN ('source','source-hi','en','ta','hi')),
      identity text NOT NULL,
      id text NOT NULL,
      pdf bytea NOT NULL,
      pages integer NOT NULL,
      PRIMARY KEY(user_id,language)
    );
    CREATE TABLE IF NOT EXISTS astrovaish_reply_reports (
      id text PRIMARY KEY,
      user_id text REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      source text NOT NULL,
      reason text NOT NULL,
      excerpt text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      reviewed_at timestamptz
    );
    CREATE INDEX IF NOT EXISTS astrovaish_reply_reports_created
      ON astrovaish_reply_reports (created_at);
    CREATE TABLE IF NOT EXISTS astrovaish_processor_refs (
      user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      provider text NOT NULL,
      reference text NOT NULL,
      PRIMARY KEY (user_id, provider, reference)
    );
    CREATE TABLE IF NOT EXISTS astrovaish_processor_deletions (
      provider text NOT NULL,
      reference text NOT NULL,
      requested_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (provider, reference)
    );
  `);
  const purge = () => pool.query("DELETE FROM astrovaish_reply_reports WHERE created_at < now() - interval '90 days'");
  await purge();
  setInterval(() => purge().catch(error => console.error('Reply report cleanup failed:', error.code)), 86_400_000).unref();
}

export async function saveReplyReport({ userId, source, reason, excerpt }) {
  const id = randomUUID();
  if (pool) {
    await pool.query(`
      INSERT INTO astrovaish_reply_reports (id,user_id,source,reason,excerpt)
      VALUES ($1,$2,$3,$4,$5)
    `, [id,userId,source,reason,excerpt]);
  } else {
    if (memoryReplyReports.size >= 500) memoryReplyReports.delete(memoryReplyReports.keys().next().value);
    memoryReplyReports.set(id, { userId, source, reason, excerpt });
  }
  return id;
}

export async function rememberProcessorReference(userId, provider, reference) {
  if (!pool || typeof reference !== 'string' || !reference || reference.length > 2048) return;
  await pool.query(`
    INSERT INTO astrovaish_processor_refs (user_id, provider, reference) VALUES ($1,$2,$3)
    ON CONFLICT DO NOTHING
  `, [userId,provider,reference]);
}

export async function deleteAccount(user) {
  if (pool) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT id FROM astrovaish_users WHERE id=$1 FOR UPDATE', [user.id]);
      await client.query(`
        INSERT INTO astrovaish_processor_deletions (provider, reference)
        SELECT provider, reference FROM astrovaish_processor_refs WHERE user_id=$1
        UNION
        SELECT 'astrologyapi-chat', session_id FROM astrovaish_astro_chat_sessions WHERE user_id=$1
        ON CONFLICT DO NOTHING
      `, [user.id]);
      await client.query('DELETE FROM astrovaish_otp_challenges WHERE contact = ANY($1::text[])',
        [[user.email,user.phone].filter(Boolean)]);
      await client.query('DELETE FROM astrovaish_users WHERE id=$1', [user.id]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    return;
  }
  for (const [key, record] of memoryUsers) if (record.id === user.id) memoryUsers.delete(key);
  for (const [key, session] of memorySessions) if (session.userId === user.id) memorySessions.delete(key);
  for (const key of memoryUsage.keys()) if (key.startsWith(`${user.id}|`)) memoryUsage.delete(key);
  for (const [key, report] of memoryReplyReports) if (report.userId === user.id) memoryReplyReports.delete(key);
  memoryBirthProfiles.delete(user.id);
  memoryKundlis.delete(user.id);
}

export async function loadKundli(userId,language,filter={}) {
  if(pool){
    const result=await pool.query(
      `SELECT id,identity,pages,${filter.metadata?'NULL AS pdf':'pdf'} FROM astrovaish_kundlis
       WHERE user_id=$1 AND language=$2 AND ($3::text IS NULL OR identity=$3) AND ($4::text IS NULL OR id=$4)`,
      [userId,language,filter.identity??null,filter.id??null]
    );
    return result.rows[0]??null;
  }
  const report=memoryKundlis.get(userId)?.get(language);
  if(!report||(filter.identity&&filter.identity!==report.identity)||(filter.id&&filter.id!==report.id))return null;
  return report;
}

export async function saveKundli(userId,language,{identity,id,pdf,pages}) {
  if(pool){
    await pool.query(
      `INSERT INTO astrovaish_kundlis(user_id,language,identity,id,pdf,pages) VALUES($1,$2,$3,$4,$5,$6)
       ON CONFLICT(user_id,language) DO UPDATE SET identity=EXCLUDED.identity,id=EXCLUDED.id,pdf=EXCLUDED.pdf,pages=EXCLUDED.pages`,
      [userId,language,identity,id,pdf,pages]
    );
    return;
  }
  const reports=memoryKundlis.get(userId)??new Map();
  reports.set(language,{identity,id,pdf,pages});
  memoryKundlis.set(userId,reports);
}

export async function loadBirthProfile(userId) {
  if (pool) {
    const result=await pool.query('SELECT profile FROM astrovaish_birth_profiles WHERE user_id=$1',[userId]);
    return result.rowCount ? result.rows[0].profile : null;
  }
  return memoryBirthProfiles.get(userId)||null;
}

export async function saveBirthProfile(userId, profile) {
  const value=JSON.parse(JSON.stringify(profile));
  if (pool) await pool.query(`INSERT INTO astrovaish_birth_profiles (user_id,profile) VALUES ($1,$2::jsonb)
    ON CONFLICT (user_id) DO UPDATE SET profile=EXCLUDED.profile,updated_at=now()`,[userId,JSON.stringify(value)]);
  else memoryBirthProfiles.set(userId,value);
  return value;
}

export async function registerUser({ name, email, password }) {
  const user = { id: randomUUID(), name: cleanName(name), email: normaliseEmail(email) };
  const record = await passwordRecord(password);
  if (pool) {
    try {
      await pool.query('INSERT INTO astrovaish_users (id,name,email,password_hash,password_salt) VALUES ($1,$2,$3,$4,$5)', [user.id, user.name, user.email, record.hash, record.salt]);
    } catch (error) {
      if (error.code === '23505') throw new Error('An account already exists for this email.');
      throw error;
    }
  } else {
    if (memoryUsers.has(user.email)) throw new Error('An account already exists for this email.');
    memoryUsers.set(user.email, { ...user, passwordHash: record.hash, passwordSalt: record.salt });
  }
  return user;
}

export async function verifyUser({ email, password }) {
  const cleanEmail = normaliseEmail(email);
  let record;
  if (pool) {
    const result = await pool.query('SELECT id,name,email,password_hash,password_salt FROM astrovaish_users WHERE email=$1', [cleanEmail]);
    if (result.rowCount) record = { id: result.rows[0].id, name: result.rows[0].name, email: result.rows[0].email, passwordHash: result.rows[0].password_hash, passwordSalt: result.rows[0].password_salt };
  } else record = memoryUsers.get(cleanEmail);
  if (!record || typeof password !== 'string') throw new Error('Email or password is incorrect.');
  const candidate = await passwordRecord(password, record.passwordSalt);
  const expected = Buffer.from(record.passwordHash, 'hex');
  const supplied = Buffer.from(candidate.hash, 'hex');
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) throw new Error('Email or password is incorrect.');
  return { id: record.id, name: record.name, email: record.email };
}

export async function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  const hash = tokenHash(token);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  if (pool) {
    await pool.query('DELETE FROM astrovaish_sessions WHERE expires_at < now()');
    await pool.query('INSERT INTO astrovaish_sessions (token_hash,user_id,expires_at) VALUES ($1,$2,$3)', [hash, userId, expiresAt]);
  } else memorySessions.set(hash, { userId, expiresAt });
  return { token, expiresAt };
}

function cookieValue(req) {
  const header = req.headers?.cookie || '';
  const match = header.split(';').map(part => part.trim()).find(part => part.startsWith('astrovaish_session='));
  if (!match) return '';
  try { return decodeURIComponent(match.slice('astrovaish_session='.length)); }
  catch { return ''; }
}

export async function userFromRequest(req) {
  const token = cookieValue(req);
  if (!token) return null;
  const hash = tokenHash(token);
  if (pool) {
    const result = await pool.query(`SELECT u.id,u.name,u.email,u.phone FROM astrovaish_sessions s JOIN astrovaish_users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()`, [hash]);
    return result.rowCount ? result.rows[0] : null;
  }
  const session = memorySessions.get(hash);
  if (!session || session.expiresAt < new Date()) { memorySessions.delete(hash); return null; }
  return [...memoryUsers.values()].find(user => user.id === session.userId) || null;
}

export async function deleteSession(req) {
  const token = cookieValue(req);
  if (!token) return;
  const hash = tokenHash(token);
  if (pool) await pool.query('DELETE FROM astrovaish_sessions WHERE token_hash=$1', [hash]);
  else memorySessions.delete(hash);
}

export function sessionCookie(token, expiresAt, secure = false) {
  return `astrovaish_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Expires=${expiresAt.toUTCString()}${secure ? '; Secure' : ''}`;
}

export function clearSessionCookie(secure = false) {
  return `astrovaish_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`;
}

export function usingPersistentAccounts() { return Boolean(pool); }

export async function consumeUsage(userId, feature, limit) {
  const date = new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
  if (pool) {
    const result = await pool.query(`INSERT INTO astrovaish_usage (user_id,feature,usage_date,count) VALUES ($1,$2,$3,1)
      ON CONFLICT (user_id,feature,usage_date) DO UPDATE SET count=astrovaish_usage.count+1 RETURNING count`,[userId,feature,date]);
    if (result.rows[0].count > limit) {
      await pool.query('UPDATE astrovaish_usage SET count=count-1 WHERE user_id=$1 AND feature=$2 AND usage_date=$3',[userId,feature,date]);
      throw new Error(`You have reached today’s ${feature} limit. Please return tomorrow.`);
    }
    return result.rows[0].count;
  }
  const key=`${userId}|${feature}|${date}`; const next=(memoryUsage.get(key)||0)+1;
  if(next>limit) throw new Error(`You have reached today’s ${feature} limit. Please return tomorrow.`);
  memoryUsage.set(key,next); return next;
}
