import {checkoutForBrowser,fetchCheckoutPayment,findOrderPayment,paymentMatches,recoverOrCreateOrder,verifyCheckoutSignature} from './razorpay.mjs';

export const walletPacks = [10_000,25_000,50_000];
export const walletId = value => typeof value==='string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
export const walletActive = env => env.ASTROVAISH_WALLET_ENABLED==='true';
const response = (status,body)=>({status,body});

export function walletSessionResponse(result) {
  switch (result.status) {
    case 'active': return response(200,result);
    case 'insufficient': return response(402,{...result,error:'Wallet balance is too low. Add credits to continue.'});
    case 'already_active': return response(409,{...result,error:'A call is already active on this account.'});
    default: return response(409,{...result,error:'This session ended. Start a new session to continue.'});
  }
}

export async function applyWalletPayment(store,topup,payment) {
  if (!paymentMatches(topup,payment)) return topup;
  return await store.settleTopup(topup,payment) ?? topup;
}

async function topupState(store,topup) {
  if (topup.paymentId) {
    const {balance} = await store.snapshot(topup.userId);
    return response(200,{status:topup.refunded===topup.amount ? 'refunded' : 'credited',balance});
  }
  if (!topup.orderId || topup.paymentPending) return response(202,{status:'payment_pending',purchaseId:topup.id});
  return response(200,{status:'checkout',purchaseId:topup.id,keyId:topup.keyId,orderId:topup.orderId,
    amount:topup.amount,currency:'INR',title:'Astrovaish wallet credits',testMode:false});
}

export async function walletRequest({req,path,user,config,store,readJson,pricesFor,isAstrologer,canStart,searchParams}) {
  const allowedBrowser = checkoutForBrowser(req,user,config);
  if (!allowedBrowser || req.headers?.['sec-fetch-site']==='cross-site') return response(404,{error:'Website wallet unavailable.'});
  if (req.method==='GET' && path==='/api/wallet') {
    return response(200,{...await store.snapshot(user.id),packs:walletPacks,currency:'INR'});
  }
  if (req.method==='GET' && path==='/api/wallet/chat-trial') {
    return response(200,{trial:await store.chatTrial(user.id)});
  }
  if (req.method==='GET' && path==='/api/wallet/chat-window') {
    const specialist = searchParams?.get('specialist');
    if (!isAstrologer(specialist)) return response(400,{error:'Choose an astrologer.'});
    return response(200,await store.chatWindow(user.id,specialist));
  }
  const post = req.method==='POST';
  if (post && !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) return response(415,{error:'Send a JSON request.'});
  if (post && path==='/api/wallet/topups') {
    const {id,amount} = await readJson(req,2048) ?? {};
    if (!walletId(id) || !walletPacks.includes(amount)) return response(400,{error:'Choose a valid wallet credit pack.'});
    let topup = await store.reserveTopup({id,userId:user.id,amount,keyId:config.keyId});
    if (topup?.keyId!==config.keyId) return response(409,{error:'This wallet order cannot be reopened.'});
    if (!topup.orderId && !topup.paymentId && await store.claimOrder(id)) {
      let orderId;
      try { orderId = await recoverOrCreateOrder(config,topup); }
      finally { await store.finishOrder(id,orderId); }
      topup = await store.findTopup(id,user.id);
    } else if (topup.orderId && !topup.paymentId) {
      const payment = await findOrderPayment(config,topup);
      if (payment) topup = await applyWalletPayment(store,topup,payment);
    }
    return topupState(store,topup);
  }
  const topupId = path.slice('/api/wallet/topups/'.length);
  if (path.startsWith('/api/wallet/topups/') && walletId(topupId) && (post || req.method==='GET')) {
    let topup = await store.findTopup(topupId,user.id);
    if (topup?.keyId!==config.keyId) return response(404,{error:'Wallet order unavailable.'});
    if (post) {
      const payload = await readJson(req,2048);
      if (!verifyCheckoutSignature(config,topup,payload)) return response(400,{error:'The payment signature could not be verified.'});
      const payment = await fetchCheckoutPayment(config,payload.razorpay_payment_id);
      if (payment.id!==payload.razorpay_payment_id || !paymentMatches(topup,payment)) {
        return response(409,{error:'The payment could not be matched to this wallet order.'});
      }
      topup = await applyWalletPayment(store,topup,payment);
    } else if (topup.orderId && !topup.paymentId) {
      const payment = await findOrderPayment(config,topup);
      if (payment) topup = await applyWalletPayment(store,topup,payment);
    }
    return topupState(store,topup);
  }
  if (post && path==='/api/wallet/sessions') {
    const {id,kind,specialist,expectedRate} = await readJson(req,2048) ?? {};
    if (!walletId(id) || !['chat','call'].includes(kind) || !isAstrologer(specialist)) {
      return response(400,{error:'Choose a valid chat or call.'});
    }
    if (!canStart(kind,specialist)) return response(503,{error:'This astrologer is temporarily unavailable.'});
    const price = await pricesFor(kind+':'+specialist);
    const rate = price?.offerPaise ?? price?.regularPaise;
    if (!Number.isInteger(rate) || rate<0) return response(409,{error:'The rate for this service is unavailable.'});
    if (rate!==expectedRate) return response(409,{error:'The rate changed. Refresh the page and confirm the new rate.'});
    return walletSessionResponse(await store.startSession({userId:user.id,id,kind,specialist,rate}));
  }
  if (post && path==='/api/wallet/sessions/heartbeat') {
    const {id,specialist} = await readJson(req,2048) ?? {};
    if (!walletId(id) || !isAstrologer(specialist)) return response(400,{error:'Choose a valid call.'});
    if (!canStart('call',specialist)) return response(409,{error:'This wallet call has ended.'});
    return walletSessionResponse(await store.meter({userId:user.id,id,specialist,kind:'call',renew:true}));
  }
  if (post && path==='/api/wallet/sessions/end') {
    const {id} = await readJson(req,2048) ?? {};
    if (!walletId(id)) return response(400,{error:'Choose a valid session.'});
    await store.closeSession(user.id,id);
    return response(200,{status:'ended'});
  }
  return response(404,{error:'Wallet request unavailable.'});
}
