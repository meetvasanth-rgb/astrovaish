import {createHmac, timingSafeEqual} from 'node:crypto';

const orderIdPattern = /^order_[A-Za-z0-9]{1,64}$/;
const paymentIdPattern = /^pay_[A-Za-z0-9]{1,64}$/;

export function razorpayTestConfig(env = process.env) {
  const keyId = env.RAZORPAY_TEST_KEY_ID?.trim();
  const secret = env.RAZORPAY_TEST_KEY_SECRET?.trim();
  const webhookSecret = env.RAZORPAY_TEST_WEBHOOK_SECRET?.trim();
  const testers = (env.RAZORPAY_TEST_CUSTOMERS ?? '').split(',').map(email=>email.trim().toLowerCase()).filter(Boolean);
  if (env.ASTROVAISH_RAZORPAY_TEST_MODE !== 'true' || !/^rzp_test_[A-Za-z0-9]+$/.test(keyId ?? '') ||
      !secret || !testers.length) return null;
  return {keyId,secret,webhookSecret,testers};
}

export function razorpayLiveConfig(env = process.env) {
  const keyId = env.RAZORPAY_LIVE_KEY_ID?.trim();
  const secret = env.RAZORPAY_LIVE_KEY_SECRET?.trim();
  const webhookSecret = env.RAZORPAY_LIVE_WEBHOOK_SECRET?.trim();
  if (env.ASTROVAISH_RAZORPAY_LIVE_MODE !== 'true' || !/^rzp_live_[A-Za-z0-9]+$/.test(keyId ?? '') ||
      !secret || !webhookSecret) return null;
  return {keyId,secret,webhookSecret};
}

export function checkoutForBrowser(req, user, config) {
  if (!config || !user || /\bAstrovaish(?:Android|IOS)\//i.test(req.headers?.['user-agent'] ?? '')) return false;
  return !config.testers || Boolean(user.email && config.testers.includes(user.email.toLowerCase()));
}

export function validRazorpaySignature(secret, body, signature) {
  if (typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  return timingSafeEqual(createHmac('sha256',secret).update(body).digest(),Buffer.from(signature,'hex'));
}

async function razorpayRequest(config, path, body) {
  const response = await fetch('https://api.razorpay.com/v1/'+path,{
    method:body ? 'POST' : 'GET',
    headers:{Authorization:'Basic '+Buffer.from(config.keyId+':'+config.secret).toString('base64'),
      ...(body ? {'Content-Type':'application/json'} : {})},
    body:body ? JSON.stringify(body) : undefined,
    redirect:'error',signal:AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error('Razorpay is temporarily unavailable. Try again.');
  return response.json();
}

export async function recoverOrCreateOrder(config,purchase) {
  // A retry after an interrupted API response recovers the order by its unique receipt.
  const {items} = await razorpayRequest(config,'orders?receipt='+encodeURIComponent(purchase.id));
  if (!Array.isArray(items)) throw new Error('Razorpay could not check the order. Try again.');
  const orders = items.filter(order=>order.receipt===purchase.id);
  if (orders.length>1) throw new Error('Razorpay returned more than one order. Please contact support.');
  const order = orders[0] ?? await razorpayRequest(config,'orders',{
    amount:purchase.amount,currency:'INR',receipt:purchase.id,partial_payment:false
  });
  if (!orderIdPattern.test(order?.id ?? '') || order.receipt!==purchase.id || order.amount!==purchase.amount || order.currency!=='INR') {
    throw new Error('Razorpay returned an order that did not match the report.');
  }
  return order.id;
}

export function paymentMatches(purchase,payment) {
  return paymentIdPattern.test(payment?.id ?? '') && payment.order_id===purchase.orderId &&
    payment.currency==='INR' && payment.amount===purchase.amount;
}

export function verifyCheckoutSignature(config,purchase,details) {
  return Boolean(purchase.orderId && details?.razorpay_order_id===purchase.orderId &&
    paymentIdPattern.test(details.razorpay_payment_id ?? '') &&
    validRazorpaySignature(config.secret,purchase.orderId+'|'+details.razorpay_payment_id,details.razorpay_signature));
}

export function fetchCheckoutPayment(config,paymentId) {
  return razorpayRequest(config,'payments/'+paymentId);
}

export async function findOrderPayment(config,purchase) {
  const {items} = await razorpayRequest(config,'orders/'+purchase.orderId+'/payments');
  if (!Array.isArray(items)) throw new Error('Razorpay could not check the payment. Try again.');
  const matches = items.filter(payment=>paymentMatches(purchase,payment));
  return matches.find(payment=>payment.status==='captured' || payment.status==='refunded') ??
    matches.find(payment=>payment.status==='authorized');
}
