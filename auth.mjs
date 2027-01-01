import {createFamilyChartStore,familyChartSchema} from './family-chart-store.mjs';
import {migrateLaunchPrices} from './launch-catalog.mjs';
import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import pg from 'pg';
import { createReportPurchaseStore, reportPurchaseSchema } from './report-purchases.mjs';
import { createWalletStore, walletSchema } from './wallet-store.mjs';

const scrypt = promisify(scryptCallback);
const SESSION_DAYS = 30;
export const appDisplayLanguages = ['en','ta','hi','ml','te'];
const memoryUsers = new Map();
const memorySessions = new Map();
const memoryUsage = new Map();
const memoryBirthProfiles = new Map();
const memoryPreferences = new Map();
const memoryKundlis = new Map();
const memoryProfileReports = new Map();
const memoryDoshaScreenings = new Map();
const memoryReplyReports = new Map();
const memoryPrices = new Map();
let pool = null;
export const familyCharts=createFamilyChartStore(()=>pool);
export const reportPurchases = createReportPurchaseStore(() => pool);
export const walletStore = createWalletStore(() => pool);

export function rememberPasswordlessUser(user) {
  memoryUsers.set(user.email || `phone:${user.phone}`, { ...user, passwordHash: null, passwordSalt: null });
}

export function findLocalUserByContact(field, contact) {
  const user = field === 'email' ? memoryUsers.get(contact)
    : [...memoryUsers.values()].find(record => record.phone === contact);
  return user ? {id:user.id,name:user.name,email:user.email,phone:user.phone ?? null} : null;
}

export async function updateVerifiedContact(userId, field, contact, previousContact) {
  if (!['email', 'phone'].includes(field)) throw new Error('Choose email or mobile number.');
  if (pool) {
    try {
      const {rows} = await pool.query(`UPDATE astrovaish_users SET ${field}=$2
        WHERE id=$1 AND ${field} IS NOT DISTINCT FROM $3 RETURNING id,name,email,phone`, [userId,contact,previousContact]);
      if (rows.length) return rows[0];
    } catch (error) {
      if (error.code === '23505') throw new Error('That contact is already linked to another account.');
      throw error;
    }
  } else {
    const entry = [...memoryUsers].find(([, record]) => record.id === userId);
    if (entry && (entry[1][field] ?? null) === previousContact) {
      if (findLocalUserByContact(field, contact)) throw new Error('That contact is already linked to another account.');
      const [key, record] = entry;
      record[field] = contact;
      memoryUsers.delete(key);
      memoryUsers.set(record.email || `phone:${record.phone}`, record);
      return {id:record.id,name:record.name,email:record.email ?? null,phone:record.phone ?? null};
    }
  }
  throw new Error('This contact has changed. Request a new verification code.');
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
    CREATE TABLE IF NOT EXISTS astrovaish_preferences (
      user_id text PRIMARY KEY REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      chart_layout text NOT NULL CHECK(chart_layout IN ('south','north')),
      language text NOT NULL CHECK(language IN ('en','ta','hi','ml','te'))
    );
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'astrovaish_preferences'::regclass
          AND conname = 'astrovaish_preferences_language_check'
          AND pg_get_constraintdef(oid) NOT LIKE '%ml%'
      ) THEN
        ALTER TABLE astrovaish_preferences DROP CONSTRAINT astrovaish_preferences_language_check;
        ALTER TABLE astrovaish_preferences ADD CONSTRAINT astrovaish_preferences_language_check
          CHECK (language IN ('en','ta','hi','ml','te'));
      END IF;
    END $$;
    CREATE TABLE IF NOT EXISTS astrovaish_kundlis (
      user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      language text NOT NULL CHECK(language IN ('source','source-hi','en','ta','hi')),
      identity text NOT NULL,
      id text NOT NULL,
      pdf bytea NOT NULL,
      pages integer NOT NULL,
      PRIMARY KEY(user_id,language)
    );
    ALTER TABLE astrovaish_kundlis ADD COLUMN IF NOT EXISTS subject_name text;
    CREATE TABLE IF NOT EXISTS astrovaish_profile_reports (
      user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      id text NOT NULL,
      type text NOT NULL,
      language text NOT NULL,
      subject_name text NOT NULL,
      pages integer,
      pdf bytea NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY(user_id,id)
    );
    ALTER TABLE astrovaish_profile_reports ADD COLUMN IF NOT EXISTS summary text;
    ALTER TABLE astrovaish_profile_reports ADD COLUMN IF NOT EXISTS findings jsonb;
    CREATE TABLE IF NOT EXISTS astrovaish_prices (
      item text PRIMARY KEY,
      regular_paise integer NOT NULL CHECK (regular_paise >= 0),
      offer_paise integer CHECK (offer_paise >= 0 AND offer_paise < regular_paise)
    );
    ${reportPurchaseSchema}
    ${walletSchema}
    CREATE TABLE IF NOT EXISTS astrovaish_dosha_screenings (
      user_id text PRIMARY KEY REFERENCES astrovaish_users(id) ON DELETE CASCADE,
      birth_hash text NOT NULL,
      statuses jsonb NOT NULL,
      checked_on text NOT NULL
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
  await pool.query(familyChartSchema);
  await migrateLaunchPrices(pool);
  const purge = () => pool.query("DELETE FROM astrovaish_reply_reports WHERE created_at < now() - interval '90 days'");
  await purge();
  setInterval(() => purge().catch(error => console.error('Reply report cleanup failed:', error.code)), 86_400_000).unref();
}

