import { randomBytes, randomUUID, createHash, timingSafeEqual } from 'node:crypto';
import pg from 'pg';
import { rememberPasswordlessUser } from './auth.mjs';

const OTP_MINUTES = 10;
const memoryChallenges = new Map();
const memoryContacts = new Map();
let pool = null;

function normaliseEmail(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180) throw new Error('Enter a valid email address.');
  return email;
}

function normalisePhone(value) {
  const phone = typeof value === 'string' ? value.replace(/[\s()-]/g, '') : '';
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) throw new Error('Enter the mobile number with country code, for example +919876543210.');
  return phone;
}

function cleanName(value) {
  const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (!name) return 'Astrovaish User';
  if (name.length < 2 || name.length > 80) throw new Error('Enter a valid name.');
  return name;
}

function cleanChannel(value) {
  if (!['email', 'sms', 'whatsapp'].includes(value)) throw new Error('Choose Email, SMS or WhatsApp.');
  return value;
}

function widgetFor(channel, env) {
  const widgets = {
    email: env.MSG91_EMAIL_WIDGET_ID,
    sms: env.MSG91_SMS_WIDGET_ID,
    whatsapp: env.MSG91_WHATSAPP_WIDGET_ID
  };
  if (!env.MSG91_AUTH_KEY || !widgets[channel]) throw new Error(`${channel === 'email' ? 'Email' : channel === 'sms' ? 'SMS' : 'WhatsApp'} OTP is not configured yet.`);
  return widgets[channel];
}

function masked(channel, contact) {
  return channel === 'email' ? contact.replace(/^(.{2}).*(@.*)$/, '$1••••$2') : `${contact.slice(0, 3)}••••••${contact.slice(-3)}`;
}

function hash(value) {
  return createHash('sha256').update(value).digest('hex');
}

function providerError(data, fallback) {
  const text = data?.message || data?.error || fallback;
  return typeof text === 'string' && text.length < 180 ? text : fallback;
}

async function msg91(url, body, env, fetchImpl) {
  const endpoints = [url];
  if (url.startsWith('https://api.msg91.com/')) endpoints.push(url.replace('https://api.msg91.com/', 'https://control.msg91.com/'));
  let lastError = 'The verification service is temporarily unavailable.';
  for (const endpoint of endpoints) {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { authkey: env.MSG91_AUTH_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, authkey:env.MSG91_AUTH_KEY }),
      signal: AbortSignal.timeout(12_000)
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data?.type === 'success') return data.message;
    lastError = providerError(data, lastError);
    if (response.status !== 403 || endpoint === endpoints.at(-1)) break;
  }
  throw new Error(lastError);
}

export async function initialiseOtpAccounts(env = process.env) {
  if (!env.DATABASE_URL || pool) return;
  pool = new pg.Pool({ connectionString: env.DATABASE_URL, ssl: env.RAILWAY_ENVIRONMENT ? { rejectUnauthorized: false } : undefined, max: 3 });
  await pool.query(`
    ALTER TABLE astrovaish_users ALTER COLUMN email DROP NOT NULL;
    ALTER TABLE astrovaish_users ALTER COLUMN password_hash DROP NOT NULL;
    ALTER TABLE astrovaish_users ALTER COLUMN password_salt DROP NOT NULL;
    ALTER TABLE astrovaish_users ADD COLUMN IF NOT EXISTS phone text;
    CREATE UNIQUE INDEX IF NOT EXISTS astrovaish_users_phone ON astrovaish_users(phone) WHERE phone IS NOT NULL;
    CREATE TABLE IF NOT EXISTS astrovaish_otp_challenges (
      id text PRIMARY KEY,
      channel text NOT NULL,
      contact text NOT NULL,
      name text NOT NULL,
      provider_request_id text NOT NULL,
      verify_salt text,
      verify_hash text,
      expires_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS astrovaish_otp_contact_created ON astrovaish_otp_challenges(contact, created_at DESC);
  `);
}

