import {reportEditions} from './report-editions.mjs';
import {createHash} from 'node:crypto';
const readingIdentity=profile=>profile?createHash('sha256').update(JSON.stringify([profile.name,profile.gender,profile.birth,profile.partner??null])).digest('hex'):null;

export const reportPurchaseSchema = `
  CREATE TABLE IF NOT EXISTS astrovaish_report_purchases (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES astrovaish_users(id) ON DELETE CASCADE,
    report text NOT NULL,
    language text NOT NULL,
    identity text NOT NULL,
    chart_layout text NOT NULL,
    amount integer NOT NULL CHECK (amount > 0),
    key_id text NOT NULL,
    order_id text UNIQUE,
    payment_id text UNIQUE,
    order_lease_until timestamptz,
    refunded boolean NOT NULL DEFAULT false,
    pdf bytea,
    UNIQUE (user_id, report, language, identity, key_id)
  );
  ALTER TABLE astrovaish_report_purchases ADD COLUMN IF NOT EXISTS report_profile jsonb;
  ALTER TABLE astrovaish_report_purchases ADD COLUMN IF NOT EXISTS provider_source text;
  ALTER TABLE astrovaish_report_purchases ADD COLUMN IF NOT EXISTS fulfilled_at timestamptz;
  ALTER TABLE astrovaish_report_purchases ADD COLUMN IF NOT EXISTS fulfillment_after timestamptz;
  ALTER TABLE astrovaish_report_purchases ADD COLUMN IF NOT EXISTS fulfillment_attempts integer NOT NULL DEFAULT 0;
  ALTER TABLE astrovaish_report_purchases ADD COLUMN IF NOT EXISTS report_format text;
  ALTER TABLE astrovaish_report_purchases ADD COLUMN IF NOT EXISTS canonical_reading jsonb;
  ALTER TABLE astrovaish_report_purchases ADD COLUMN IF NOT EXISTS content_identity text;
`;

const purchaseFields = `id, user_id AS "userId", report, language, identity, chart_layout AS "chartLayout",
  amount, key_id AS "keyId", order_id AS "orderId", payment_id AS "paymentId", refunded, fulfilled_at AS "fulfilledAt", report_format AS "formatVersion",content_identity AS "contentIdentity"`;