export async function loadPrices(item) {
  if (!pool) return item ? memoryPrices.get(item) : Object.fromEntries(memoryPrices);
  const {rows} = await pool.query(`
    SELECT item, regular_paise AS "regularPaise", offer_paise AS "offerPaise"
    FROM astrovaish_prices WHERE $1::text IS NULL OR item=$1
  `, [item ?? null]);
  if (item) return rows[0];
  return Object.fromEntries(rows.map(row => [row.item,row]));
}

export async function savePrice(item, {regularPaise,offerPaise}) {
  if (!pool) {
    memoryPrices.set(item,{regularPaise,offerPaise});
    return;
  }
  await pool.query(`
    INSERT INTO astrovaish_prices (item,regular_paise,offer_paise)
    VALUES ($1,$2,$3)
    ON CONFLICT (item) DO UPDATE SET regular_paise=EXCLUDED.regular_paise, offer_paise=EXCLUDED.offer_paise
  `, [item,regularPaise,offerPaise]);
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
  familyCharts.forget(user.id);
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
  memoryPreferences.delete(user.id);
  memoryKundlis.delete(user.id);
  memoryProfileReports.delete(user.id);
  reportPurchases.forget(user.id);
  memoryDoshaScreenings.delete(user.id);
}

function doshaBirthHash(birth) {
  const fields = ['day','month','year','hour','min','lat','lon','tzone'];
  return createHash('sha256').update(JSON.stringify(fields.map(key=>birth[key]))).digest('hex');
}

export async function loadDoshaScreening(userId,birth) {
  const hash = doshaBirthHash(birth);
  if (pool) {
    const {rows} = await pool.query(`SELECT statuses,checked_on AS "checkedOn" FROM astrovaish_dosha_screenings
      WHERE user_id=$1 AND birth_hash=$2`,[userId,hash]);
    return rows[0] ?? null;
  }
  const saved = memoryDoshaScreenings.get(userId);
  return saved?.hash===hash ? saved : null;
}

export async function saveDoshaScreening(userId,birth,statuses,checkedOn) {
  const hash = doshaBirthHash(birth);
  if (pool) {
    await pool.query(`INSERT INTO astrovaish_dosha_screenings (user_id,birth_hash,statuses,checked_on)
      VALUES ($1,$2,$3::jsonb,$4) ON CONFLICT (user_id) DO UPDATE SET
      birth_hash=EXCLUDED.birth_hash,statuses=EXCLUDED.statuses,checked_on=EXCLUDED.checked_on`,
    [userId,hash,JSON.stringify(statuses),checkedOn]);
  } else {
    memoryDoshaScreenings.set(userId,{hash,statuses,checkedOn});
  }
}

export async function loadKundli(userId,language,filter={}) {
  if(pool){
    const result=await pool.query(
      `SELECT id,identity,pages,subject_name AS "subjectName",${filter.metadata?'NULL AS pdf':'pdf'} FROM astrovaish_kundlis
       WHERE user_id=$1 AND language=$2 AND ($3::text IS NULL OR identity=$3) AND ($4::text IS NULL OR id=$4)`,
      [userId,language,filter.identity??null,filter.id??null]
    );
    return result.rows[0]??null;
  }
  const report=memoryKundlis.get(userId)?.get(language);
  if(!report||(filter.identity&&filter.identity!==report.identity)||(filter.id&&filter.id!==report.id))return null;
  return report;
}

export async function saveKundli(userId,language,{identity,id,pdf,pages,subjectName=null}) {
  if(pool){
    await pool.query(
      `INSERT INTO astrovaish_kundlis(user_id,language,identity,id,pdf,pages,subject_name) VALUES($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT(user_id,language) DO UPDATE SET identity=EXCLUDED.identity,id=EXCLUDED.id,pdf=EXCLUDED.pdf,pages=EXCLUDED.pages,subject_name=EXCLUDED.subject_name`,
      [userId,language,identity,id,pdf,pages,subjectName]
    );
    return;
  }
  const reports=memoryKundlis.get(userId)??new Map();
  reports.set(language,{identity,id,pdf,pages,subjectName});
  memoryKundlis.set(userId,reports);
}