export async function requestOtp({ name, channel, contact }, env = process.env, fetchImpl = fetch) {
  const selected = cleanChannel(channel);
  const cleanContact = selected === 'email' ? normaliseEmail(contact) : normalisePhone(contact);
  const cleanUserName = cleanName(name);
  if (pool) {
    const recent = await pool.query("SELECT 1 FROM astrovaish_otp_challenges WHERE contact=$1 AND created_at > now() - interval '60 seconds' LIMIT 1", [cleanContact]);
    if (recent.rowCount) throw new Error('Please wait one minute before requesting another code.');
  } else {
    const recent = [...memoryChallenges.values()].find(item => item.contact === cleanContact && Date.now() - item.createdAt < 60_000);
    if (recent) throw new Error('Please wait one minute before requesting another code.');
  }
  const id = randomUUID();
  const expiresAt = new Date(Date.now() + OTP_MINUTES * 60_000);
  let providerRequestId;
  let testCode = null;
  let verifySalt = null;
  let verifyHash = null;
  if (env.OTP_TEST_MODE === 'true') {
    testCode = '123456';
    providerRequestId = `test-${id}`;
    verifySalt = randomBytes(16).toString('hex');
    verifyHash = hash(`${verifySalt}:${testCode}`);
  } else {
    const widgetId = widgetFor(selected, env);
    const identifier = selected === 'email' ? cleanContact : cleanContact.slice(1);
    providerRequestId = await msg91('https://api.msg91.com/api/v5/widget/sendOtp', { widgetId, identifier }, env, fetchImpl);
  }
  const challenge = { id, channel:selected, contact:cleanContact, name:cleanUserName, providerRequestId, verifySalt, verifyHash, expiresAt, createdAt:Date.now() };
  if (pool) {
    await pool.query('DELETE FROM astrovaish_otp_challenges WHERE expires_at < now()');
    await pool.query('INSERT INTO astrovaish_otp_challenges (id,channel,contact,name,provider_request_id,verify_salt,verify_hash,expires_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [id, selected, cleanContact, cleanUserName, providerRequestId, verifySalt, verifyHash, expiresAt]);
  } else memoryChallenges.set(id, challenge);
  return { challengeId:id, destination:masked(selected, cleanContact), channel:selected, ...(testCode ? { testCode } : {}) };
}

async function loadChallenge(id) {
  if (pool) {
    const result = await pool.query('SELECT id,channel,contact,name,provider_request_id,verify_salt,verify_hash,expires_at FROM astrovaish_otp_challenges WHERE id=$1', [id]);
    if (!result.rowCount) return null;
    const row = result.rows[0];
    return { id:row.id, channel:row.channel, contact:row.contact, name:row.name, providerRequestId:row.provider_request_id, verifySalt:row.verify_salt, verifyHash:row.verify_hash, expiresAt:new Date(row.expires_at) };
  }
  return memoryChallenges.get(id) || null;
}

async function accountFor(challenge) {
  const isEmail = challenge.channel === 'email';
  if (pool) {
    const column = isEmail ? 'email' : 'phone';
    const existing = await pool.query(`SELECT id,name,email,phone FROM astrovaish_users WHERE ${column}=$1`, [challenge.contact]);
    if (existing.rowCount) return existing.rows[0];
    const user = { id:randomUUID(), name:challenge.name, email:isEmail ? challenge.contact : null, phone:isEmail ? null : challenge.contact };
    await pool.query('INSERT INTO astrovaish_users (id,name,email,phone) VALUES ($1,$2,$3,$4)', [user.id,user.name,user.email,user.phone]);
    return user;
  }
  const key = `${isEmail ? 'email' : 'phone'}:${challenge.contact}`;
  if (memoryContacts.has(key)) return memoryContacts.get(key);
  const user = { id:randomUUID(), name:challenge.name, email:isEmail ? challenge.contact : null, phone:isEmail ? null : challenge.contact };
  memoryContacts.set(key, user);
  rememberPasswordlessUser(user);
  return user;
}

export async function verifyOtp({ challengeId, code }, env = process.env, fetchImpl = fetch) {
  if (typeof challengeId !== 'string' || !/^[0-9a-f-]{36}$/i.test(challengeId) || !/^\d{4,9}$/.test(String(code || ''))) throw new Error('Enter the verification code.');
  const challenge = await loadChallenge(challengeId);
  if (!challenge || challenge.expiresAt < new Date()) throw new Error('This code has expired. Request a new one.');
  if (env.OTP_TEST_MODE === 'true') {
    const supplied = Buffer.from(hash(`${challenge.verifySalt}:${String(code)}`), 'hex');
    const expected = Buffer.from(challenge.verifyHash, 'hex');
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) throw new Error('That code is incorrect. Please try again.');
  } else {
    const widgetId = widgetFor(challenge.channel, env);
    const accessToken = await msg91('https://api.msg91.com/api/v5/widget/verifyOtp', { widgetId, reqId:challenge.providerRequestId, otp:String(code) }, env, fetchImpl);
    const verified = await msg91('https://api.msg91.com/api/v5/widget/verifyAccessToken', { 'access-token':accessToken }, env, fetchImpl);
    const providerContact = challenge.channel === 'email' ? normaliseEmail(verified) : normalisePhone(String(verified).startsWith('+') ? verified : `+${verified}`);
    if (providerContact !== challenge.contact) throw new Error('The verified contact did not match this request.');
  }
  const user = await accountFor(challenge);
  if (pool) await pool.query('DELETE FROM astrovaish_otp_challenges WHERE contact=$1', [challenge.contact]);
  else for (const [id,item] of memoryChallenges) if (item.contact === challenge.contact) memoryChallenges.delete(id);
  return user;
}
