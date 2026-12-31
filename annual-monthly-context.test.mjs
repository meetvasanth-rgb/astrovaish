import test from 'node:test';
import assert from 'node:assert/strict';
import {annualMonthlySnapshots,annualMonthInputs} from './annual-monthly-context.mjs';
import {annualFixtureSnapshots,annualFixtureForecast} from './fixtures/vedic-annual.mjs';
import {annualNatalFacts,validateAnnualPeriod} from './annual-editorial.mjs';
import {annualEditorialFixture} from './fixtures/annual-editorial.mjs';
const names=['Sun','Mercury','Venus','Mars','Jupiter','Saturn','Rahu','Ketu'];
const chart={ascendant:'Aries',rows:[{name:'Moon',sign:'Virgo'},...annualFixtureSnapshots()[0].rows]};
const source={periods:[[0,3],[4,5],[6,10],[11,11]].map(([first,last])=>({first,last,topics:{Career:[annualFixtureForecast],Finance:[annualFixtureForecast],Relationships:[annualFixtureForecast]}}))};

test('four source periods produce twelve complete, independently calculated month chapters',()=>{
 const months=annualMonthInputs(source,chart,annualFixtureSnapshots());
 assert.equal(months.length,12);assert.deepEqual(months.map(m=>[m.first,m.last]),Array.from({length:12},(_,i)=>[i,i]));
 assert.deepEqual(months[8].sourceFirst,6);assert.deepEqual(months[8].sourceLast,10);
 assert.equal(months[0].monthlyFacts.find(f=>f.planet==='Sun').house,1);
 assert.equal(months[1].monthlyFacts.find(f=>f.planet==='Sun').house,2);
 assert.equal(months[0].monthlyFacts.find(f=>f.planet==='Sun').moonHouse,8);
 assert(!months[0].monthlyFacts.some(f=>f.planet==='Moon'));
 assert.throws(()=>annualMonthInputs(source,chart,annualFixtureSnapshots().slice(1)),/all twelve/);
 const broken=structuredClone(source);broken.periods[1].first=5;assert.throws(()=>annualMonthInputs(broken,chart,annualFixtureSnapshots()),/all twelve/);
 const facts=annualNatalFacts({...chart,rows:[...chart.rows.filter(r=>r.name!=='Moon'),{name:'Moon',sign:'Virgo'}]});
 const reply=annualEditorialFixture({periods:[months[1]]}).periods[0];
 assert.doesNotThrow(()=>validateAnnualPeriod(reply,1,facts,'en',{monthlyFacts:months[1].monthlyFacts}));
 reply.evidence.work=['Saturn','month-0:Sun'];assert.throws(()=>validateAnnualPeriod(reply,1,facts,'en',{monthlyFacts:months[1].monthlyFacts}),/chart references/);
});

test('monthly calculations use Lahiri and the labelled local reference time, without sending birth identity',async()=>{
 const profile={name:'Private Monthly Name',birth:{year:1981,month:6,day:11,hour:3,min:52,lat:13.08,lon:80.27,tzone:5.5}};
 const env={PROKERALA_CLIENT_ID:'monthly-fixture',PROKERALA_CLIENT_SECRET:'secret'};let calls=0;
 const request=async(url,options)=>{
  const target=new URL(url);if(target.pathname==='/token')return Response.json({access_token:'monthly-fixture'});
  calls++;assert.equal(target.pathname,'/v2/astrology/planet-position');assert.equal(target.searchParams.get('ayanamsa'),'1');
  const stamp=target.searchParams.get('datetime');assert.match(stamp,/^2027-\d{2}-15T12:00:00\+05:30$/);
  assert(!String(url).includes('1981'));assert(!String(url).includes('Private'));const month=Number(stamp.slice(5,7))-1;
  return Response.json({data:{planet_position:names.map((name,i)=>({name,rasi:{id:(month+i)%12},longitude:((month+i)%12)*30+4,degree:4}))}});
 };
 const first=await annualMonthlySnapshots(profile,{env,request});assert.equal(first.length,12);assert.equal(calls,12);
 assert.deepEqual(await annualMonthlySnapshots({...profile,name:'Another User'},{env,request}),first);assert.equal(calls,12);
});
