import test from 'node:test';
import assert from 'node:assert/strict';
import {createReportPurchaseStore} from './report-purchases.mjs';
import {annualFormatVersion} from './annual-report-version.mjs';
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
 const other={...details,id:'matching',report:'matching'};await store.reserve(other);await store.recordCapture(other.id,'pay_match');await store.finishFulfillment(other.id,{pdf:Buffer.from('matching'),pages:20},save);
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
