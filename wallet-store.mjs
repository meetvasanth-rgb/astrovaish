export const walletSchema = `
  CREATE TABLE IF NOT EXISTS astrovaish_wallets (
    user_id text PRIMARY KEY REFERENCES astrovaish_users(id) ON DELETE CASCADE,
    balance integer NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS astrovaish_wallet_topups (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
    amount integer NOT NULL CHECK (amount > 0),
    key_id text NOT NULL,
    order_id text UNIQUE,
    payment_id text UNIQUE,
    order_lease timestamptz,
    refunded integer NOT NULL DEFAULT 0 CHECK (refunded >= 0 AND refunded <= amount),
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS astrovaish_wallet_sessions (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
    kind text NOT NULL CHECK (kind IN ('chat','call')),
    specialist text NOT NULL,
    rate integer NOT NULL CHECK (rate >= 0),
    paid_until bigint NOT NULL DEFAULT 0,
    seen bigint NOT NULL,
    minutes integer NOT NULL DEFAULT 0,
    closed boolean NOT NULL DEFAULT false
  );
  ALTER TABLE astrovaish_wallet_sessions ADD COLUMN IF NOT EXISTS started_at timestamptz NOT NULL DEFAULT now();
  CREATE UNIQUE INDEX IF NOT EXISTS astrovaish_wallet_open_session
    ON astrovaish_wallet_sessions(user_id,kind) WHERE NOT closed;
  CREATE INDEX IF NOT EXISTS astrovaish_wallet_chat_window
    ON astrovaish_wallet_sessions(user_id,specialist,paid_until DESC) WHERE kind='chat' AND minutes>0;
  CREATE TABLE IF NOT EXISTS astrovaish_wallet_ledger (
    reference text PRIMARY KEY,
    user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
    kind text NOT NULL CHECK (kind IN ('topup','refund','chat','call')),
    delta integer NOT NULL,
    specialist text,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS astrovaish_wallet_history
    ON astrovaish_wallet_ledger(user_id,created_at DESC);
  CREATE TABLE IF NOT EXISTS astrovaish_report_bonuses (
    purchase_id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
    remaining integer NOT NULL DEFAULT 10 CHECK(remaining BETWEEN 0 AND 10),
    revoked boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS astrovaish_report_bonus_owner ON astrovaish_report_bonuses(user_id) WHERE NOT revoked AND remaining>0;
  ALTER TABLE astrovaish_users ADD COLUMN IF NOT EXISTS otp_verified_at timestamptz;
  CREATE TABLE IF NOT EXISTS astrovaish_chat_trials (
    user_id text PRIMARY KEY REFERENCES astrovaish_users(id) ON DELETE CASCADE,
    attempt text NOT NULL,
    expires_at timestamptz NOT NULL,
    used boolean NOT NULL DEFAULT false
  );
`;

const topupFields = `id,user_id AS "userId",amount,key_id AS "keyId",
  order_id AS "orderId",payment_id AS "paymentId",refunded`;
const sessionFields = `id,kind,specialist,rate,paid_until AS "paidUntil",seen,minutes,closed,started_at AS "startedAt"`;
const sessionLifetime = {chat:15*60_000,call:25_000};

