import { randomBytes, randomUUID, createHash, timingSafeEqual } from 'node:crypto';
import pg from 'pg';
import { findLocalUserByContact, rememberPasswordlessUser, updateVerifiedContact } from './auth.mjs';

const OTP_MINUTES = 10;
const memoryChallenges = new Map();
let pool = null;
const usesTestCode = env => env.OTP_TEST_MODE === 'true' && !env.RAILWAY_ENVIRONMENT;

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
    ALTER TABLE astrovaish_otp_challenges ADD COLUMN IF NOT EXISTS purpose text NOT NULL DEFAULT 'sign-in';
    ALTER TABLE astrovaish_otp_challenges ADD COLUMN IF NOT EXISTS verify_attempts integer NOT NULL DEFAULT 0;
    ALTER TABLE astrovaish_otp_challenges ADD COLUMN IF NOT EXISTS account_id text REFERENCES astrovaish_users(id) ON DELETE CASCADE;
    ALTER TABLE astrovaish_otp_challenges ADD COLUMN IF NOT EXISTS previous_contact text;
    CREATE INDEX IF NOT EXISTS astrovaish_otp_account_created ON astrovaish_otp_challenges(account_id, created_at DESC) WHERE account_id IS NOT NULL;
  `);
}

export async function requestOtp({ name, channel, contact }, env = process.env, fetchImpl = fetch, {purpose = 'sign-in', accountId = null, previousContact = null} = {}) {
  const selected = cleanChannel(channel);
  const cleanContact = selected === 'email' ? normaliseEmail(contact) : normalisePhone(contact);
  const cleanUserName = cleanName(name);
  if (pool) {
    const recent = await pool.query("SELECT 1 FROM astrovaish_otp_challenges WHERE (contact=$1 OR account_id=$2) AND created_at > now() - interval '60 seconds' LIMIT 1", [cleanContact,accountId]);
    if (recent.rowCount) throw new Error('Please wait one minute before requesting another code.');
  } else {
    const recent = [...memoryChallenges.values()].find(item => (item.contact === cleanContact || (accountId && item.accountId === accountId)) && Date.now() - item.createdAt < 60_000);
    if (recent) throw new Error('Please wait one minute before requesting another code.');
  }
  const id = randomUUID();
  const expiresAt = new Date(Date.now() + OTP_MINUTES * 60_000);
  let providerRequestId;
  let testCode = null;
  let verifySalt = null;
  let verifyHash = null;
  if (usesTestCode(env)) {
    testCode = '123456';
    providerRequestId = `test-${id}`;
    verifySalt = randomBytes(16).toString('hex');
    verifyHash = hash(`${verifySalt}:${testCode}`);
  } else {
    const widgetId = widgetFor(selected, env);
    const identifier = selected === 'email' ? cleanContact : cleanContact.slice(1);
    providerRequestId = await msg91('https://api.msg91.com/api/v5/widget/sendOtp', { widgetId, identifier }, env, fetchImpl);
  }
  const challenge = { id, channel:selected, contact:cleanContact, name:cleanUserName, providerRequestId, verifySalt, verifyHash, expiresAt, purpose, accountId, previousContact, createdAt:Date.now() };
  if (pool) {
    await pool.query('DELETE FROM astrovaish_otp_challenges WHERE expires_at < now()');
    await pool.query('INSERT INTO astrovaish_otp_challenges (id,channel,contact,name,provider_request_id,verify_salt,verify_hash,expires_at,purpose,account_id,previous_contact) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)', [id, selected, cleanContact, cleanUserName, providerRequestId, verifySalt, verifyHash, expiresAt,purpose,accountId,previousContact]);
  } else memoryChallenges.set(id, challenge);
  return { challengeId:id, destination:masked(selected, cleanContact), channel:selected, ...(testCode ? { testCode } : {}) };
}

async function loadChallenge(id) {
  if (pool) {
    const result = await pool.query('SELECT id,channel,contact,name,provider_request_id,verify_salt,verify_hash,expires_at,purpose,account_id,previous_contact FROM astrovaish_otp_challenges WHERE id=$1', [id]);
    if (!result.rowCount) return null;
    const row = result.rows[0];
    return { id:row.id, channel:row.channel, contact:row.contact, name:row.name, providerRequestId:row.provider_request_id, verifySalt:row.verify_salt, verifyHash:row.verify_hash, expiresAt:new Date(row.expires_at), purpose:row.purpose, accountId:row.account_id, previousContact:row.previous_contact };
  }
  return memoryChallenges.get(id) || null;
}

async function accountFor(challenge, existingEmailOnly) {
  const isEmail = challenge.channel === 'email';
  if (pool) {
    const column = isEmail ? 'email' : 'phone';
    const existing = await pool.query(`UPDATE astrovaish_users SET otp_verified_at=COALESCE(otp_verified_at,now())
      WHERE ${column}=$1 RETURNING id,name,email,phone`, [challenge.contact]);
    if (existing.rowCount) return existing.rows[0];
    if (isEmail && existingEmailOnly) throw new Error('Sign up with a mobile number to continue.');
    const user = { id:randomUUID(), name:challenge.name, email:isEmail ? challenge.contact : null, phone:isEmail ? null : challenge.contact };
    await pool.query('INSERT INTO astrovaish_users (id,name,email,phone) VALUES ($1,$2,$3,$4)', [user.id,user.name,user.email,user.phone]);
    return user;
  }
  const existing = findLocalUserByContact(isEmail ? 'email' : 'phone', challenge.contact);
  if (existing) return existing;
  if (isEmail && existingEmailOnly) throw new Error('Sign up with a mobile number to continue.');
  const user = { id:randomUUID(), name:challenge.name, email:isEmail ? challenge.contact : null, phone:isEmail ? null : challenge.contact };
  rememberPasswordlessUser(user);
  return user;
}

async function verifyChallenge({ challengeId, code }, env, fetchImpl, purpose, user) {
  if (typeof challengeId !== 'string' || !/^[0-9a-f-]{36}$/i.test(challengeId) || !/^\d{4,9}$/.test(String(code || ''))) throw new Error('Enter the verification code.');
  const challenge = await loadChallenge(challengeId);
  const contact = challenge?.channel === 'email' ? user?.email : user?.phone;
  if (!challenge || challenge.purpose !== purpose || challenge.expiresAt < new Date()
      || (purpose === 'delete-account' && contact !== challenge.contact)
      || (purpose === 'contact-change' && (user.id !== challenge.accountId || (contact ?? null) !== challenge.previousContact))) {
    throw new Error('This code is invalid or has expired. Request a new one.');
  }
  if (purpose !== 'sign-in') {
    if (pool) {
      const attempt = await pool.query(`
        UPDATE astrovaish_otp_challenges SET verify_attempts=verify_attempts+1
        WHERE id=$1 AND expires_at>now() AND verify_attempts<5
      `, [challenge.id]);
      if (!attempt.rowCount) throw new Error('Too many attempts. Request a new verification code.');
    } else {
      challenge.verifyAttempts = (challenge.verifyAttempts || 0) + 1;
      if (challenge.verifyAttempts > 5) throw new Error('Too many attempts. Request a new verification code.');
    }
  }
  if (usesTestCode(env)) {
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
  if (pool) {
    const consumed = await pool.query('DELETE FROM astrovaish_otp_challenges WHERE id=$1 AND expires_at>now()', [challenge.id]);
    if (!consumed.rowCount) throw new Error('This code has already been used. Request a new one.');
  } else if (!memoryChallenges.delete(challenge.id)) {
    throw new Error('This code has already been used. Request a new one.');
  }
  return challenge;
}

export async function verifyOtp(input, env = process.env, fetchImpl = fetch, {existingEmailOnly=false}={}) {
  return accountFor(await verifyChallenge(input, env, fetchImpl, 'sign-in'),existingEmailOnly);
}

export function requestDeletionCode(user, channel, env = process.env, fetchImpl = fetch) {
  const contact = channel === 'email' ? user.email : user.phone;
  if (!contact) throw new Error('Choose a verification method linked to your account.');
  return requestOtp({ name:user.name, channel, contact }, env, fetchImpl, {purpose:'delete-account'});
}

export function verifyDeletionCode(user, input, env = process.env, fetchImpl = fetch) {
  return verifyChallenge(input, env, fetchImpl, 'delete-account', user);
}

export function requestContactChangeCode(user, {field, contact}, env = process.env, fetchImpl = fetch) {
  if (!['email', 'phone'].includes(field)) throw new Error('Choose email or mobile number.');
  const cleaned = (field === 'email' ? normaliseEmail : normalisePhone)(contact);
  const previousContact = user[field] ?? null;
  if (cleaned === previousContact) throw new Error('Enter a different email address or mobile number.');
  return requestOtp({name:user.name,channel:field === 'email' ? 'email' : 'sms',contact:cleaned}, env, fetchImpl,
    {purpose:'contact-change',accountId:user.id,previousContact});
}

export async function verifyContactChange(user, input, env = process.env, fetchImpl = fetch) {
  const challenge = await verifyChallenge(input, env, fetchImpl, 'contact-change', user);
  return updateVerifiedContact(user.id, challenge.channel === 'email' ? 'email' : 'phone', challenge.contact, challenge.previousContact);
}

export function forgetOtpAccount(user) {
  for (const [key, challenge] of memoryChallenges) {
    if (challenge.accountId === user.id || challenge.contact === user.email || challenge.contact === user.phone) memoryChallenges.delete(key);
  }
}
