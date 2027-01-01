import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {createWalletStore,walletSchema} from './wallet-store.mjs';
import {reportPurchaseSchema} from './report-purchases.mjs';
import {migrateLaunchPrices} from './launch-catalog.mjs';
test('launch migration runs atomically once and preserves later Admin edits',async()=>{
 const db=new PGlite();const client={query:async(sql,args)=>{const r=await db.query(sql,args);return {...r,rowCount:r.affectedRows??r.rows.length};},release(){}};const pool={connect:async()=>client};
 await db.exec('CREATE TABLE astrovaish_prices(item text PRIMARY KEY,regular_paise integer,offer_paise integer);');
 await db.query("INSERT INTO astrovaish_prices VALUES('horoscope-2027',7500,NULL)");await migrateLaunchPrices(pool);
 assert.equal((await db.query("SELECT regular_paise FROM astrovaish_prices WHERE item='horoscope-2027'")).rows[0].regular_paise,49900);
 await db.query("UPDATE astrovaish_prices SET regular_paise=59900 WHERE item='horoscope-2027'");await migrateLaunchPrices(pool);
 assert.equal((await db.query("SELECT regular_paise FROM astrovaish_prices WHERE item='horoscope-2027'")).rows[0].regular_paise,59900);await db.close();
});
test('paid report minutes are granted once, used only by Meera text chat, metered without cash and revoked on refund',async()=>{
 const db=new PGlite();const query=async(sql,args)=>{const r=await db.query(sql,args);return {...r,rowCount:r.affectedRows??r.rows.length};};const pool={query,connect:async()=>({query,release(){}})};
 await db.exec('CREATE TABLE astrovaish_users(id text PRIMARY KEY);'+reportPurchaseSchema+walletSchema);await query("INSERT INTO astrovaish_users(id) VALUES('buyer'),('other')");
 const add=async(id,key='rzp_live_fixture',paid='pay_fixture',report='horoscope-2027')=>query(`INSERT INTO astrovaish_report_purchases(id,user_id,report,language,identity,chart_layout,amount,key_id,payment_id) VALUES($1,'buyer',$2,'en',$1,'south',49900,$3,$4)`,[id,report,key,paid]);
 await add('paid');await add('test','rzp_test_fixture','pay_test');await add('pending','rzp_live_fixture',null);
 const store=createWalletStore(()=>pool);
 assert.equal(await store.grantReportBonus({id:'paid',userId:'other'}),false);assert.equal(await store.grantReportBonus({id:'pending',userId:'buyer'}),false);assert.equal(await store.grantReportBonus({id:'test',userId:'buyer'}),false);
 assert.equal(await store.grantReportBonus({id:'paid',userId:'buyer'}),true);assert.equal(await store.grantReportBonus({id:'paid',userId:'buyer'}),false);assert.equal((await store.snapshot('buyer')).bonusMinutes,10);
 assert.equal((await store.startSession({userId:'buyer',id:'call',kind:'call',specialist:'meera',rate:1200},100)).status,'insufficient');
 assert.equal((await store.startSession({userId:'buyer',id:'arjun',kind:'chat',specialist:'arjun',rate:500},100)).status,'insufficient');
 await store.startSession({userId:'buyer',id:'chat',kind:'chat',specialist:'meera',rate:500},100);
 for(let i=0;i<10;i++){const result=await store.meter({userId:'buyer',id:'chat',kind:'chat',specialist:'meera',renew:true},100+i*60001);assert.equal(result.balance,0);assert.equal(result.rate,0);}
 assert.equal((await store.snapshot('buyer')).bonusMinutes,0);assert.equal((await store.meter({userId:'buyer',id:'chat',kind:'chat',specialist:'meera',renew:true},100+10*60001)).status,'insufficient');
 await add('refund','rzp_live_fixture','pay_refund');await store.grantReportBonus({id:'refund',userId:'buyer'});await store.revokeReportBonus({id:'refund',userId:'buyer'});assert.equal((await store.snapshot('buyer')).bonusMinutes,0);
 assert.equal(await store.grantReportBonus({id:'refund',userId:'buyer'}),false);await db.close();
});

test('family birth records and unused report minutes cascade away when the account is deleted',async()=>{
 const {familyChartSchema}=await import('./family-chart-store.mjs');const db=new PGlite();await db.exec('CREATE TABLE astrovaish_users(id text PRIMARY KEY);'+walletSchema+familyChartSchema);await db.query("INSERT INTO astrovaish_users(id) VALUES('to-delete')");await db.query("INSERT INTO astrovaish_report_bonuses(purchase_id,user_id) VALUES('fixture','to-delete')");await db.query("INSERT INTO astrovaish_family_charts(id,user_id,profile) VALUES('family','to-delete',$1)",[{name:'Fictional family',birth:{year:1990}}]);await db.query("DELETE FROM astrovaish_users WHERE id='to-delete'");assert.equal((await db.query('SELECT * FROM astrovaish_report_bonuses')).rows.length,0);assert.equal((await db.query('SELECT * FROM astrovaish_family_charts')).rows.length,0);await db.close();
});