export function createWalletStore(getPool) {
  async function chatTrial(userId) {
    const {rows:[row]} = await getPool().query(`SELECT COALESCE(t.used,false) AS used,
      COALESCE(t.expires_at>now(),false) AS pending
      FROM astrovaish_users u LEFT JOIN astrovaish_chat_trials t ON t.user_id=u.id
      WHERE u.id=$1 AND (u.otp_verified_at IS NOT NULL OR u.phone IS NOT NULL OR (u.email IS NOT NULL AND u.password_hash IS NULL))`,[userId]);
    return !row || row.used ? 'unavailable' : row.pending ? 'pending' : 'available';
  }

  async function claimChatTrial(userId,attempt) {
    const {rowCount} = await getPool().query(`INSERT INTO astrovaish_chat_trials (user_id,attempt,expires_at)
      SELECT id,$2,now()+interval '10 minutes' FROM astrovaish_users
      WHERE id=$1 AND (otp_verified_at IS NOT NULL OR phone IS NOT NULL OR (email IS NOT NULL AND password_hash IS NULL))
      ON CONFLICT (user_id) DO UPDATE SET attempt=$2,expires_at=now()+interval '10 minutes'
      WHERE NOT astrovaish_chat_trials.used AND astrovaish_chat_trials.expires_at<=now()`,[userId,attempt]);
    return rowCount===1;
  }

  async function finishChatTrial(userId,attempt,delivered) {
    const query = delivered
      ? 'UPDATE astrovaish_chat_trials SET used=true WHERE user_id=$1 AND attempt=$2 AND NOT used'
      : 'DELETE FROM astrovaish_chat_trials WHERE user_id=$1 AND attempt=$2 AND NOT used';
    const {rowCount} = await getPool().query(query,[userId,attempt]);
    return rowCount===1;
  }

  async function transaction(work) {
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async function lockWallet(client,userId) {
    await client.query('INSERT INTO astrovaish_wallets(user_id) VALUES($1) ON CONFLICT DO NOTHING',[userId]);
    const {rows} = await client.query('SELECT balance FROM astrovaish_wallets WHERE user_id=$1 FOR UPDATE',[userId]);
    return rows[0].balance;
  }

  async function balanceChange(client,{reference,userId,kind,delta,specialist=null}) {
    await client.query(`INSERT INTO astrovaish_wallet_ledger(reference,user_id,kind,delta,specialist)
      VALUES($1,$2,$3,$4,$5)`,[reference,userId,kind,delta,specialist]);
    await client.query('UPDATE astrovaish_wallets SET balance=balance+$2 WHERE user_id=$1',[userId,delta]);
  }

  async function grantReportBonus(purchase) {
    return transaction(async client=>{
      await lockWallet(client,purchase.userId);
      const {rowCount}=await client.query(`INSERT INTO astrovaish_report_bonuses(purchase_id,user_id)
        SELECT id,user_id FROM astrovaish_report_purchases WHERE id=$1 AND user_id=$2
          AND report IN ('horoscope-2027','vedic-life') AND left(key_id,9)='rzp_live_'
          AND payment_id IS NOT NULL AND NOT refunded
        ON CONFLICT(purchase_id) DO NOTHING`,[purchase.id,purchase.userId]);
      return rowCount===1;
    });
  }
  async function revokeReportBonus(purchase) {
    return transaction(async client=>{
      await lockWallet(client,purchase.userId);
      await client.query('UPDATE astrovaish_report_bonuses SET remaining=0,revoked=true WHERE purchase_id=$1 AND user_id=$2',[purchase.id,purchase.userId]);
    });
  }
  async function bonusMinutes(client,userId) {
    const {rows:[row]}=await client.query('SELECT COALESCE(sum(remaining),0)::int AS remaining FROM astrovaish_report_bonuses WHERE user_id=$1 AND NOT revoked',[userId]);
    return row.remaining;
  }
  async function useBonus(client,userId,session,minutes) {
    if(session.kind!=='chat'||session.specialist!=='meera')return false;
    const {rowCount}=await client.query(`UPDATE astrovaish_report_bonuses SET remaining=remaining-1
      WHERE purchase_id=(SELECT purchase_id FROM astrovaish_report_bonuses
        WHERE user_id=$1 AND NOT revoked AND remaining>0 ORDER BY created_at,purchase_id LIMIT 1) AND user_id=$1 AND remaining>0`,[userId]);
    if(rowCount) await balanceChange(client,{reference:'minute:'+session.id+':'+minutes,userId,kind:'chat',delta:0,specialist:'meera'});
    return rowCount===1;
  }
  async function snapshot(userId) {
    const db = getPool();
    const {rows} = await db.query(`SELECT COALESCE(w.balance,0) AS balance,
      (SELECT COALESCE(sum(remaining),0)::int FROM astrovaish_report_bonuses WHERE user_id=$1 AND NOT revoked) AS "bonusMinutes",
      COALESCE((SELECT json_agg(entries ORDER BY entries."createdAt" DESC) FROM (
        SELECT reference,kind,delta,specialist,created_at AS "createdAt" FROM astrovaish_wallet_ledger
        WHERE user_id=$1 ORDER BY created_at DESC LIMIT 20
      ) entries),'[]'::json) AS activity FROM (SELECT $1::text AS id) account
      LEFT JOIN astrovaish_wallets w ON w.user_id=account.id`,[userId]);
    return rows[0];
  }

  async function chatWindow(userId,specialist,now=Date.now) {
    const {rows:[window]} = await getPool().query(`SELECT COALESCE(w.balance,0) AS balance,
      COALESCE((SELECT -delta FROM astrovaish_wallet_ledger WHERE reference='minute:'||opened.id||':'||opened.minutes::text),paid.rate) AS deducted,opened.id AS "sessionId",opened.seen,opened.started_at AS "startedAt",opened.paid_until AS "paidUntil",(SELECT COALESCE(sum(remaining),0)::int FROM astrovaish_report_bonuses WHERE user_id=$1 AND NOT revoked) AS "bonusMinutes"
      FROM (SELECT $1::text AS id) account
      LEFT JOIN astrovaish_wallets w ON w.user_id=account.id
      LEFT JOIN LATERAL (
        SELECT rate FROM astrovaish_wallet_sessions
        WHERE user_id=account.id AND specialist=$2 AND kind='chat' AND minutes>0
        ORDER BY paid_until DESC LIMIT 1
      ) paid ON true
      LEFT JOIN astrovaish_wallet_sessions opened ON opened.user_id=account.id
        AND opened.kind='chat' AND opened.specialist=$2 AND NOT opened.closed`,[userId,specialist]);
    const time = now();
    const sessionId = window.sessionId && time-Number(window.seen)<sessionLifetime.chat ? window.sessionId : null;
    return {balance:window.balance,deducted:window.deducted,sessionId,bonusMinutes:window.bonusMinutes,elapsedSeconds:sessionId?Math.max(0,Math.floor((time-Date.parse(window.startedAt))/1000)):0,
      remainingMs:sessionId ? Math.max(0,Number(window.paidUntil)-time) : 0};
  }

  async function reserveTopup({id,userId,amount,keyId}) {
    const {rows} = await getPool().query(`INSERT INTO astrovaish_wallet_topups(id,user_id,amount,key_id)
      VALUES($1,$2,$3,$4) ON CONFLICT(id) DO UPDATE SET id=EXCLUDED.id
      WHERE astrovaish_wallet_topups.user_id=$2 AND astrovaish_wallet_topups.amount=$3
      RETURNING ${topupFields}`,[id,userId,amount,keyId]);
    return rows[0];
  }

  async function findTopup(id,userId) {
    const {rows} = await getPool().query(`SELECT ${topupFields} FROM astrovaish_wallet_topups WHERE id=$1 AND user_id=$2`,[id,userId]);
    return rows[0];
  }

  async function topupForOrder(orderId,keyId) {
    const {rows} = await getPool().query(`SELECT ${topupFields} FROM astrovaish_wallet_topups WHERE order_id=$1 AND key_id=$2`,[orderId,keyId]);
    return rows[0];
  }

  async function claimOrder(id) {
    const {rowCount} = await getPool().query(`UPDATE astrovaish_wallet_topups SET order_lease=now()+interval '1 minute'
      WHERE id=$1 AND order_id IS NULL AND (order_lease IS NULL OR order_lease<=now())`,[id]);
    return rowCount===1;
  }

  async function finishOrder(id,orderId=null) {
    await getPool().query(`UPDATE astrovaish_wallet_topups SET order_id=COALESCE(order_id,$2),order_lease=NULL
      WHERE id=$1`,[id,orderId]);
  }

  async function settleTopup(topup,payment) {
    return transaction(async client=>{
      await lockWallet(client,topup.userId);
      const {rows} = await client.query(`SELECT ${topupFields} FROM astrovaish_wallet_topups WHERE id=$1 FOR UPDATE`,[topup.id]);
      const current = rows[0];
      if (!current || (current.paymentId && current.paymentId!==payment.id)) return current;
      if (payment.status==='authorized') return {...current,paymentPending:!current.paymentId};
      if (!(payment.status==='captured' && payment.captured===true) && payment.status!=='refunded') return current;
      const refunded = payment.amount_refunded ?? (payment.status==='refunded' ? current.amount : 0);
      if (!Number.isInteger(refunded) || refunded<0 || refunded>current.amount) throw new Error('Invalid payment refund amount.');
      if (!current.paymentId) await balanceChange(client,{reference:'credit:'+current.id,userId:current.userId,kind:'topup',delta:current.amount});
      if (refunded>current.refunded) await balanceChange(client,{reference:'refund:'+current.id+':'+refunded,
        userId:current.userId,kind:'refund',delta:current.refunded-refunded});
      const result = await client.query(`UPDATE astrovaish_wallet_topups SET payment_id=$2,refunded=GREATEST(refunded,$3)
        WHERE id=$1 RETURNING ${topupFields}`,[current.id,payment.id,refunded]);
      return result.rows[0];
    });
  }

  function paidWindow(session,balance,paidUntil,now) {
    return {status:'active',sessionId:session.id,balance,paidUntil,rate:session.rate,startedAt:session.startedAt,
      remainingMs:Math.max(0,paidUntil-now)};
  }

  // A single wallet row serializes concurrent orders, chat turns and call renewals.
  async function useMinute(client,userId,session,balance,now) {
    if (Number(session.paidUntil)>now) {
      await client.query('UPDATE astrovaish_wallet_sessions SET seen=$2 WHERE id=$1',[session.id,now]);
      return paidWindow(session,balance,Number(session.paidUntil),now);
    }
    const minutes = session.minutes+1;
    const bonus = await useBonus(client,userId,session,minutes);
    if (!bonus && balance<session.rate) {
      await client.query('UPDATE astrovaish_wallet_sessions SET closed=true WHERE id=$1',[session.id]);
      return {status:'insufficient',balance};
    }
    if (!bonus && session.rate) await balanceChange(client,{reference:'minute:'+session.id+':'+minutes,userId,
      kind:session.kind,delta:-session.rate,specialist:session.specialist});
    const paidUntil = now+60_000;
    await client.query(`UPDATE astrovaish_wallet_sessions SET paid_until=$2,seen=$3,minutes=$4 WHERE id=$1`,
      [session.id,paidUntil,now,minutes]);
    return paidWindow({...session,rate:bonus?0:session.rate},balance-(bonus?0:session.rate),paidUntil,now);
  }

  async function startSession({userId,id,kind,specialist,rate},now=Date.now()) {
    return transaction(async client=>{
      const balance = await lockWallet(client,userId);
      const {rows:[prior]} = await client.query(`SELECT ${sessionFields} FROM astrovaish_wallet_sessions
        WHERE user_id=$1 AND kind=$2 AND NOT closed`,[userId,kind]);
      const live = prior && now-Number(prior.seen)<sessionLifetime[kind];
      if (live && prior.id===id && prior.specialist===specialist) {
        return paidWindow(prior,balance,Number(prior.paidUntil),now);
      }
      if (live && kind==='call') return {status:'already_active',balance};
      if (live && prior.specialist===specialist && prior.rate===rate) {
        return paidWindow(prior,balance,Number(prior.paidUntil),now);
      }
      if (balance<rate && !(kind==='chat'&&specialist==='meera'&&await bonusMinutes(client,userId)>0)) return {status:'insufficient',balance};
      if (prior) await client.query('UPDATE astrovaish_wallet_sessions SET closed=true WHERE id=$1',[prior.id]);
      const {rows:[session]} = await client.query(`INSERT INTO astrovaish_wallet_sessions(id,user_id,kind,specialist,rate,seen)
        VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING ${sessionFields}`,[id,userId,kind,specialist,rate,now]);
      if (!session) return {status:'ended',balance};
      // A text session's first charge is tied to its first accepted question.
      return kind==='call' ? useMinute(client,userId,session,balance,now) : {status:'active',sessionId:id,balance};
    });
  }

  async function meter({userId,id,kind,specialist,renew},now=Date.now()) {
    return transaction(async client=>{
      const balance = await lockWallet(client,userId);
      const {rows:[session]} = await client.query(`SELECT ${sessionFields} FROM astrovaish_wallet_sessions
        WHERE user_id=$1 AND id=$2 AND kind=$3 AND specialist=$4 AND NOT closed`,[userId,id,kind,specialist]);
      if (!session || now-Number(session.seen)>=sessionLifetime[kind]) return {status:'ended',balance};
      if (renew) return useMinute(client,userId,session,balance,now);
      return Number(session.paidUntil)>now ? {status:'active',balance} : {status:'ended',balance};
    });
  }

  async function closeSession(userId,id) {
    await transaction(async client=>{
      await lockWallet(client,userId);
      await client.query('UPDATE astrovaish_wallet_sessions SET closed=true WHERE user_id=$1 AND id=$2',[userId,id]);
    });
  }

  return {grantReportBonus,revokeReportBonus,snapshot,chatWindow,chatTrial,claimChatTrial,finishChatTrial,reserveTopup,findTopup,topupForOrder,claimOrder,finishOrder,settleTopup,startSession,meter,closeSession};
}
