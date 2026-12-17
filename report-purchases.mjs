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
`;

const purchaseFields = `id, user_id AS "userId", report, language, identity, chart_layout AS "chartLayout",
  amount, key_id AS "keyId", order_id AS "orderId", payment_id AS "paymentId", refunded`;

export function createReportPurchaseStore(getPool) {
  const purchases = new Map();

  async function reserve(data) {
    const pool = getPool();
    const {id,userId,report,language,identity,chartLayout,amount,keyId} = data;
    if (pool) {
      const {rows} = await pool.query(`INSERT INTO astrovaish_report_purchases
        (id, user_id, report, language, identity, chart_layout, amount, key_id)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
        ON CONFLICT (user_id,report,language,identity,key_id) DO UPDATE SET identity=EXCLUDED.identity
        RETURNING ${purchaseFields}`, [id,userId,report,language,identity,chartLayout,amount,keyId]);
      return rows[0];
    }
    const existing = [...purchases.values()].find(purchase => purchase.userId===userId && purchase.report===report &&
      purchase.language===language && purchase.identity===identity && purchase.keyId===keyId);
    if (existing) return {...existing};
    const purchase = {...data,orderId:null,paymentId:null,refunded:false};
    purchases.set(id,purchase);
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
      await pool.query(`UPDATE astrovaish_report_purchases SET payment_id=$2, refunded=true, pdf=NULL
        WHERE id=$1 AND (payment_id IS NULL OR payment_id=$2)`, [id,paymentId]);
    } else {
      const purchase = purchases.get(id);
      if (purchase && (!purchase.paymentId || purchase.paymentId===paymentId)) {
        purchase.paymentId = paymentId;
        purchase.refunded = true;
        delete purchase.pdf;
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

  function forget(userId) {
    for (const [id,purchase] of purchases) if (purchase.userId===userId) purchases.delete(id);
  }

  return {reserve,owned,forOrder,claimOrder,finishOrder,recordCapture,recordRefund,loadPdf,savePdf,forget};
}