export async function saveProfileReport(userId, {id,type,language,subjectName,pages=null,pdf,findings=null,replaceAnnual=false,replaceEdition=false}) {
  if (pool) {
    await pool.query(`INSERT INTO astrovaish_profile_reports(user_id,id,type,language,subject_name,pages,pdf,findings)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(user_id,id) DO UPDATE
      SET pdf=EXCLUDED.pdf,pages=EXCLUDED.pages,subject_name=EXCLUDED.subject_name
      WHERE $9 AND EXCLUDED.type IN ('horoscope-2027','vedic-life','wealth','marriage','matching','doshas-remedies') AND astrovaish_profile_reports.type=EXCLUDED.type`,
    [userId,id,type,language,subjectName,pages,pdf,findings,replaceAnnual||replaceEdition]);
    return;
  }
  const reports = memoryProfileReports.get(userId) ?? new Map();
  if (!reports.has(id)||(replaceAnnual||replaceEdition)&&['horoscope-2027','vedic-life','wealth','marriage','matching','doshas-remedies'].includes(type)&&reports.get(id).type===type) reports.set(id,{id,type,language,subjectName,pages,pdf,findings,createdAt:reports.get(id)?.createdAt??new Date()});
  memoryProfileReports.set(userId,reports);
}

export async function listProfileReports(userId) {
  if (pool) {
    const {rows} = await pool.query(`SELECT id,type,language,subject_name AS "subjectName",pages,created_at AS "createdAt"
      FROM astrovaish_profile_reports WHERE user_id=$1 ORDER BY created_at DESC,id`,[userId]);
    return rows;
  }
  return [...(memoryProfileReports.get(userId)?.values() ?? [])].reverse()
    .map(({id,type,language,subjectName,pages,createdAt}) => ({id,type,language,subjectName,pages,createdAt}));
}

export async function loadProfileReport(userId,id,{includePdf=false}={}) {
  if (pool) {
    const {rows} = await pool.query(`SELECT id,type,language,subject_name AS "subjectName",pages,created_at AS "createdAt",summary,findings${includePdf?',pdf':''}
      FROM astrovaish_profile_reports WHERE user_id=$1 AND id=$2`,[userId,id]);
    return rows[0] ?? null;
  }
  const report = memoryProfileReports.get(userId)?.get(id);
  if (!report || includePdf) return report ?? null;
  const {pdf,...metadata} = report;
  return metadata;
}

export async function saveProfileReportSummary(userId,id,summary) {
  if (pool) {
    const {rows} = await pool.query(`UPDATE astrovaish_profile_reports SET summary=COALESCE(summary,$3)
      WHERE user_id=$1 AND id=$2 RETURNING summary`,[userId,id,summary]);
    return rows[0]?.summary ?? null;
  }
  const report = memoryProfileReports.get(userId)?.get(id);
  if (!report) return null;
  report.summary ??= summary;
  return report.summary;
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

export async function loadPreferences(userId) {
  if (!pool) return memoryPreferences.get(userId) ?? null;
  const result = await pool.query('SELECT chart_layout AS "chartLayout",language FROM astrovaish_preferences WHERE user_id=$1',[userId]);
  return result.rows[0] ?? null;
}

export async function savePreferences(userId, {chartLayout,language}) {
  const preferences = {chartLayout,language};
  if (!pool) memoryPreferences.set(userId,preferences);
  else await pool.query(`INSERT INTO astrovaish_preferences (user_id,chart_layout,language) VALUES ($1,$2,$3)
    ON CONFLICT(user_id) DO UPDATE SET chart_layout=EXCLUDED.chart_layout,language=EXCLUDED.language`,[userId,chartLayout,language]);
  return preferences;
}

export async function saveOnboarding(userId, profile, preferences) {
  if (!pool) {
    await saveBirthProfile(userId,profile);
    await savePreferences(userId,preferences);
    const user = [...memoryUsers.values()].find(entry => entry.id === userId);
    if (user) user.name = profile.name;
    return;
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`INSERT INTO astrovaish_birth_profiles (user_id,profile) VALUES ($1,$2::jsonb)
      ON CONFLICT (user_id) DO UPDATE SET profile=EXCLUDED.profile,updated_at=now()`,[userId,JSON.stringify(profile)]);
    await client.query(`INSERT INTO astrovaish_preferences (user_id,chart_layout,language) VALUES ($1,$2,$3)
      ON CONFLICT (user_id) DO UPDATE SET chart_layout=EXCLUDED.chart_layout,language=EXCLUDED.language`,[userId,preferences.chartLayout,preferences.language]);
    await client.query('UPDATE astrovaish_users SET name=$2 WHERE id=$1',[userId,profile.name]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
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

export async function accountStorageHealthy(){if(!pool)return true;try{await pool.query({text:'SELECT 1',query_timeout:2000});return true;}catch{return false;}}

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
