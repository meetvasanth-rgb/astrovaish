import test from 'node:test';
import assert from 'node:assert/strict';
import {createReportPurchaseStore} from './report-purchases.mjs';
import {annualFormatVersion} from './annual-report-version.mjs';
import {reportEditions} from './report-editions.mjs';
const profile={name:'Paid Reader',birth:{year:1991,month:6,day:11,hour:9,min:44}};
const details={id:'old-annual',userId:'buyer',report:'horoscope-2027',language:'hi',identity:'same-birth-details',chartLayout:'north',amount:7500,keyId:'rzp_live_same',profile};

test('an older paid annual report upgrades on an explicit repeat request without another payment or PDF source',async()=>{
 const store=createReportPurchaseStore(()=>null);await store.reserve(details);await store.recordCapture(details.id,'pay_existing');
 await store.claimFulfillment(details.id);let sources=0;
 const link=await store.source(details.id,async()=>{sources++;return 'https://reports.divinestore.net/generate/100-2027';});
 const saved=[];const save=async(userId,result)=>saved.push({userId,...result});
 await store.finishFulfillment(details.id,{pdf:Buffer.from('old'),pages:28,subjectName:profile.name,formatVersion:'vedic-editorial-2027-2'},save);
 const upgrade=await store.reserve({...details,id:'new-request',amount:9900});
 assert.equal(upgrade.id,details.id);assert.equal(upgrade.amount,7500);assert.equal(upgrade.paymentId,'pay_existing');assert(!upgrade.fulfilledAt);
 assert.deepEqual(await store.claimFulfillment(upgrade.id),profile);
 assert.equal(await store.source(upgrade.id,async()=>{sources++;throw new Error('must not create another PDF');}),link);assert.equal(sources,1);
 await store.finishFulfillment(upgrade.id,{pdf:Buffer.from('new'),pages:52,subjectName:profile.name,formatVersion:annualFormatVersion},save);
 assert.equal(saved.at(-1).replaceAnnual,true);assert.equal(saved.at(-1).pdf.toString(),'new');
 const completed=await store.reserve({...details,id:'third-request'});assert(completed.fulfilledAt);assert.equal(completed.formatVersion,annualFormatVersion);
 assert.equal(await store.claimFulfillment(completed.id),undefined);
});

test('refunds and unrelated reports cannot be re-opened as annual upgrades',async()=>{
 const store=createReportPurchaseStore(()=>null),save=async()=>{};
 await store.reserve(details);await store.recordCapture(details.id,'pay_old');await store.finishFulfillment(details.id,{pdf:Buffer.from('old'),pages:28},save);
 await store.recordRefund(details.id,'pay_old');assert.equal((await store.reserve(details)).refunded,true);assert.equal(await store.claimFulfillment(details.id),undefined);
 const other={...details,id:'basic-matching',report:'basic-matching'};await store.reserve(other);await store.recordCapture(other.id,'pay_match');await store.finishFulfillment(other.id,{pdf:Buffer.from('matching'),pages:20},save);
 assert((await store.reserve(other)).fulfilledAt);
});

test('language editions share the owned canonical reading and source, but never another account',async()=>{
 const store=createReportPurchaseStore(()=>null);
 await store.reserve(details);await store.recordCapture(details.id,'pay_first');
 const reading={formatVersion:annualFormatVersion,contextId:'verified-context',data:{months:12}};
 await store.saveAnnualCanonical(details.id,reading);let calls=0;
 const link=await store.source(details.id,async()=>{calls++;return 'https://reports.divinestore.net/generate/100-2027';});
 const tamil={...details,id:'tamil',language:'ta'};await store.reserve(tamil);await store.recordCapture(tamil.id,'pay_tamil');
 assert.deepEqual(await store.loadAnnualCanonical(tamil.id),reading);
 assert.equal(await store.source(tamil.id,async()=>{calls++;throw new Error('must reuse source');}),link);assert.equal(calls,1);
 const other={...details,id:'other',userId:'another-buyer'};await store.reserve(other);await store.recordCapture(other.id,'pay_other');
 assert.equal(await store.loadAnnualCanonical(other.id),undefined);
 await store.recordRefund(details.id,'pay_first');assert.equal(await store.loadAnnualCanonical(details.id),undefined);
});

test('all paid report editions retain the original payment when an older report is replaced',async()=>{
 for(const[report,formatVersion]of Object.entries(reportEditions)){
  const store=createReportPurchaseStore(()=>null),purchase={...details,report,id:report};
  await store.reserve(purchase);await store.recordCapture(purchase.id,'existing-'+report);
  const saved=[];const save=async(user,result)=>saved.push(result);
  await store.finishFulfillment(purchase.id,{pdf:Buffer.from('old'),pages:3},save);
  const upgrade=await store.reserve({...purchase,id:'replacement-'+report,amount:99900});
  assert.equal(upgrade.id,purchase.id);assert.equal(upgrade.amount,details.amount);assert.equal(upgrade.paymentId,'existing-'+report);assert(!upgrade.fulfilledAt);
  assert.deepEqual(await store.claimFulfillment(upgrade.id),profile);
  await store.finishFulfillment(upgrade.id,{pdf:Buffer.from('complete'),pages:40,formatVersion},save);
  assert.equal(saved.at(-1).replaceEdition,true);
  assert((await store.reserve(purchase)).fulfilledAt);
 }
});

test('source and interpretation sharing follows birth details across chart layouts, with account and payment-mode isolation',async()=>{
 const store=createReportPurchaseStore(()=>null),first={...details,id:'north-reader',report:'vedic-life'};
 await store.reserve(first);await store.recordCapture(first.id,'first-payment');
 const reading={formatVersion:reportEditions['vedic-life'],contextId:'facts',data:{chapters:14}};
 await store.saveCanonical(first.id,reading);
 const url=await store.source(first.id,async()=>'https://reports.divinestore.net/generate/100-owned');
 const second={...first,id:'south-reader',language:'ta',chartLayout:'south',identity:'different-layout-identity',profile:{...profile,chartLayout:'south'}};
 await store.reserve(second);await store.recordCapture(second.id,'second-payment');
 assert.deepEqual(await store.loadCanonical(second.id),reading);
 assert.equal(await store.source(second.id,async()=>{throw new Error('Must reuse the owned source');}),url);
 for(const change of [{id:'other-account',userId:'someone-else'},{id:'test-mode',keyId:'rzp_test_other'},{id:'other-birth',profile:{...profile,birth:{...profile.birth,day:12}},identity:'different-birth'}]){
  const isolated={...second,...change};await store.reserve(isolated);await store.recordCapture(isolated.id,'payment-'+isolated.id);
  assert.equal(await store.loadCanonical(isolated.id),undefined);
 }
});