export function createReportPurchaseStore(getPool) {
  const purchases = new Map();

  async function reserve(data) {
    const pool = getPool();
    const {id,userId,report,language,identity,chartLayout,amount,keyId,profile=null} = data;
    const contentIdentity=readingIdentity(profile);
    if (pool) {
      const {rows} = await pool.query(`INSERT INTO astrovaish_report_purchases
        (id, user_id, report, language, identity, chart_layout, amount, key_id, report_profile,content_identity)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        ON CONFLICT (user_id,report,language,identity,key_id) DO UPDATE SET identity=EXCLUDED.identity,content_identity=COALESCE(astrovaish_report_purchases.content_identity,EXCLUDED.content_identity)
        RETURNING ${purchaseFields}`, [id,userId,report,language,identity,chartLayout,amount,keyId,profile,contentIdentity]);
      return upgradeReport(rows[0],profile);
    }
    const existing = [...purchases.values()].find(purchase => purchase.userId===userId && purchase.report===report &&
      purchase.language===language && purchase.identity===identity && purchase.keyId===keyId);
    if (existing){existing.contentIdentity??=contentIdentity;return upgradeReport(existing,profile);}
    const purchase = {...data,contentIdentity,orderId:null,paymentId:null,refunded:false};
    purchases.set(id,purchase);
    return {...purchase};
  }

  // An explicit repeat request with the same paid identity upgrades an older
  // report edition. Keep its payment, source and old PDF until replacement succeeds.
  async function upgradeReport(purchase,profile){
    if(!profile||!reportEditions[purchase.report]||!purchase.paymentId||purchase.refunded||!purchase.fulfilledAt||purchase.formatVersion===reportEditions[purchase.report])return {...purchase};
    const pool=getPool();
    if(pool){
      const result=await pool.query(`UPDATE astrovaish_report_purchases SET fulfilled_at=NULL,
        report_profile=$3, fulfillment_after=NULL, fulfillment_attempts=0
        WHERE id=$1 AND user_id=$2 AND report=$5 AND payment_id IS NOT NULL AND NOT refunded
          AND fulfilled_at IS NOT NULL AND report_format IS DISTINCT FROM $4
          AND (provider_source IS NULL OR provider_source<>'pending') RETURNING ${purchaseFields}`,
        [purchase.id,purchase.userId,profile,reportEditions[purchase.report],purchase.report]);
      return result.rows[0]??await owned(purchase.id,purchase.userId);
    }
    if(purchase.providerSource==='pending')return {...purchase};
    purchase.profile=profile;delete purchase.fulfilledAt;delete purchase.fulfillmentAfter;purchase.fulfillmentAttempts=0;
    return {...purchase};
  }

  async function owned(id,userId) {
    const pool = getPool();
    if (pool) return (await pool.query(`SELECT ${purchaseFields} FROM astrovaish_report_purchases
      WHERE id=$1 AND user_id=$2`, [id,userId])).rows[0];
    const purchase = purchases.get(id);
    return purchase?.userId===userId ? {...purchase} : undefined;
  }

  async function forOrder(orderId,keyId) {
    const pool = getPool();
    if (pool) return (await pool.query(`SELECT ${purchaseFields} FROM astrovaish_report_purchases
      WHERE order_id=$1 AND key_id=$2`, [orderId,keyId])).rows[0];
    const purchase = [...purchases.values()].find(item=>item.orderId===orderId && item.keyId===keyId);
    return purchase && {...purchase};
  }

  async function claimOrder(id) {
    const pool = getPool();
    if (pool) {
      const {rowCount} = await pool.query(`UPDATE astrovaish_report_purchases
        SET order_lease_until=now()+interval '1 minute'
        WHERE id=$1 AND order_id IS NULL AND (order_lease_until IS NULL OR order_lease_until<=now())`, [id]);
      return rowCount===1;
    }
    const purchase = purchases.get(id);
    if (!purchase || purchase.orderId || purchase.orderLeaseUntil>Date.now()) return false;
    purchase.orderLeaseUntil = Date.now()+60_000;
    return true;
  }

  async function finishOrder(id,orderId) {
    const pool = getPool();
    if (pool) {
      await pool.query(`UPDATE astrovaish_report_purchases SET order_id=COALESCE(order_id,$2), order_lease_until=NULL
        WHERE id=$1`, [id,orderId]);
    } else {
      const purchase = purchases.get(id);
      if (purchase) {
        purchase.orderId ??= orderId;
        delete purchase.orderLeaseUntil;
      }
    }
  }

  async function recordCapture(id,paymentId) {
    const pool = getPool();
    if (pool) return (await pool.query(`UPDATE astrovaish_report_purchases SET payment_id=$2
      WHERE id=$1 AND NOT refunded AND (payment_id IS NULL OR payment_id=$2)
      RETURNING ${purchaseFields}`, [id,paymentId])).rows[0];
    const purchase = purchases.get(id);
    if (!purchase || purchase.refunded || (purchase.paymentId && purchase.paymentId!==paymentId)) return;
    purchase.paymentId = paymentId;
    return {...purchase};
  }

  async function recordRefund(id,paymentId) {
    const pool = getPool();
    if (pool) {
      await pool.query(`UPDATE astrovaish_report_purchases SET payment_id=$2, refunded=true, pdf=NULL, report_profile=NULL,canonical_reading=NULL
        WHERE id=$1 AND (payment_id IS NULL OR payment_id=$2)`, [id,paymentId]);
    } else {
      const purchase = purchases.get(id);
      if (purchase && (!purchase.paymentId || purchase.paymentId===paymentId)) {
        purchase.paymentId = paymentId;
        purchase.refunded = true;
        delete purchase.pdf;
        delete purchase.profile;
        delete purchase.canonicalReading;
      }
    }
  }

  async function loadPdf(id,userId) {
    const pool = getPool();
    if (pool) return (await pool.query(`SELECT pdf FROM astrovaish_report_purchases
      WHERE id=$1 AND user_id=$2 AND payment_id IS NOT NULL AND NOT refunded`, [id,userId])).rows[0]?.pdf;
    const purchase = purchases.get(id);
    return purchase?.userId===userId && purchase.paymentId && !purchase.refunded ? purchase.pdf : undefined;
  }

  async function savePdf(id,userId,pdf) {
    const pool = getPool();
    if (pool) return (await pool.query(`UPDATE astrovaish_report_purchases SET pdf=COALESCE(pdf,$3)
      WHERE id=$1 AND user_id=$2 AND payment_id IS NOT NULL AND NOT refunded RETURNING pdf`, [id,userId,pdf])).rows[0]?.pdf;
    const purchase = purchases.get(id);
    if (purchase?.userId===userId && purchase.paymentId && !purchase.refunded) return purchase.pdf ??= pdf;
  }

  async function claimFulfillment(id) {
    const pool = getPool();
    if (pool) return (await pool.query(`UPDATE astrovaish_report_purchases
      SET fulfillment_after=now()+interval '30 minutes', fulfillment_attempts=fulfillment_attempts+1
      WHERE id=$1 AND payment_id IS NOT NULL AND NOT refunded AND fulfilled_at IS NULL
        AND report_profile IS NOT NULL AND (fulfillment_after IS NULL OR fulfillment_after<=now())
      RETURNING report_profile AS profile`,[id])).rows[0]?.profile;
    const purchase = purchases.get(id);
    if (!purchase?.profile || !purchase.paymentId || purchase.refunded || purchase.fulfilledAt || purchase.fulfillmentAfter>Date.now()) return;
    purchase.fulfillmentAfter = Date.now()+30*60_000;
    purchase.fulfillmentAttempts = (purchase.fulfillmentAttempts ?? 0)+1;
    return purchase.profile;
  }

  async function source(id,start) {
    const pool = getPool();
    const active = pool ? (await pool.query(`SELECT provider_source AS source,user_id AS "userId",identity,content_identity AS "contentIdentity",key_id AS "keyId",report FROM astrovaish_report_purchases
      WHERE id=$1 AND payment_id IS NOT NULL AND NOT refunded AND fulfilled_at IS NULL`,[id])).rows[0]
      : purchases.get(id);
    if (!active || !pool && (!active.paymentId || active.refunded || active.fulfilledAt)) {
      throw new Error('The report purchase is unavailable.');
    }
    const saved = pool ? active.source : active.providerSource;
    if (saved && saved!=='pending') return saved;
    if (saved==='pending') throw new Error('The report provider request needs review before it can be retried.');
    if(reportEditions[active.report]){
      const shared=pool?(await pool.query(`SELECT provider_source AS source FROM astrovaish_report_purchases
        WHERE user_id=$1 AND (identity=$2 OR content_identity=$3) AND report=$4 AND key_id=$5 AND payment_id IS NOT NULL AND NOT refunded
          AND (provider_source LIKE 'https://reports.divinestore.net/generate/%' OR provider_source LIKE 'https://pdf.divineapi.com/reports/pdfs/%') ORDER BY id LIMIT 1`,[active.userId,active.identity,active.contentIdentity,active.report,active.keyId])).rows[0]?.source:
        [...purchases.values()].find(p=>p.userId===active.userId&&(p.identity===active.identity||active.contentIdentity&&p.contentIdentity===active.contentIdentity)&&p.keyId===active.keyId&&p.report===active.report&&p.paymentId&&!p.refunded&&p.providerSource&&p.providerSource!=='pending')?.providerSource;
      if(shared){
        if(pool){const changed=await pool.query(`UPDATE astrovaish_report_purchases SET provider_source=$2 WHERE id=$1 AND provider_source IS NULL AND payment_id IS NOT NULL AND NOT refunded`,[id,shared]);if(!changed.rowCount)return source(id,start);}
        else active.providerSource=shared;
        return shared;
      }
    }
    if (pool) {
      const claim = await pool.query(`UPDATE astrovaish_report_purchases SET provider_source='pending'
        WHERE id=$1 AND provider_source IS NULL AND payment_id IS NOT NULL AND NOT refunded AND fulfilled_at IS NULL`,[id]);
      if (!claim.rowCount) throw new Error('The report provider request is already being prepared.');
    } else active.providerSource='pending';
    try {
      const link = await start();
      if (pool) {
        const saved = await pool.query(`UPDATE astrovaish_report_purchases SET provider_source=$2
          WHERE id=$1 AND provider_source='pending' AND NOT refunded RETURNING id`,[id,link]);
        if (!saved.rowCount) throw new Error('The report purchase is unavailable.');
      } else active.providerSource=link;
      return link;
    } catch (error) {
      // A rejected request can safely be retried after its cause is fixed. A lost
      // response needs review because the provider may already have charged it.
      if (error.providerRejected) {
        if (pool) await pool.query(`UPDATE astrovaish_report_purchases SET provider_source=NULL
          WHERE id=$1 AND provider_source='pending'`,[id]);
        else delete active.providerSource;
      }
      throw error;
    }
  }

  async function finishFulfillment(id,result,saveMemoryReport) {
    const pool = getPool();
    if (pool) {
      if (!result) {
        await pool.query(`UPDATE astrovaish_report_purchases SET fulfillment_after=now()+interval '1 minute' WHERE id=$1`,[id]);
        return;
      }
      await pool.query(`WITH purchase AS (
          UPDATE astrovaish_report_purchases SET fulfilled_at=now(), report_profile=NULL, fulfillment_after=NULL,report_format=$5
          WHERE id=$1 AND NOT refunded AND payment_id IS NOT NULL AND fulfilled_at IS NULL
          RETURNING id,user_id,report,language
        )
        INSERT INTO astrovaish_profile_reports(user_id,id,type,language,subject_name,pages,pdf)
        SELECT user_id,id,report,language,$2,$3,$4 FROM purchase ON CONFLICT(user_id,id) DO UPDATE
        SET pdf=EXCLUDED.pdf,pages=EXCLUDED.pages,subject_name=EXCLUDED.subject_name
        WHERE EXCLUDED.type IN ('horoscope-2027','vedic-life','wealth','marriage','matching','doshas-remedies') AND astrovaish_profile_reports.type=EXCLUDED.type`,
      [id,result.subjectName,result.pages,result.pdf,result.formatVersion??null]);
      return;
    }
    const purchase = purchases.get(id);
    if (!purchase || purchase.refunded || purchase.fulfilledAt) return;
    if (!result) {
      purchase.fulfillmentAfter = Date.now()+60_000;
      return;
    }
    await saveMemoryReport(purchase.userId,{...result,id,type:purchase.report,language:purchase.language,replaceAnnual:purchase.report==='horoscope-2027',replaceEdition:Boolean(reportEditions[purchase.report])});
    purchase.fulfilledAt = new Date();
    purchase.formatVersion=result.formatVersion??null;
    delete purchase.profile;
    delete purchase.fulfillmentAfter;
  }

  async function loadCanonical(id){
    const pool=getPool();
    const active=pool?(await pool.query(`SELECT ${purchaseFields} FROM astrovaish_report_purchases WHERE id=$1`,[id])).rows[0]:purchases.get(id);
    if(!active?.paymentId||active.refunded||!reportEditions[active.report])return;
    if(pool)return (await pool.query(`SELECT canonical_reading AS reading FROM astrovaish_report_purchases
      WHERE user_id=$1 AND report=$2 AND (identity=$3 OR content_identity=$4) AND key_id=$5
        AND payment_id IS NOT NULL AND NOT refunded AND canonical_reading->>'formatVersion'=$6
      ORDER BY id LIMIT 1`,[active.userId,active.report,active.identity,active.contentIdentity,active.keyId,reportEditions[active.report]])).rows[0]?.reading;
    return [...purchases.values()].find(p=>p.userId===active.userId&&p.report===active.report&&p.keyId===active.keyId&&
      (p.identity===active.identity||active.contentIdentity&&p.contentIdentity===active.contentIdentity)&&p.paymentId&&!p.refunded&&p.canonicalReading?.formatVersion===reportEditions[active.report])?.canonicalReading;
  }
  async function saveCanonical(id,reading){
    const pool=getPool();
    if(pool)return (await pool.query(`UPDATE astrovaish_report_purchases SET canonical_reading=$2
      WHERE id=$1 AND report=$3 AND payment_id IS NOT NULL AND NOT refunded
      RETURNING canonical_reading AS reading`,[id,reading,Object.keys(reportEditions).find(key=>reportEditions[key]===reading?.formatVersion)??'invalid'])).rows[0]?.reading;
    const purchase=purchases.get(id);
    if(purchase?.paymentId&&!purchase.refunded&&reading?.formatVersion===reportEditions[purchase.report])return purchase.canonicalReading=structuredClone(reading);
  }
  const loadAnnualCanonical=loadCanonical,saveAnnualCanonical=saveCanonical;

  async function readyToFulfill() {
    const pool = getPool();
    if (pool) return (await pool.query(`SELECT ${purchaseFields} FROM astrovaish_report_purchases
      WHERE payment_id IS NOT NULL AND NOT refunded AND fulfilled_at IS NULL AND report_profile IS NOT NULL
      AND fulfillment_attempts<3 AND (fulfillment_after IS NULL OR fulfillment_after<=now())
      ORDER BY fulfillment_after NULLS FIRST LIMIT 4`)).rows;
    return [...purchases.values()].filter(purchase=>purchase.paymentId && purchase.profile && !purchase.refunded &&
      !purchase.fulfilledAt && (purchase.fulfillmentAttempts ?? 0)<3 && !(purchase.fulfillmentAfter>Date.now())).slice(0,4);
  }

  function forget(userId) {
    for (const [id,purchase] of purchases) if (purchase.userId===userId) purchases.delete(id);
  }

  return {reserve,owned,forOrder,claimOrder,finishOrder,recordCapture,recordRefund,loadPdf,savePdf,claimFulfillment,source,finishFulfillment,readyToFulfill,loadCanonical,saveCanonical,loadAnnualCanonical,saveAnnualCanonical,forget};
}
