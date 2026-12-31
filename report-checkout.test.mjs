import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {Readable} from 'node:stream';
import {PDFDocument} from 'pdf-lib';
import {createSession,registerUser} from './auth.mjs';
import {readPages} from './divine-life-report.mjs';
import {createServer} from './server.mjs';

const buyerEmail = 'astrovaish-buyer@example.test';
const secret = 'fixture-checkout-secret';
const webhookSecret = 'fixture-webhook-secret';
const buy = '/api/birth-reports';
const webhook = '/api/razorpay/test-webhook';
const orderId = 'order_testOrder';
const paymentId = 'pay_testPayment';
const sign = (value,key=secret)=>createHmac('sha256',key).update(value).digest('hex');
const input = {name:'Sample Reader',gender:'male',report:'vedic-life',language:'ta',chartLayout:'north',testCheckout:true,
  birth:{day:12,month:3,year:1985,hour:9,min:40,lat:13.08,lon:80.27,place:'Chennai, India',timeZone:'Asia/Kolkata'}};

test('Razorpay test checkout uses Admin prices and unlocks only the buyer’s captured report', async t=>{
  const settings = {ASTROVAISH_RAZORPAY_TEST_MODE:'true',RAZORPAY_TEST_KEY_ID:'rzp_test_fixture',
    RAZORPAY_TEST_KEY_SECRET:secret,RAZORPAY_TEST_WEBHOOK_SECRET:webhookSecret,
    RAZORPAY_TEST_CUSTOMERS:buyerEmail+',second-checkout@example.test',ASTROVAISH_KUNDLI_ADMIN_PASSWORD:'fixture-admin-password',
    REPORT_PRICE_VEDIC_LIFE:'0'};
  const previous = Object.fromEntries(Object.keys(settings).map(key=>[key,process.env[key]]));
  Object.assign(process.env,settings);
  t.after(()=>{
    for (const [key,value] of Object.entries(previous)) {
      if (value===undefined) delete process.env[key];
      else process.env[key]=value;
    }
  });

  const account = async email=>{
    const user = await registerUser({name:'Sample Reader',email,password:'test-password'});
    const session = await createSession(user.id);
    return {cookie:'astrovaish_session='+session.token};
  };
  const [buyer,other] = await Promise.all([account(buyerEmail),account('second-checkout@example.test')]);
  const admin = {authorization:'Basic '+Buffer.from('astrovaish-admin:'+settings.ASTROVAISH_KUNDLI_ADMIN_PASSWORD).toString('base64')};
  const server = createServer();
  const call = (path,{method='GET',headers={},body='',raw}={})=>new Promise(resolve=>{
    const req = Object.assign(Readable.from([raw ?? JSON.stringify(body)]),{url:path,method,headers:{'content-type':'application/json',...headers}});
    server.emit('request',req,{
      writeHead(status,headers) { this.status=status; this.headers=headers; },
      end(body) { resolve({status:this.status,headers:this.headers,body,json:()=>JSON.parse(body)}); }
    });
  });
  const price = (regularPaise,offerPaise)=>call('/admin/report-pricing/catalog',{method:'PUT',headers:admin,
    body:{item:'test:vedic-life',regularPaise,offerPaise}});
  assert.equal((await price(79900,49900)).status,200);
  const catalog = async headers=>(await call('/api/report-catalog',{headers})).json()['vedic-life'];
  assert.equal((await catalog(buyer)).amount,499);
  assert.equal((await catalog(buyer)).testCheckout,true);
  assert.equal((await catalog({})).requiresPayment,true);
  assert.ok(!(await catalog({})).amount);
  const native = {...buyer,'user-agent':'Mozilla AstrovaishIOS/1'};
  assert.equal((await catalog(native)).testCheckout,undefined);
  process.env.RAZORPAY_TEST_KEY_ID='rzp_live_fixture';
  assert.equal((await catalog(buyer)).testCheckout,undefined);
  process.env.RAZORPAY_TEST_KEY_ID=settings.RAZORPAY_TEST_KEY_ID;

  let newOrders = 0;
  let providerOrder;
  let paymentState = 'failed';
  let paymentAmount = 49900;
  const payment = ()=>({id:paymentId,order_id:orderId,currency:'INR',amount:paymentAmount,
    status:paymentState,captured:paymentState==='captured',amount_refunded:paymentState==='refunded'?49900:0});
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    const target = new URL(url);
    assert.equal(target.origin,'https://api.razorpay.com');
    assert.equal(options.headers.Authorization,'Basic '+Buffer.from(settings.RAZORPAY_TEST_KEY_ID+':'+secret).toString('base64'));
    if (target.pathname==='/v1/orders' && options.method==='GET') {
      return Response.json({items:providerOrder?[providerOrder]:[]});
    }
    if (target.pathname==='/v1/orders') {
      newOrders++;
      const body = JSON.parse(options.body);
      assert.equal(body.amount,49900);
      assert.equal(body.partial_payment,false);
      providerOrder = {...body,id:orderId};
      return Response.json(providerOrder);
    }
    if (target.pathname==='/v1/orders/'+orderId+'/payments') return Response.json({items:[payment()]});
    assert.equal(target.pathname,'/v1/payments/'+paymentId);
    return Response.json(payment());
  });

  const start = (headers=buyer)=>call(buy,{method:'POST',headers,body:{...input,amount:1}});
  assert.equal((await start({})).status,401);
  assert.equal((await start(native)).status,403);
  assert.equal((await start({...buyer,'sec-fetch-site':'cross-site'})).status,403);
  const order = (await start()).json();
  assert.equal(order.status,'checkout');
  assert.equal(order.amount,49900);
  assert.equal(order.keyId,settings.RAZORPAY_TEST_KEY_ID);
  assert.equal(JSON.stringify(order).includes(secret),false);
  const purchase = buy+'/purchases/'+order.purchaseId;
  assert.equal((await call(purchase+'/download',{headers:buyer})).status,404);
  assert.equal((await call(purchase,{headers:other})).status,404);
  assert.equal((await price(99900,59900)).status,200);
  assert.equal((await catalog(buyer)).amount,599);
  assert.equal((await start()).json().orderId,orderId);
  assert.equal((await start()).json().amount,49900);
  assert.equal(newOrders,1);

  const callback = signature=>call(purchase,{method:'POST',headers:buyer,body:{razorpay_order_id:orderId,
    razorpay_payment_id:paymentId,razorpay_signature:signature}});
  const signature = sign(orderId+'|'+paymentId);
  assert.equal((await callback('f'.repeat(64))).status,400);
  paymentState='authorized';
  assert.equal((await callback(signature)).status,202);
  assert.equal((await call(purchase+'/download',{headers:buyer})).status,404);
  paymentState='captured';
  paymentAmount=1;
  assert.equal((await callback(signature)).status,409);
  paymentAmount=49900;
  const notify = (event,signatureOverride)=>{
    const raw = Buffer.from(JSON.stringify({event,payload:{payment:{entity:payment()}}},null,2));
    return call(webhook,{method:'POST',raw,headers:{'x-razorpay-signature':signatureOverride ?? sign(raw,webhookSecret)}});
  };
  assert.equal((await notify('payment.captured','f'.repeat(64))).status,401);
  assert.equal((await notify('payment.captured')).status,200);
  assert.equal((await notify('payment.captured')).status,200);
  assert.equal((await callback(signature)).json().status,'ready');
  assert.equal((await start()).json().download,purchase+'/download');
  const pdf = await call(purchase+'/download',{headers:buyer});
  assert.equal(pdf.status,200);
  assert.equal(pdf.headers['Content-Type'],'application/pdf');
  assert.equal((await PDFDocument.load(pdf.body)).getPageCount(),2);
  assert.match((await readPages(pdf.body))[0].map(row=>row.text).join(' '),/TEST MODE SAMPLE/);
  const repeat = await call(purchase+'/download',{headers:buyer});
  assert.deepEqual(repeat.body,pdf.body);
  paymentState='refunded';
  assert.equal((await notify('refund.processed')).status,200);
  paymentState='captured';
  assert.equal((await notify('payment.captured')).status,200);
  assert.equal((await call(purchase+'/download',{headers:buyer})).status,404);
  assert.equal((await start()).status,409);
  assert.equal(newOrders,1);
});
