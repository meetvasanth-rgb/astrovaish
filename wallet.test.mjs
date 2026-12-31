import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {applyWalletPayment,walletRequest} from './wallet.mjs';

const id='12345678-4210-4234-8234-abcdef123456';
const config={keyId:'rzp_live_fixture',secret:'fixture-secret'};
const topup={id,userId:'buyer',keyId:config.keyId,orderId:'order_wallet1',amount:10_000};
const payment={id:'pay_wallet1',order_id:topup.orderId,currency:'INR',amount:10_000,status:'captured',captured:true};
const user={id:'buyer',email:'buyer@example.com'};

test('wallet ignores payments for a different order, currency or amount',async()=>{
  let settled=0;
  const store={async settleTopup(order,incoming){
    assert.deepEqual(order,topup);
    assert.deepEqual(incoming,payment);
    settled++;
    return {...topup,paymentId:payment.id};
  }};
  for (const bad of [{...payment,order_id:'order_other'},{...payment,currency:'USD'},{...payment,amount:9999}]) {
    assert.equal(await applyWalletPayment(store,topup,bad),topup);
  }
  assert.equal((await applyWalletPayment(store,topup,payment)).paymentId,payment.id);
  assert.equal(settled,1);
});

test('wallet checkout verifies the buyer, signature and captured provider payment before crediting',async t=>{
  const signature=createHmac('sha256',config.secret).update(topup.orderId+'|'+payment.id).digest('hex');
  const body={razorpay_order_id:topup.orderId,razorpay_payment_id:payment.id,razorpay_signature:signature};
  let providerChecks=0, settled=0;
  t.mock.method(globalThis,'fetch',async url=>{
    assert.equal(url,'https://api.razorpay.com/v1/payments/'+payment.id);
    providerChecks++;
    return Response.json(payment);
  });
  const req={method:'POST',headers:{'content-type':'application/json'}};
  const context={req,path:'/api/wallet/topups/'+id,config,user,readJson:async()=>body,
    store:{
      async findTopup(_,userId){return userId===user.id ? topup : null;},
      async settleTopup(order,paid){settled++;return {...order,paymentId:paid.id};},
      async snapshot(){return {balance:10_000};}
    }};
  assert.equal((await walletRequest({...context,user:{id:'someone-else'}})).status,404);
  assert.equal((await walletRequest({...context,req:{...req,headers:{...req.headers,'user-agent':'AstrovaishAndroid/5'}}})).status,404);
  assert.equal((await walletRequest({...context,readJson:async()=>({...body,razorpay_signature:'0'.repeat(64)})})).status,400);
  assert.equal(providerChecks,0);
  assert.equal(settled,0);
  const result=await walletRequest(context);
  assert.deepEqual(result.body,{status:'credited',balance:10_000});
  assert.equal(providerChecks,1);
  assert.equal(settled,1);
});

test('starting a wallet session requires agreement with the current admin rate',async()=>{
  let started=0;
  const context={req:{method:'POST',headers:{'content-type':'application/json'}},
    path:'/api/wallet/sessions',user,config,pricesFor:async key=>{
      assert.equal(key,'call:meera');
      return {regularPaise:1500,offerPaise:1200};
    },isAstrologer:()=>true,canStart:()=>true,
    store:{async startSession(input){
      assert.equal(input.rate,1200);
      started++;
      return {status:'active',balance:8800,sessionId:id};
    }}
  };
  const body={id,kind:'call',specialist:'meera'};
  assert.equal((await walletRequest({...context,readJson:async()=>({...body,expectedRate:1500})})).status,409);
  assert.equal(started,0);
  assert.equal((await walletRequest({...context,readJson:async()=>({...body,expectedRate:1200})})).status,200);
  assert.equal(started,1);
});


test('the chat window is read-only and tied to the signed-in account and selected astrologer',async()=>{
  const charges = {balance:9500,deducted:500,sessionId:id,remainingMs:42_000};
  let reads=0;
  const context={req:{method:'GET',headers:{}},path:'/api/wallet/chat-window',user,config,
    searchParams:new URLSearchParams({specialist:'meera',userId:'other'}),
    isAstrologer:id=>id==='meera',store:{async chatWindow(userId,specialist){
      assert.equal(userId,user.id);
      assert.equal(specialist,'meera');
      reads++;
      return charges;
    }}
  };
  assert.equal((await walletRequest({...context,searchParams:new URLSearchParams({specialist:'invalid'})})).status,400);
  assert.deepEqual((await walletRequest(context)).body,charges);
  assert.deepEqual((await walletRequest(context)).body,charges);
  assert.equal(reads,2);
});

test('closing a wallet session uses the signed-in account and leaves renewals to the call heartbeat',async()=>{
  const calls = [];
  const context = {
    req:{method:'POST',headers:{'content-type':'application/json'}},user,config,
    readJson:async()=>({id,specialist:'meera',userId:'other'}),isAstrologer:key=>key==='meera',canStart:()=>true,
    store:{
      async closeSession(owner,sessionId){calls.push({owner,sessionId});},
      async meter(session){calls.push(session);return {status:'ended',balance:8800};}
    }
  };
  const close = await walletRequest({...context,path:'/api/wallet/sessions/end'});
  assert.deepEqual(close,{status:200,body:{status:'ended'}});
  const heartbeat = await walletRequest({...context,path:'/api/wallet/sessions/heartbeat'});
  assert.equal(heartbeat.status,409);
  assert.deepEqual(calls,[
    {owner:user.id,sessionId:id},
    {userId:user.id,id,specialist:'meera',kind:'call',renew:true}
  ]);
});
